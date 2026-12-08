"use server";

import { readNames } from "@/lib/auth/names";
import { checkListedCity } from "@/lib/geo/cityCheck";
import { cookies, headers } from "next/headers";
import { ACTING_COOKIE, RETURN_COOKIE } from "@/lib/managers/cookies";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyAuthError } from "@/lib/auth/errors";
import {
  validatePassword,
  validatePhone,
} from "@/lib/validation/profile";
import { homePathFor, safeNext } from "@/lib/auth/home";
import { siteUrl } from "@/lib/site";
import { findRecentBounce } from "@/lib/email/bounces";
import { toEthiopianLocal } from "@/lib/sms/smsEthiopia";

const BOUNCED_SIGN_IN =
  "We couldn't deliver your confirmation email to this address, so it may be misspelt. Check it letter by letter, and if it's wrong, sign up again with the correct email.";

export type AuthActionState = {
  error?: string;
  status?: "check-email" | "reset-email-sent";
  /** The address the email went to, shown back so typos are easy to spot. */
  email?: string;
};

/** The address email links point back to: the deployment's own URL
 * (e.g. https://pivotroom.africa), then the browser's origin, and
 * localhost only in local development. */
async function siteOrigin() {
  const configured = siteUrl();
  if (configured) return configured;
  const originHeader = (await headers()).get("origin");
  return originHeader ?? "http://localhost:3000";
}

/** The Terms and Privacy Policy box must be ticked to create an account. */
const acceptedTerms = (formData: FormData) => formData.get("accept_terms") === "on";

/** Country and city from CountryCityFields; both required at sign-up. */
async function readPlace(formData: FormData): Promise<{ country: string; city: string } | { error: string }> {
  const country = String(formData.get("country") ?? "").trim().slice(0, 100);
  const typed = String(formData.get("city") ?? "").trim().slice(0, 100);
  if (!country) return { error: "Choose your country." };
  if (!typed) return { error: "Choose your city." };
  const listed = await checkListedCity(country, typed);
  if ("error" in listed) return { error: listed.error };
  return { country, city: listed.city ?? typed };
}

export async function signUpAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const names = readNames(formData);
  if ("error" in names) return { error: names.error };
  if (!acceptedTerms(formData)) return { error: "Please agree to the Terms and Privacy Policy to create your account." };

  const phoneResult = validatePhone(String(formData.get("phone") ?? ""));
  if (!phoneResult.valid) return { error: phoneResult.error };

  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Email is required." };

  const password = String(formData.get("password") ?? "");
  const passwordResult = validatePassword(password);
  if (!passwordResult.valid) return { error: passwordResult.error };

  const placeResult = await readPlace(formData);
  if ("error" in placeResult) return { error: placeResult.error };

  const next = safeNext(formData.get("next")) ?? "/dashboard";

  const supabase = await createClient();
  const origin = await siteOrigin();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Read by the handle_new_user() database trigger to populate the
      // new profiles row (see supabase/migrations/001_profiles.sql).
      data: { ...names, phone: phoneResult.value, ...placeResult, terms_accepted: true },
      // Preserves the intended destination (e.g. /expert/application when
      // signup was reached via /become-an-expert) through the email
      // confirmation round-trip -- see app/auth/callback/route.ts.
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) return { error: friendlyAuthError(error.message) };

  // No session means Supabase is configured to require email confirmation
  // before sign-in. With confirmation disabled, signUp returns a session
  // immediately and the customer is already logged in.
  if (!data.session) {
    return { status: "check-email", email };
  }

  redirect(next);
}

export async function signInAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));

  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // Unconfirmed because the confirmation email bounced: say so.
    if (/not confirmed/i.test(error.message) && (await findRecentBounce(email))) return { error: BOUNCED_SIGN_IN };
    return { error: friendlyAuthError(error.message) };
  }

  if (!data.user.email_confirmed_at) {
    await supabase.auth.signOut({ scope: "local" });
    if (await findRecentBounce(email)) return { error: BOUNCED_SIGN_IN };
    return { error: "Please confirm your email first. Open the link we sent you, then sign in." };
  }

  // A page they were sent from wins; otherwise their own dashboard.
  redirect(next ?? (await homePathFor(supabase, data.user.id)));
}

/**
 * Phase 12 (inline booking rail) -- the exact same signUp/signIn logic as
 * signUpAction/signInAction above, but returning state instead of calling
 * redirect(). The booking rail renders these inline (an overlay within the
 * SAME mounted expert-profile route, never a separate-looking login page)
 * specifically so a customer's in-progress duration/format/slot selection
 * -- plain useState in BookingRail, never persisted anywhere -- survives
 * authentication automatically: there is no navigation for it to be lost
 * across. Reuses the identical validators/error-mapping as the standalone
 * auth pages, which remain unchanged and still handle the non-rail
 * sign-in/sign-up flows exactly as before.
 */
export type RailAuthActionState = {
  error?: string;
  status?: "check-email";
  email?: string;
  success?: boolean;
};

export async function signInForRailAction(
  _prevState: RailAuthActionState,
  formData: FormData,
): Promise<RailAuthActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) return { error: friendlyAuthError(error.message) };
  return { success: true };
}

export async function signUpForRailAction(
  _prevState: RailAuthActionState,
  formData: FormData,
): Promise<RailAuthActionState> {
  const names = readNames(formData);
  if ("error" in names) return { error: names.error };
  if (!acceptedTerms(formData)) return { error: "Please agree to the Terms and Privacy Policy to create your account." };

  const phoneResult = validatePhone(String(formData.get("phone") ?? ""));
  if (!phoneResult.valid) return { error: phoneResult.error };

  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Email is required." };

  const password = String(formData.get("password") ?? "");
  const passwordResult = validatePassword(password);
  if (!passwordResult.valid) return { error: passwordResult.error };

  const placeResult = await readPlace(formData);
  if ("error" in placeResult) return { error: placeResult.error };

  // Where Supabase's own confirmation-email link lands this customer back
  // (only relevant if email confirmation is required -- see the no-session
  // branch below); the profile route is the correct destination since
  // that's the whole point of the inline rail, but the in-progress
  // selection itself cannot survive that particular round trip (the same
  // accepted limitation the standalone auth pages already have for their
  // own `next` targets).
  const next = safeNext(formData.get("next")) ?? "/dashboard";

  const supabase = await createClient();
  const origin = await siteOrigin();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { ...names, phone: phoneResult.value, ...placeResult, terms_accepted: true },
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) return { error: friendlyAuthError(error.message) };

  if (!data.session) return { status: "check-email", email };
  return { success: true };
}

/**
 * "Finish your profile": the details Google doesn't give us (phone,
 * country, city), a check of their name split into parts, and the Terms.
 * Shown once after a first Google sign-in.
 */
export async function completeProfileAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const names = readNames(formData);
  if ("error" in names) return { error: names.error };
  const phoneResult = validatePhone(String(formData.get("phone") ?? ""));
  if (!phoneResult.valid) return { error: phoneResult.error };
  const placeResult = await readPlace(formData);
  if ("error" in placeResult) return { error: placeResult.error };
  if (!acceptedTerms(formData)) return { error: "Please agree to the Terms and Privacy Policy to continue." };

  const { error } = await supabase
    .from("profiles")
    .update({ ...names, phone: phoneResult.value, ...placeResult })
    .eq("id", user.id);
  if (error) return { error: "We couldn't save your details. Please try again." };

  const { error: termsError } = await supabase.rpc("accept_platform_terms");
  if (termsError) return { error: "We couldn't save your details. Please try again." };

  revalidatePath("/", "layout");
  redirect(safeNext(formData.get("next")) ?? (await homePathFor(supabase, user.id)));
}

async function forgetThisDevice(supabase: Awaited<ReturnType<typeof createClient>>, formData?: FormData) {
  const endpoint = formData?.get("push_endpoint");
  if (typeof endpoint !== "string" || !endpoint.startsWith("https://")) return;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint).eq("user_id", user.id);
}

/** Signs this browser out: only this device ("local"; the default
 * "global" also signed the account out on every other phone and
 * computer), and drops any account-manager switch-back cookies so the
 * next person to sign in here starts clean. */
async function signOutHere(supabase: Awaited<ReturnType<typeof createClient>>) {
  await supabase.auth.signOut({ scope: "local" });
  const jar = await cookies();
  jar.delete(RETURN_COOKIE);
  jar.delete(ACTING_COOKIE);
}

/** Signs out and goes to the home page. The sign-out forms (data-signout,
 * see PwaRegister) send this device's push endpoint, so its notifications
 * stop with the account rather than reaching whoever uses it next. */
export async function signOutAction(formData?: FormData) {
  const supabase = await createClient();
  await forgetThisDevice(supabase, formData);
  await signOutHere(supabase);
  revalidatePath("/", "layout");
  redirect("/");
}

/** Sign out, then sign in again and return to `next` (e.g. a session link
 * from an email that belongs to a different account). */
export async function switchAccountAction(formData: FormData) {
  const supabase = await createClient();
  await forgetThisDevice(supabase, formData);
  await signOutHere(supabase);
  const next = safeNext(formData.get("next"));
  const page = formData.get("page") === "signup" ? "/auth/signup" : "/auth/login";
  redirect(next ? `${page}?next=${encodeURIComponent(next)}` : page);
}

export async function requestPasswordResetAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Email is required." };

  const supabase = await createClient();
  const origin = await siteOrigin();

  // Errors are intentionally not surfaced here beyond a generic message:
  // revealing whether an email exists is an account-enumeration risk.
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/auth/reset-password`,
  });

  return { status: "reset-email-sent", email };
}

export async function updatePasswordAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const password = String(formData.get("password") ?? "");
  const passwordResult = validatePassword(password);
  if (!passwordResult.valid) return { error: passwordResult.error };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: passwordResult.value });

  if (error) return { error: friendlyAuthError(error.message) };

  redirect("/auth/login?reset=success");
}

/**
 * Waitlist sign-up (070): the same account creation as signUpAction, from
 * the waitlist page's inline forms. A client is also put on the waitlist
 * list; an expert's confirmation link leads straight into the AI
 * onboarding. Returns state instead of redirecting, so the page shows the
 * result in place.
 */
export type WaitlistAccountState = {
  error?: string;
  status?: "check-email" | "signed-in";
  as?: "client" | "expert";
  name?: string;
  email?: string;
};

export async function signUpForWaitlistAction(
  _prevState: WaitlistAccountState,
  formData: FormData,
): Promise<WaitlistAccountState> {
  const as = formData.get("as") === "expert" ? "expert" : "client";
  // Bots fill every field, including this hidden one.
  if (String(formData.get("website") ?? "").trim()) return { status: "check-email", as, email: String(formData.get("email") ?? "").trim() };

  const names = readNames(formData);
  if ("error" in names) return { error: names.error };

  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Email is required." };

  const password = String(formData.get("password") ?? "");
  const passwordResult = validatePassword(password);
  if (!passwordResult.valid) return { error: passwordResult.error };

  const phoneResult = validatePhone(String(formData.get("phone") ?? ""));
  if (!phoneResult.valid) return { error: phoneResult.error };

  const placeResult = await readPlace(formData);
  if ("error" in placeResult) return { error: placeResult.error };

  if (!acceptedTerms(formData)) return { error: "Please agree to the Terms and Privacy Policy to create your account." };

  const next = as === "expert" ? "/expert/onboarding" : "/dashboard";
  const supabase = await createClient();
  const origin = await siteOrigin();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { ...names, phone: phoneResult.value, ...placeResult, terms_accepted: true },
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) return { error: friendlyAuthError(error.message) };

  if (as === "client") {
    const interest = String(formData.get("interest") ?? "").trim().slice(0, 1000);
    const { error: listError } = await supabase.rpc("join_waitlist", {
      p_full_name: names.full_name,
      p_email: email,
      p_phone: phoneResult.value ?? "",
      p_country: placeResult.country,
      p_city: placeResult.city,
      p_interest: interest,
    });
    if (listError) console.error("signUpForWaitlistAction: join_waitlist", listError.message);
  }

  if (!data.session) return { status: "check-email", as, name: names.first_name, email };
  if (as === "expert") redirect(next);
  return { status: "signed-in", as, name: names.first_name };
}

export type ResendState = { sent?: boolean; error?: string };

/**
 * "Send it again" on the check-your-email screens. Supabase only resends
 * to an account that is waiting for confirmation, and never says whether
 * an address has an account, so the reply is the same either way.
 */
export async function resendConfirmationAction(_prev: ResendState, formData: FormData): Promise<ResendState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Email is required." };
  if (await findRecentBounce(email)) {
    return { error: "Emails to this address bounce back, so it's probably misspelt. Use Change email to fix it." };
  }
  const next = safeNext(formData.get("next")) ?? "/dashboard";
  const supabase = await createClient();
  const origin = await siteOrigin();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error) return { error: friendlyAuthError(error.message) };
  return { sent: true };
}

export type DeliveryState = { bounced: boolean };

/**
 * Polled by the check-your-email screen: has the email to this address
 * bounced? Only says yes or no about a recent delivery failure.
 */
export async function checkDeliveryAction(email: string): Promise<DeliveryState> {
  if (typeof email !== "string" || email.length > 254) return { bounced: false };
  return { bounced: Boolean(await findRecentBounce(email)) };
}

export type PhoneAuthState = {
  error?: string;
  /** The code was sent to this number; the form now asks for it. */
  sentTo?: string;
  /** Signed in: the browser loads this page in full, so the new session
   * cookie is certainly sent (a server-side redirect could render the next
   * page before the browser had it, which showed the sign-in page). */
  goTo?: string;
};

/** Plain-language versions of Supabase's phone sign-in errors. */
function friendlyPhoneError(message: string, mode: "login" | "signup"): string {
  const m = message.toLowerCase();
  if (m.includes("signups not allowed") || m.includes("user not found")) {
    return mode === "login"
      ? "No account uses this number yet. Create an account instead."
      : "This number can't be used to sign up right now.";
  }
  if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes")) {
    return "Too many codes were sent. Please wait a minute and try again.";
  }
  if (m.includes("expired") || m.includes("invalid") || m.includes("token")) {
    return "That code isn't right or has expired. Check it, or send a new one.";
  }
  if (m.includes("hook") || m.includes("provider") || m.includes("sms") || m.includes("unsupported phone")) {
    return "We couldn't send a text to this number. Check it, or continue with email.";
  }
  return friendlyAuthError(message);
}

/**
 * Phone sign-in, step 1: texts a 6-digit code (Supabase phone auth). For
 * sign-up, the name and the Terms are saved with the new account.
 */
export async function sendPhoneCodeAction(_prev: PhoneAuthState, formData: FormData): Promise<PhoneAuthState> {
  const mode = formData.get("mode") === "signup" ? "signup" : "login";
  const phoneResult = validatePhone(String(formData.get("phone") ?? ""));
  if (!phoneResult.valid || !phoneResult.value) return { error: phoneResult.valid ? "Enter your phone number." : phoneResult.error };
  // Codes go out through SMS Ethiopia, which texts Ethiopian numbers only.
  if (!toEthiopianLocal(phoneResult.value)) {
    return { error: "Phone sign-in works with Ethiopian numbers (+251 9… or +251 7…). Otherwise, please use email." };
  }

  let data: Record<string, unknown> | undefined;
  if (mode === "signup") {
    const names = readNames(formData);
    if ("error" in names) return { error: names.error };
    if (!acceptedTerms(formData)) return { error: "Please agree to the Terms and Privacy Policy to create your account." };
    data = { ...names, phone: phoneResult.value, terms_accepted: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    phone: phoneResult.value,
    options: { shouldCreateUser: mode === "signup", data, channel: "sms" },
  });
  if (error) return { error: friendlyPhoneError(error.message, mode) };
  return { sentTo: phoneResult.value };
}

/** Phone sign-in, step 2: checks the code, then goes on like any sign-in
 * (asking first-time accounts for their country and city). */
export async function verifyPhoneCodeAction(_prev: PhoneAuthState, formData: FormData): Promise<PhoneAuthState> {
  const phone = String(formData.get("phone") ?? "");
  const token = String(formData.get("code") ?? "").replace(/\D/g, "");
  if (!phone) return { error: "Please send a code first." };
  if (token.length < 6) return { error: "Enter the 6-digit code from the text message.", sentTo: phone };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ phone, token, type: "sms" });
  if (error || !data.user) return { error: friendlyPhoneError(error?.message ?? "invalid", "login"), sentTo: phone };

  const next = safeNext(formData.get("next"));
  const { data: profile } = await supabase
    .from("profiles")
    .select("phone, country, city, terms_accepted_at")
    .eq("id", data.user.id)
    .maybeSingle();
  // No revalidatePath here: refreshing the page now would swap the form
  // for the signed-in view before the browser moves on (the waitlist page
  // showed "You're on the list" instead of the expert steps). The full page
  // load below shows everything fresh.
  // Experts go straight into the interview: it asks for their country and
  // city itself, and phone sign-ups already have their phone and Terms.
  const toExpertInterview = next != null && (next === "/expert" || next.startsWith("/expert/"));
  if (
    profile &&
    !(toExpertInterview && profile.phone && profile.terms_accepted_at) &&
    (!profile.phone || !profile.country || !profile.city || !profile.terms_accepted_at)
  ) {
    return { goTo: next ? `/auth/complete-profile?next=${encodeURIComponent(next)}` : "/auth/complete-profile" };
  }
  return { goTo: next ?? (await homePathFor(supabase, data.user.id)) };
}
