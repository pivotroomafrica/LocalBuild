import { TextField } from "@/components/ui/TextField";

/** First name and father's name (the Ethiopian convention) -- used by
 * every sign-up form and the "Finish your profile" step. Father's name is
 * stored as last_name; no middle name is asked. */
export function NameFields({
  defaults,
  stacked = false,
}: {
  defaults?: { first?: string | null; middle?: string | null; last?: string | null };
  /** One per row (narrow places like the booking card). */
  stacked?: boolean;
}) {
  return (
    <div className={stacked ? "grid gap-3" : "grid gap-4 sm:grid-cols-2"}>
      <TextField
        label="First name"
        name="first_name"
        autoComplete="given-name"
        maxLength={50}
        defaultValue={defaults?.first ?? ""}
        required
      />
      <TextField
        label="Father's name"
        name="last_name"
        autoComplete="family-name"
        maxLength={50}
        defaultValue={defaults?.last ?? ""}
        required
      />
    </div>
  );
}
