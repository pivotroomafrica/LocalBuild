import type { PublicDirectoryCard } from "@/lib/public/data";

/**
 * Phase-1 expert search for the company app (no AI yet): every word of the
 * query must appear somewhere in the expert's name, headline, role,
 * company, fields or languages. Ranked by where the words hit (name and
 * fields first), then the directory's own order (top experts first).
 */
export function searchExperts(experts: PublicDirectoryCard[], query: string): PublicDirectoryCard[] {
  const words = query
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((word) => word.length >= 2)
    .slice(0, 8);
  if (!words.length) return [];

  const scored: { expert: PublicDirectoryCard; score: number; index: number }[] = [];
  experts.forEach((expert, index) => {
    const fields = {
      name: expert.fullName.toLowerCase(),
      categories: expert.categoryNames.join(" ").toLowerCase(),
      headline: (expert.headline ?? "").toLowerCase(),
      role: `${expert.currentPosition ?? ""} ${expert.currentCompany ?? ""}`.toLowerCase(),
      languages: expert.languages.join(" ").toLowerCase(),
    };
    let score = 0;
    for (const word of words) {
      if (fields.name.includes(word)) score += 5;
      else if (fields.categories.includes(word)) score += 4;
      else if (fields.role.includes(word)) score += 3;
      else if (fields.headline.includes(word)) score += 2;
      else if (fields.languages.includes(word)) score += 1;
      else return; // every word must match somewhere
    }
    scored.push({ expert, score, index });
  });

  return scored.sort((a, b) => b.score - a.score || a.index - b.index).map((item) => item.expert);
}

/**
 * AI search (087): any of the terms may match (a term matches when all its
 * words appear). More matching terms, and matches on fields or role, rank
 * higher; ties keep the directory's own order.
 */
export function rankExpertsByTerms(experts: PublicDirectoryCard[], terms: string[]): PublicDirectoryCard[] {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\p{L}\p{N}\s]/gu, " ");
  const termWords = terms
    .map((t) => norm(t).split(/\s+/).filter((w) => w.length >= 2))
    .filter((words) => words.length)
    .slice(0, 16);
  if (!termWords.length) return [];
  const scored: { expert: PublicDirectoryCard; score: number; index: number }[] = [];
  experts.forEach((expert, index) => {
    const strong = norm(`${expert.categoryNames.join(" ")} ${expert.currentPosition ?? ""} ${expert.fullName}`);
    const weak = norm(`${expert.headline ?? ""} ${expert.currentCompany ?? ""}`);
    let score = 0;
    for (const words of termWords) {
      if (words.every((w) => strong.includes(w))) score += 3;
      else if (words.every((w) => strong.includes(w) || weak.includes(w))) score += 1;
    }
    if (score > 0) scored.push({ expert, score, index });
  });
  return scored.sort((a, b) => b.score - a.score || a.index - b.index).map((item) => item.expert);
}
