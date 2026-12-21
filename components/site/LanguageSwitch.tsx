"use client";

import { useRouter } from "next/navigation";
import { LANG_COOKIE, type Lang } from "@/lib/i18n/landing";

/** EN | አማ switch for the landing page: English lives at /, Amharic at /am
 * (separate addresses so search engines see both); the choice is
 * remembered for a year. */
export function LanguageSwitch({ lang, label }: { lang: Lang; label: string }) {
  const router = useRouter();
  const choose = (next: Lang) => {
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    router.push(next === "am" ? "/am" : "/");
  };
  return (
    <div className="ld-lang" role="group" aria-label={label}>
      <button type="button" aria-pressed={lang === "en"} onClick={() => choose("en")}>
        EN
      </button>
      <button type="button" aria-pressed={lang === "am"} onClick={() => choose("am")} lang="am">
        አማ
      </button>
    </div>
  );
}
