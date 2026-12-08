/** Set while an account manager is filling in an expert's profile (075):
 * the manager's own refresh token (to switch back) and who is being
 * filled in. Both httpOnly.
 *
 * Both belong to ONE expert account: the acting cookie holds that
 * expert's user id ("<id>|<name>"). They are only honoured while that
 * expert is the one signed in, and are cleared as soon as anyone else
 * is (lib/supabase/middleware.ts) or the browser signs out. Otherwise a
 * later sign-in on the same browser (an admin, say) would see the banner
 * and "Back to my account" would sign the manager in. */
export const RETURN_COOKIE = "pr-mgr-return";
export const ACTING_COOKIE = "pr-mgr-acting";

export function actingValue(expertId: string, name: string): string {
  return `${expertId}|${name.replace(/\|/g, " ").slice(0, 100)}`;
}

/** The expert the cookie was set for, or null if it's missing or from the
 * old format (which had no id, so it can't be trusted). */
export function readActing(value: string | undefined | null): { expertId: string; name: string } | null {
  if (!value) return null;
  const at = value.indexOf("|");
  if (at <= 0) return null;
  const expertId = value.slice(0, at);
  if (!/^[0-9a-f-]{36}$/i.test(expertId)) return null;
  return { expertId, name: value.slice(at + 1) || "the expert" };
}

/** Whether these cookies should go: present, but not for the account
 * that is signed in now (or nobody is signed in). */
export function managerCookiesStale(
  cookies: { get(name: string): { value: string } | undefined },
  signedInUserId: string | null | undefined,
): boolean {
  const hasReturn = Boolean(cookies.get(RETURN_COOKIE)?.value);
  const actingRaw = cookies.get(ACTING_COOKIE)?.value;
  if (!hasReturn && !actingRaw) return false;
  const acting = readActing(actingRaw);
  return !signedInUserId || !acting || !hasReturn || acting.expertId !== signedInUserId;
}
