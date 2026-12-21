/**
 * Checks what an uploaded file really is from its first bytes, instead of
 * trusting the type the browser sends (which anyone can fake). Uploads are
 * stored with the detected type, so a script or web page renamed to .png is
 * refused. No server-only imports: unit tested in tests/unit/security.test.ts.
 */

export type DetectedType = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

export const IMAGE_TYPES: DetectedType[] = ["image/jpeg", "image/png", "image/webp"];
export const IMAGE_OR_PDF_TYPES: DetectedType[] = [...IMAGE_TYPES, "application/pdf"];

/** The file type from its signature, or null if it isn't one we accept. */
export function sniffBytes(b: Uint8Array): DetectedType | null {
  const at = (i: number, ...bytes: number[]) => bytes.every((x, k) => b[i + k] === x);
  if (b.length >= 3 && at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (b.length >= 8 && at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (b.length >= 12 && at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp"; // RIFF....WEBP
  if (b.length >= 5 && at(0, 0x25, 0x50, 0x44, 0x46, 0x2d)) return "application/pdf"; // %PDF-
  return null;
}

/** The real type of an uploaded file if it is one of `allowed`, else null. */
export async function detectFileType(file: File, allowed: DetectedType[]): Promise<DetectedType | null> {
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const type = sniffBytes(head);
  return type && allowed.includes(type) ? type : null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ids from forms and URLs must look like ids before they go anywhere. */
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}
