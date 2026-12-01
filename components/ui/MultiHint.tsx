/**
 * The one way every multiple-choice group says so, placed above the
 * options: a "select all" tick icon and a short line. Without it, people
 * took tick lists for single-choice questions.
 */
export function MultiHint({ max, text }: { max?: number; text?: string }) {
  return (
    <p className="multi-hint">
      <span className="ms" aria-hidden="true">
        done_all
      </span>
      {text ?? (max ? `You can choose more than one, up to ${max}` : "You can choose more than one")}
    </p>
  );
}
