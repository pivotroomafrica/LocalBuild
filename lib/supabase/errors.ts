/**
 * Flattens a Supabase/PostgREST error into a plain string for logging.
 * PostgrestError is an Error subclass, and Next's dev overlay renders it as
 * `{}` when it is passed to console.error directly -- hiding whether the
 * failure was a database error (code/hint) or a network drop
 * ("TypeError: fetch failed").
 */
export function describeSupabaseError(error: unknown): string {
  if (!error || typeof error !== "object") return String(error);
  const { message, code, details, hint } = error as {
    message?: string;
    code?: string;
    details?: string;
    hint?: string;
  };
  return [message, code ? `code=${code}` : null, details ? `details=${details}` : null, hint ? `hint=${hint}` : null]
    .filter(Boolean)
    .join(" | ");
}

export type DbError = { message?: string; code?: string } | null | undefined;

/** The generic text shown when a database error isn't meant for people. */
export const TRY_AGAIN = "That didn't work. Please try again.";

/**
 * Turns a database error into text that is safe to show. Only messages the
 * migrations raise for people (errcode 22023) pass through; "not authorized"
 * (42501) gets `notAllowed`; anything else (constraint names, SQL details,
 * network failures) becomes `fallback`, so internals never reach the screen.
 */
export function messageForPeople(error: DbError, notAllowed = "You can't do this here.", fallback = TRY_AGAIN): string {
  if (error?.code === "22023" && error.message) return error.message;
  if (error?.code === "42501") return notAllowed;
  return fallback;
}
