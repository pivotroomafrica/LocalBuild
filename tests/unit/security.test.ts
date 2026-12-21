import { test } from "node:test";
import assert from "node:assert/strict";
import { isUuid, sniffBytes } from "../../lib/validation/files.ts";
import { safeNext } from "../../lib/auth/home.ts";

const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);

test("file type comes from the file's first bytes, not its name or claimed type", () => {
  assert.equal(sniffBytes(bytes(0xff, 0xd8, 0xff, 0xe0)), "image/jpeg");
  assert.equal(sniffBytes(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)), "image/png");
  assert.equal(sniffBytes(bytes(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50)), "image/webp");
  assert.equal(sniffBytes(new TextEncoder().encode("%PDF-1.7\n")), "application/pdf");
  // A web page or SVG renamed to .png is refused.
  assert.equal(sniffBytes(new TextEncoder().encode("<html><script>alert(1)</script>")), null);
  assert.equal(sniffBytes(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg">')), null);
  // RIFF that isn't WebP (e.g. a WAV file).
  assert.equal(sniffBytes(bytes(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x41, 0x56, 0x45)), null);
  assert.equal(sniffBytes(new Uint8Array([])), null);
});

test("isUuid accepts only ids", () => {
  assert.ok(isUuid("a576831f-442c-46ac-b448-f31e2f56187a"));
  assert.equal(isUuid("../../etc/passwd"), false);
  assert.equal(isUuid("a576831f-442c-46ac-b448-f31e2f56187a?x=1"), false);
  assert.equal(isUuid(null), false);
});

test("safeNext keeps people on the site after sign-in", () => {
  assert.equal(safeNext("/app/billing?x=1"), "/app/billing?x=1");
  for (const bad of ["//evil.com", "/\\evil.com", "/\\/evil.com", "https://evil.com", "evil.com", "/a b", "/a\tb", "/x\ny", "", null, 5]) {
    assert.equal(safeNext(bad), null, String(bad));
  }
  assert.equal(safeNext("/" + "a".repeat(600)), null);
});
