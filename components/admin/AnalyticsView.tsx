import Link from "next/link";
import { AutoRefresh } from "@/components/admin/AutoRefresh";

export const ANALYTICS_RANGES = [7, 30, 90] as const;

type Day = { day: string; visitors: number; views: number };
export type AnalyticsData = {
  days: number;
  visitors: number;
  views: number;
  today_visitors: number;
  today_views: number;
  live_visitors: number;
  signed_in_share: number;
  daily: Day[];
  pages: { path: string; views: number; visitors: number }[];
  referrers: { source: string; visitors: number }[];
  devices: { device: string; visitors: number }[];
};

const fmt = (n: number) => n.toLocaleString("en-US");
const dayLabel = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", ...opts });

/** The admin Analytics page body (app/admin/analytics). */
export function AnalyticsView({ data, range }: { data: AnalyticsData; range: number }) {
  const daily = data.daily ?? [];
  const max = Math.max(1, ...daily.map((d) => d.visitors));
  const labelEvery = range === 7 ? 1 : range === 30 ? 5 : 14;
  const devicesTotal = Math.max(1, data.devices.reduce((sum, d) => sum + d.visitors, 0));
  const pagesMax = Math.max(1, ...data.pages.map((p) => p.views));
  const refMax = Math.max(1, ...data.referrers.map((r) => r.visitors));
  const perVisitor = data.visitors ? (data.views / data.visitors).toFixed(1) : "0";

  return (
    <div className="stack" style={{ gap: 28 }}>
      <AutoRefresh seconds={60} />
      <div className="stack" style={{ gap: 6 }}>
        <h1 className="ws-h1">Analytics</h1>
        <p className="muted" style={{ margin: 0 }}>
          Visitors to the site. Admins and bots aren&apos;t counted, and no personal data is kept.
        </p>
      </div>

      <nav className="range-tabs" aria-label="Period">
        {ANALYTICS_RANGES.map((r) => (
          <Link
            key={r}
            href={`/admin/analytics?range=${r}`}
            className={r === range ? "on" : undefined}
            aria-current={r === range ? "true" : undefined}
            scroll={false}
          >
            {r} days
          </Link>
        ))}
      </nav>

      <div className="stats">
        <div className="stat">
          <span className="k">Visitors, {range} days</span>
          <span className="v num">{fmt(data.visitors)}</span>
          <span className="s">Different browsers</span>
        </div>
        <div className="stat">
          <span className="k">Page views</span>
          <span className="v num">{fmt(data.views)}</span>
          <span className="s">{perVisitor} pages per visitor</span>
        </div>
        <div className="stat">
          <span className="k">Today</span>
          <span className="v num">{fmt(data.today_visitors)}</span>
          <span className="s">
            {fmt(data.today_views)} page {data.today_views === 1 ? "view" : "views"}
          </span>
        </div>
        <div className="stat">
          <span className="k">On the site now</span>
          <span className="v num">{fmt(data.live_visitors)}</span>
          <span className="s">Last 5 minutes · {data.signed_in_share}% signed in</span>
        </div>
      </div>

      <section className="panel stack" style={{ gap: 16 }}>
        <div className="stack" style={{ gap: 4 }}>
          <h2 className="ws-h2">Visitors per day</h2>
          <span className="muted" style={{ fontSize: 14 }}>
            Ethiopian time. Hover a day for its numbers.
          </span>
        </div>
        <div className="vchart" style={{ "--cols": daily.length } as React.CSSProperties} role="img" aria-label={`Visitors per day for the last ${range} days`}>
          {daily.map((d, i) => {
            const isToday = i === daily.length - 1;
            const label = isToday ? "Today" : i % labelEvery === 0 && i < daily.length - 4 ? dayLabel(d.day, range === 7 ? { weekday: "short" } : { day: "numeric", month: "short" }) : "";
            return (
              <div key={d.day} className={isToday ? "vcol today" : "vcol"}>
                <span className="vbar-wrap">
                  <span className="vbar" style={{ height: `${(d.visitors / max) * 100}%` }} />
                  <span className="vtip" role="tooltip">
                    <strong>{dayLabel(d.day, { weekday: "short", day: "numeric", month: "short" })}</strong>
                    {fmt(d.visitors)} {d.visitors === 1 ? "visitor" : "visitors"}
                    <br />
                    {fmt(d.views)} page {d.views === 1 ? "view" : "views"}
                  </span>
                </span>
                <span className="vlabel">{label ? <span>{label}</span> : null}</span>
              </div>
            );
          })}
        </div>
        <details className="vtable">
          <summary>Show as a table</summary>
          <table className="wlt">
            <thead>
              <tr>
                <th>Day</th>
                <th>Visitors</th>
                <th>Page views</th>
              </tr>
            </thead>
            <tbody>
              {[...daily].reverse().map((d) => (
                <tr key={d.day}>
                  <td>{dayLabel(d.day, { weekday: "short", day: "numeric", month: "short" })}</td>
                  <td className="num">{fmt(d.visitors)}</td>
                  <td className="num">{fmt(d.views)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>

      <div className="two">
        <section className="panel stack" style={{ gap: 14 }}>
          <h2 className="ws-h2">Most viewed pages</h2>
          {data.pages.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              No visits yet.
            </p>
          ) : (
            <ul className="hbars">
              {data.pages.map((p) => (
                <li key={p.path}>
                  <span className="hbar" style={{ width: `${(p.views / pagesMax) * 100}%` }} />
                  <span className="hbar-label">{p.path}</span>
                  <span className="hbar-value num" title={`${fmt(p.visitors)} visitors`}>
                    {fmt(p.views)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="stack" style={{ gap: 16 }}>
          <section className="panel stack" style={{ gap: 14 }}>
            <h2 className="ws-h2">Where visitors came from</h2>
            {data.referrers.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                No visits yet.
              </p>
            ) : (
              <ul className="hbars">
                {data.referrers.map((r) => (
                  <li key={r.source}>
                    <span className="hbar" style={{ width: `${(r.visitors / refMax) * 100}%` }} />
                    <span className="hbar-label">{r.source}</span>
                    <span className="hbar-value num">{fmt(r.visitors)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel stack" style={{ gap: 14 }}>
            <h2 className="ws-h2">Devices</h2>
            {data.devices.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                No visits yet.
              </p>
            ) : (
              <ul className="hbars">
                {data.devices.map((d) => (
                  <li key={d.device}>
                    <span className="hbar" style={{ width: `${(d.visitors / devicesTotal) * 100}%` }} />
                    <span className="hbar-label" style={{ textTransform: "capitalize" }}>
                      {d.device}
                    </span>
                    <span className="hbar-value num">{Math.round((d.visitors / devicesTotal) * 100)}%</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
