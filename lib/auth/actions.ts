"use server";

import { readNames } from "@/lib/auth/names";
import { checkListedCity } from "@/lib/geo/cityCheck";
import { headers } from "next/headers";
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
    await supabase.auth.signOut();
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

/** Signs out and goes to the home page. The sign-out forms (data-signout,
 * see PwaRegister) send this device's push endpoint, so its notifications
 * stop with the account rather than reaching whoever uses it next. */
export async function signOutAction(formData?: FormData) {
  const supabase = await createClient();
  await forgetThisDevice(supabase, formData);
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

/** Sign out, then sign in again and return to `next` (e.g. a session link
 * from an email that belongs to a different account). */
export async function switchAccountAction(formData: FormData) {
  const supabase = await createClient();
  await forgetThisDevice(supabase, formData);
  await supabase.auth.signOut();
  const next = safeNext(formData.get("next"));
  redirect(next ? `/auth/login?next=${encodeURIComponent(next)}` : "/auth/login");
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
