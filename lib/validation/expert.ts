import type { FieldResult } from "@/lib/validation/profile";
import { validateCountry, validateCity, validateLinkedinUrl } from "@/lib/validation/profile";
import {
  EXPERT_EXPERIENCE_RANGES,
  SESSION_DURATIONS,
  type ExpertExperienceRange,
  type SessionDuration,
} from "@/types/expert";

const ok = <T>(value: T): FieldResult<T> => ({ valid: true, value });
const err = (error: string): FieldResult<never> => ({ valid: false, error });

// Country/city/LinkedIn rules are identical to the customer profile's, so
// re-export rather than duplicate.
export { validateCountry as validateExpertCountry, validateCity as validateExpertCity };
export const validateExpertLinkedinUrl = validateLinkedinUrl;

/** Admin review message (Request Changes reason / rejection reason).
 * Required and non-empty -- unlike every other field here, an empty
 * result is not valid: 013_admin_authorization.sql's
 * expert_review_message_required_check enforces the same rule at the
 * database level, so this is the application-layer half of one rule, not
 * two independent ones. */
export function validateReviewMessage(input: string): FieldResult<string> {
  const value = input.trim();
  if (!value) return err("Please explain what needs to change or why the application was rejected.");
  if (value.length > 2000) return err("Message must be 2000 characters or fewer.");
  return ok(value);
}

export function validateHeadline(input: string): FieldResult<string | null> {
  const value = input.trim();
  if (!value) return ok(null);
  if (value.length > 160) return err("Headline must be 160 characters or fewer.");
  return ok(value);
}

export function validateCurrentPosition(input: string): FieldResult<string | null> {
  const value = input.trim();
  if (!value) return ok(null);
  if (value.length > 120) return err("Current position must be 120 characters or fewer.");
  return ok(value);
}

export function validateCurrentCompany(input: string): FieldResult<string | null> {
  const value = input.trim();
  if (!value) return ok(null);
  if (value.length > 150) return err("Current company must be 150 characters or fewer.");
  return ok(value);
}

export function validateShortBio(input: string): FieldResult<string | null> {
  const value = input.trim();
  if (!value) return ok(null);
  if (value.length > 1500) return err("Bio must be 1500 characters or fewer.");
  return ok(value);
}

export function validateExpertiseSummary(input: string): FieldResult<string | null> {
  const value = input.trim();
  if (!value) return ok(null);
  if (value.length > 1500) return err("Expertise summary must be 1500 characters or fewer.");
  return ok(value);
}

export function validateProblemsHelpWith(input: string): FieldResult<string | null> {
  const value = input.trim();
  if (!value) return ok(null);
  if (value.length > 1500) return err("This must be 1500 characters or fewer.");
  return ok(value);
}

export function validateWhoIHelp(input: string): FieldResult<string | null> {
  const value = input.trim();
  if (!value) return ok(null);
  if (value.length > 1000) return err("This must be 1000 characters or fewer.");
  return ok(value);
}

export function validateCareerHighlights(input: string): FieldResult<string | null> {
  const value = input.trim();
  if (!value) return ok(null);
  if (value.length > 1500) return err("Career highlights must be 1500 characters or fewer.");
  return ok(value);
}

export function validateExpertExperienceRange(
  input: string,
): FieldResult<ExpertExperienceRange | null> {
  if (!input) return ok(null);
  if (!(EXPERT_EXPERIENCE_RANGES as readonly string[]).includes(input)) {
    return err("Select a valid years of experience range.");
  }
  return ok(input as ExpertExperienceRange);
}

export function validateSessionDuration(input: number): FieldResult<SessionDuration> {
  if (!(SESSION_DURATIONS as readonly number[]).includes(input)) {
    return err("Select a supported session duration.");
  }
  return ok(input as SessionDuration);
}

/** At least one enabled duration is required; every value must be one of
 * the five supported durations. Used by the Session Pricing save action --
 * the frontend only ever offers these five as checkboxes, but the server
 * never trusts that a submitted value actually came from one of them. */
export function validateDurations(input: number[]): FieldResult<SessionDuration[]> {
  if (input.length === 0) {
    return err("Select at least one session duration.");
  }
  const uniqueDurations = Array.from(new Set(input));
  for (const duration of uniqueDurations) {
    if (!(SESSION_DURATIONS as readonly number[]).includes(duration)) {
      return err("Select a supported session duration.");
    }
  }
  return ok(uniqueDurations as SessionDuration[]);
}

/** Lowest price an expert can set for 60 minutes, in ETB (before VAT). */
export const MIN_EXPERT_PRICE = 1000;

/** The message shown when a price is below MIN_EXPERT_PRICE. */
export function belowMinimumMessage(value: number): string {
  return (
    `This didn't go through because you entered ${value.toLocaleString("en-US")} ETB, which is less than ` +
    `${MIN_EXPERT_PRICE.toLocaleString("en-US")} ETB. The lowest price for 60 minutes is ` +
    `${MIN_EXPERT_PRICE.toLocaleString("en-US")} ETB.`
  );
}

export function validateBasePrice(input: string): FieldResult<number> {
  const value = Number(input);
  if (!input.trim() || Number.isNaN(value)) return err("Enter a valid price.");
  if (value <= 0) return err("Price must be greater than 0.");
  if (value < MIN_EXPERT_PRICE) return err(belowMinimumMessage(value));
  if (value > 10_000_000) return err("Enter a realistic price.");
  // numeric(12,2): at most 2 decimal places.
  if (Math.round(value * 100) !== value * 100) {
    return err("Price can have at most 2 decimal places.");
  }
  return ok(Math.round(value * 100) / 100);
}

export function validateSessionFormat(
  onlineEnabled: boolean,
  inPersonEnabled: boolean,
): FieldResult<true> {
  if (!onlineEnabled && !inPersonEnabled) {
    return err("Select at least one session format (online or in person).");
  }
  return ok(true);
}
