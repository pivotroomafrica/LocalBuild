"use client";

import { useEffect } from "react";
// Loading this module starts listening for the browser's install signal.
import "@/lib/pwa/install";
import { savePushSubscriptionAction } from "@/lib/push/actions";

/** Registers the service worker (public/sw.js) in production builds and
 * gives it this page's design files to keep (see sw.js). */
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
      // Hand the worker this page's design files to keep on the device.
      navigator.serviceWorker.ready
        .then((registration) => {
          const urls = [
            ...Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"], link[rel="preload"]')).map(
              (link) => link.href,
            ),
            ...Array.from(document.querySelectorAll<HTMLScriptElement>("script[src]")).map((script) => script.src),
          ];
          registration.active?.postMessage({ type: "cache-urls", urls });
        })
        .catch(() => {});
      // In the installed app, re-save this device's notification
      // subscription as the app's (072), which retires a duplicate one
      // left from a browser tab on the same phone. Once per session.
      const standalone =
        window.matchMedia?.("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
      let done = false;
      try {
        done = sessionStorage.getItem("pr-push-app") === "1";
      } catch {}
      if (standalone && !done && "Notification" in window && Notification.permission === "granted") {
        navigator.serviceWorker.ready
          .then((registration) => registration.pushManager.getSubscription())
          .then(async (subscription) => {
            if (!subscription) return;
            const result = await savePushSubscriptionAction(subscription.toJSON(), navigator.userAgent, true);
            if (result.ok) {
              try {
                sessionStorage.setItem("pr-push-app", "1");
              } catch {}
            }
          })
          .catch(() => {});
      }
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}
