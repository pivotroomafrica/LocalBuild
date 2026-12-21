import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireOrg } from "@/lib/org/context";
import { NotificationsCard } from "@/components/push/NotificationsCard";

export const metadata = { title: "Notifications — Pivotroom" };

const fmt = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Addis_Ababa",
});

/** Monday opportunities, plan reminders and other notices (084). Opening
 * the page marks them read; the unread ones keep a marker this visit. */
export default async function NotificationsPage() {
  const { userId } = await requireOrg();
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("app_notifications")
    .select("id, title, body, url, deliver_at, read_at")
    .eq("user_id", userId)
    .order("deliver_at", { ascending: false })
    .limit(50);
  if (rows?.some((row) => !row.read_at)) await supabase.rpc("mark_my_notifications_read");

  return (
    <div className="app-page">
      <h1 className="app-h1">Notifications</h1>
      <p className="app-sub">New opportunities every Monday at 8:00 and reminders about your plan.</p>
      <NotificationsCard />
      {rows?.length ? (
        <div className="app-note-list">
          {rows.map((row) => (
            <Link key={row.id} href={row.url} className={`app-note${row.read_at ? "" : " unread"}`}>
              <strong>{row.title}</strong>
              <p>{row.body}</p>
              <time className="muted" dateTime={row.deliver_at}>
                {fmt.format(new Date(row.deliver_at))}
              </time>
            </Link>
          ))}
        </div>
      ) : (
        <section className="app-card">
          <p className="muted" style={{ margin: 0 }}>Nothing yet. Your first opportunities arrive on a Monday at 8:00.</p>
        </section>
      )}
    </div>
  );
}
