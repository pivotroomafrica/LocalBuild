/**
 * IndexNow (https://www.indexnow.org): tells Bing (which also feeds ChatGPT
 * search and Copilot), Yandex, Seznam and Naver about new or changed pages
 * within minutes instead of waiting for a crawl. The key is public by
 * design: search engines check it at /indexnow-key.txt.
 */
export function indexNowKey(): string | null {
  const key = process.env.INDEXNOW_KEY?.trim() ?? "";
  return /^[a-zA-Z0-9-]{8,128}$/.test(key) ? key : null;
}
