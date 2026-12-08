import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { homePathFor, safeNext } from "@/lib/auth/home";
import { switchAccountAction } from "@/lib/auth/actions";

/**
 * Shown on Log in / Create account when this browser is already signed in.
 * They used to redirect straight into that account, which looked like the
 * site had picked the wrong one. Now the visitor chooses: carry on as that
 * account, or sign out and use a different one.
 *
 * Returns null when nobody is signed in (the page shows its usual form).
 */
export async function SignedInChoice({ next: rawNext, page }: { next: string | null; page: "login" | "signup" }) {
  const next = safeNext(rawNext);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !(user.email_confirmed_at || user.phone_confirmed_at)) return null;

  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
  const name = profile?.full_name?.trim() || user.email || (user.phone ? `+${user.phone.replace(/^\+/, "")}` : "your account");
  const firstName = name.split(/\s+/)[0];
  const detail = user.email || (user.phone ? `+${user.phone.replace(/^\+/, "")}` : "");
  const continueTo = next ?? (await homePathFor(supabase, user.id));

  return (
    <div className="signed-in-choice">
      <p className="sic-lede">You&apos;re signed in as</p>
      <p className="sic-who">
        <strong>{name}</strong>
        {detail && detail !== name ? <span className="muted"> · {detail}</span> : null}
      </p>
      <Link href={continueTo} className="btn btn-ink md sic-btn">
        Continue as {firstName}
      </Link>
      <form data-signout action={switchAccountAction}>
        <input type="hidden" name="page" value={page} />
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <button type="submit" className="btn btn-line md sic-btn">
          Use a different account
        </button>
      </form>
    </div>
  );
}
