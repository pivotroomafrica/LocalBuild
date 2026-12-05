"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/** A random id this browser keeps, so visitors can be counted without
 * knowing who they are. */
function visitorId(): string | null {
  try {
    let id = window.localStorage.getItem("pr-vid");
    if (!id) {
      id = crypto.randomUUID();
      window.localStorage.setItem("pr-vid", id);
    }
    return id;
  } catch {
    return null;
  }
}

/** Counts a page view for the admin Analytics page on every page change. */
export function VisitTracker() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !pathname || pathname.startsWith("/admin")) return;
    const vid = visitorId();
    if (!vid) return;
    // Where they came from only matters for the first page of a visit.
    const ref = first.current ? document.referrer : "";
    first.current = false;
    const body = JSON.stringify({ path: pathname, ref, vid });
    try {
      if (!navigator.sendBeacon?.("/api/analytics", new Blob([body], { type: "application/json" }))) {
        fetch("/api/analytics", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
      }
    } catch {
      /* never break the page */
    }
  }, [pathname]);

  return null;
}
