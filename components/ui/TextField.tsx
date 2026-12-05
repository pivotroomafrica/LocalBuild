"use client";

import { useRef, useState, type InputHTMLAttributes } from "react";
import { suggestEmail } from "@/lib/auth/emailTypos";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  error?: string;
  hint?: string;
};

/** Labelled text input. Password fields get an eye button to show or hide
 * what's typed; email fields spot common typos ("Did you mean gmail.com?"). */
export function TextField({ label, name, error, hint, className = "", type, onBlur, onChange, ...rest }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isEmail = type === "email";
  // A saved address with a typo is pointed out straight away.
  const [suggestion, setSuggestion] = useState<string | null>(() =>
    isEmail && typeof rest.defaultValue === "string" ? suggestEmail(rest.defaultValue) : null,
  );
  const errorId = `${name}-error`;
  const hintId = `${name}-hint`;
  const isPassword = type === "password";
  const [shown, setShown] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={name} className="text-[15px] font-medium text-[var(--color-text)]">
        {label}
      </label>
      <div className="relative">
        <input
          id={name}
          name={name}
          type={isPassword && shown ? "text" : type}
          aria-invalid={Boolean(error)}
          ref={inputRef}
          aria-describedby={error ? errorId : suggestion ? `${name}-typo` : hint ? hintId : undefined}
          onBlur={(event) => {
            if (isEmail) setSuggestion(suggestEmail(event.currentTarget.value));
            onBlur?.(event);
          }}
          onChange={(event) => {
            if (isEmail && suggestion) setSuggestion(null);
            onChange?.(event);
          }}
          className={`w-full rounded-[var(--radius-input)] border border-[var(--color-mist)] bg-[var(--color-mist)] px-4 py-3 text-base text-[var(--color-text)] transition-colors focus-visible:bg-[var(--color-surface)] focus-visible:outline-none placeholder:text-[var(--color-text-muted)] focus-visible:border-[var(--color-accent)] ${
            error ? "border-[var(--color-danger)]" : ""
          } ${isPassword ? "pr-12" : ""} ${className}`}
          {...rest}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setShown((value) => !value)}
            aria-label={shown ? "Hide password" : "Show password"}
            aria-pressed={shown}
            aria-controls={name}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-[var(--radius-input)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]"
          >
            <span className="ms" aria-hidden="true" style={{ fontSize: 22 }}>
              {shown ? "visibility_off" : "visibility"}
            </span>
          </button>
        ) : null}
      </div>
      {isEmail && suggestion && !error ? (
        <p id={`${name}-typo`} className="email-typo" role="status">
          <span className="ms" aria-hidden="true">
            spellcheck
          </span>
          <span>
            Check the spelling. Did you mean <strong>{suggestion}</strong>?{" "}
            <button
              type="button"
              onClick={() => {
                const input = inputRef.current;
                if (input) {
                  // Set through the native setter so React and drafts see the change.
                  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, suggestion);
                  input.dispatchEvent(new Event("input", { bubbles: true }));
                }
                setSuggestion(null);
              }}
            >
              Yes, fix it
            </button>
          </span>
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-sm text-[var(--color-danger)]">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-sm text-[var(--color-text-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
