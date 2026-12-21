import { test } from "node:test";
import assert from "node:assert/strict";
import { isOpenDuringWaitlist } from "../../lib/waitlist/gate.ts";

test("AI assistants can read the guides and llms.txt while the waitlist is on", () => {
  for (const path of ["/guides", "/guides/b2b-growth-plan-ethiopia", "/llms.txt", "/llms-full.txt", "/robots.txt", "/sitemap.xml", "/opengraph-image"]) {
    assert.equal(isOpenDuringWaitlist(path), true, path);
  }
  for (const path of ["/", "/experts", "/app", "/guidesx", "/llms.txt.bak"]) {
    assert.equal(isOpenDuringWaitlist(path), false, path);
  }
});

test("Amharic guides and the IndexNow key are open during the waitlist; the Amharic home is not", () => {
  assert.equal(isOpenDuringWaitlist("/am/guides"), true);
  assert.equal(isOpenDuringWaitlist("/am/guides/b2b-growth-plan-ethiopia"), true);
  assert.equal(isOpenDuringWaitlist("/indexnow-key.txt"), true);
  assert.equal(isOpenDuringWaitlist("/am"), false);
});
