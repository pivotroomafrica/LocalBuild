/** The kind of device a browser user agent belongs to. Browsers on one
 * phone report the same thing (Chrome's reduced user agent), so this is
 * "Android phone", not "this exact phone". */
export function deviceFamily(userAgent: string | null | undefined): string {
  const ua = userAgent ?? "";
  if (/Android/i.test(ua)) return "android";
  if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
  if (/Windows/i.test(ua)) return "windows";
  if (/Macintosh|Mac OS X/i.test(ua)) return "mac";
  if (/Linux|CrOS/i.test(ua)) return "linux";
  return "other";
}
