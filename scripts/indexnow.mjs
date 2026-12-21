#!/usr/bin/env node
/**
 * Tell IndexNow search engines (Bing, Yandex, Seznam, Naver) about every
 * page in the live sitemap. Run after each deploy:
 *
 *   INDEXNOW_KEY=<same key as on the server> node scripts/indexnow.mjs
 *
 * Optional: SITE=https://pivotroom.africa (default). Uses only Node's
 * built-in fetch; no packages.
 */
const site = (process.env.SITE ?? "https://pivotroom.africa").replace(/\/$/, "");
const key = process.env.INDEXNOW_KEY?.trim();
if (!key || !/^[a-zA-Z0-9-]{8,128}$/.test(key)) {
  console.error("Set INDEXNOW_KEY (8-128 letters, digits or dashes), the same value as on the server.");
  process.exit(1);
}

const keyUrl = `${site}/indexnow-key.txt`;
const live = await fetch(keyUrl).then((r) => (r.ok ? r.text() : ""));
if (live.trim() !== key) {
  console.error(`${keyUrl} does not return this key yet. Set INDEXNOW_KEY on the server and restart the app first.`);
  process.exit(1);
}

const sitemap = await fetch(`${site}/sitemap.xml`).then((r) => r.text());
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => u.startsWith(site));
if (!urlList.length) {
  console.error("No pages found in the sitemap.");
  process.exit(1);
}

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(site).host, key, keyLocation: keyUrl, urlList }),
});
console.log(`IndexNow: sent ${urlList.length} pages, answer ${res.status} ${res.statusText}`);
// 200 and 202 both mean accepted.
process.exit(res.status === 200 || res.status === 202 ? 0 : 1);
