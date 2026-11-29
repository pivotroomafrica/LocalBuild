"use client";

import { useEffect } from "react";
// Loading this module starts listening for the browser's install signal.
import "@/lib/pwa/install";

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
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}
