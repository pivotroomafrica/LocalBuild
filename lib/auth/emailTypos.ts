/**
 * Most "I never got the email" reports are a typo in the address
 * (gmial.com, yahooo.com, gmail.con). This spots the common ones so the
 * form can say "Did you mean ...?" before anything is sent. Safe to use
 * on the client and the server.
 */

const DOMAINS = [
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "ymail.com",
  "hotmail.com",
  "outlook.com",
  "live.com",
  "msn.com",
  "icloud.com",
  "me.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "yandex.com",
  "mail.com",
  "gmx.com",
  "zoho.com",
  "ethionet.et",
  "telecom.net.et",
];

/** Common second-level names, to catch a wrong ending (gmail.co, yahoo.cm). */
const NAMES: Record<string, string> = {
  gmail: "gmail.com",
  yahoo: "yahoo.com",
  hotmail: "hotmail.com",
  outlook: "outlook.com",
  icloud: "icloud.com",
};

function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = row[j];
      row[j] =
        a[i - 1] === b[j - 1]
          ? prev
          : Math.min(prev + 1, row[j] + 1, row[j - 1] + 1, ...(i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? [prev] : []));
      prev = temp;
    }
  }
  return row[b.length];
}

/** Returns a corrected address when this one looks like a typo, else null. */
export function suggestEmail(raw: string): string | null {
  const email = raw.trim().replace(/\s+/g, "").replace(/,/g, ".");
  const at = email.lastIndexOf("@");
  if (at < 1 || at === email.length - 1) return null;
  const local = email.slice(0, at);
  const domain = email.slice(at + 1).toLowerCase().replace(/\.{2,}/g, ".").replace(/^\.|\.$/g, "");
  if (DOMAINS.includes(domain)) {
    const cleaned = `${local}@${domain}`;
    return cleaned !== raw.trim() ? cleaned : null;
  }

  let best: string | null = null;
  let bestScore = Infinity;
  for (const candidate of DOMAINS) {
    const score = distance(domain, candidate);
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  if (best && bestScore <= (domain.length > 8 ? 2 : 1)) return `${local}@${best}`;

  // Right name, wrong ending: gmail.co, yahoo.cm, hotmail.coom
  const name = domain.split(".")[0];
  for (const [key, full] of Object.entries(NAMES)) {
    if (name === key || distance(name, key) <= 1) return `${local}@${full}`;
  }
  return null;
}

/** Plain-language reminder used wherever we tell someone to look for an email. */
export const SPELLING_TIP =
  "Most missing emails are a small typo in the address, like gmial.com instead of gmail.com or a missing letter.";
