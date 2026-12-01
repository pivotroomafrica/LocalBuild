import { validateFullName } from "@/lib/validation/profile";

export type Names = { first_name: string; middle_name: string | null; last_name: string; full_name: string };

/**
 * Every form asks for the first name and the father's name (the Ethiopian
 * convention), sent as first_name and last_name. full_name, the one name
 * the rest of the app shows, is built from them. No middle name.
 */
export function readNames(formData: FormData): Names | { error: string } {
  const clean = (key: string) => String(formData.get(key) ?? "").trim().replace(/\s+/g, " ");
  const first = clean("first_name");
  const father = clean("last_name");
  if (!first) return { error: "Enter your first name." };
  if (!father) return { error: "Enter your father's name." };
  if (first.length > 50 || father.length > 50) {
    return { error: "Each name must be 50 characters or fewer." };
  }
  const full = validateFullName(`${first} ${father}`);
  if (!full.valid) return { error: full.error };
  return { first_name: first, middle_name: null, last_name: father, full_name: full.value };
}

/** The two names to show in a form: the saved ones, or the first two words
 * of the full name for accounts made before names were split. */
export function nameDefaults(profile: {
  first_name?: string | null;
  last_name?: string | null;
  full_name?: string | null;
}): { first: string; last: string } {
  const parts = (profile.full_name ?? "").trim().split(/\s+/).filter(Boolean);
  return {
    first: profile.first_name || parts[0] || "",
    last: profile.last_name || parts[1] || "",
  };
}
