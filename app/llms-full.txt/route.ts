import { llmsFullTxt } from "@/lib/site/llms";
import { createClient } from "@/lib/supabase/server";
import { waitlistModeOn } from "@/lib/waitlist/gate";

/** /llms-full.txt: plain Markdown about Pivotroom for AI assistants (AEO). */
export async function GET() {
  const waitlistOn = await waitlistModeOn(await createClient()).catch(() => true);
  return new Response(llmsFullTxt(waitlistOn), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
