"use client";

import { useEffect, useState } from "react";

type Choice = "light" | "dark" | "system";

const OPTIONS: { value: Choice; label: string; icon: string }[] = [
  { value: "light", label: "Light", icon: "light_mode" },
  { value: "dark", label: "Dark", icon: "dark_mode" },
  { value: "system", label: "Auto", icon: "contrast" },
];

function read(): Choice {
  try {
    const saved = localStorage.getItem("pr-theme");
    return saved === "dark" || saved === "system" ? saved : "light";
  } catch {
    return "light";
  }
}

function apply(choice: Choice) {
  const dark = choice === "dark" || (choice === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
}

/**
 * Light / Dark / Auto (follows the device). Remembered on this device.
 * `compact` shows icons only (headers); otherwise icons with labels.
 */
export function ThemeSwitch({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  const [choice, setChoice] = useState<Choice | null>(null);

  useEffect(() => {
    queueMicrotask(() => setChoice(read()));
    // "Auto" follows the device as it changes (e.g. at sunset).
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (read() === "system") apply("system");
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  function pick(value: Choice) {
    try {
      localStorage.setItem("pr-theme", value);
    } catch {}
    setChoice(value);
    apply(value);
  }

  return (
    <div className={`theme-switch${compact ? " compact" : ""} ${className}`} role="group" aria-label="Theme">
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={choice === option.value}
          title={`${option.label} theme`}
          onClick={() => pick(option.value)}
        >
          <span className="ms" aria-hidden="true">
            {option.icon}
          </span>
          <span className="theme-label">{option.label}</span>
        </button>
      ))}
    </div>
  );
}
