import { createClient } from "@/lib/supabase/server";
import { ANALYTICS_RANGES as RANGES, AnalyticsView, type AnalyticsData } from "@/components/admin/AnalyticsView";

export const metadata = { title: "Analytics" };

/** Admin: how many people visit the site (074). Admins and bots aren't counted. */
export default async function AdminAnalyticsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const { range: rangeParam } = await searchParams;
  const range = RANGES.find((r) => String(r) === rangeParam) ?? 30;
  const supabase = await createClient();
  const { data: raw, error } = await supabase.rpc("admin_analytics", { p_days: range });
  const data = raw as unknown as AnalyticsData | null;

  if (error || !data) {
    return (
      <div className="stack" style={{ gap: 16 }}>
        <h1 className="ws-h1">Analytics</h1>
        <p className="notice err" style={{ margin: 0 }}>
          The numbers couldn&apos;t be loaded. Please refresh.
        </p>
      </div>
    );
  }

  return <AnalyticsView data={data} range={range} />;
}
