import { llmsTxt } from "@/lib/site/llms";
import { createClient } from "@/lib/supabase/server";
import { waitlistModeOn } from "@/lib/waitlist/gate";

/** /llms.txt: plain Markdown about Pivotroom for AI assistants (AEO). */
export async function GET() {
  const waitlistOn = await waitlistModeOn(await createClient()).catch(() => true);
  return new Response(llmsTxt(waitlistOn), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
