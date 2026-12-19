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
