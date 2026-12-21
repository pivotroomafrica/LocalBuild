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
