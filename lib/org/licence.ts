import "server-only";
import { createServiceRoleClient } from "@/lib/supabase/service";

/** Short-lived link to a company's licence (085) for the admin page. Not a
 * server action: only server components that already checked admin call it. */
export async function licenceLink(path: string | null): Promise<string | null> {
  if (!path) return null;
  try {
    const { data } = await createServiceRoleClient().storage.from("company-licences").createSignedUrl(path, 60 * 30);
    return data?.signedUrl ?? null;
  } catch {
    return null;
  }
}
