"use client";

import { useEffect } from "react";
// Loading this module starts listening for the browser's install signal.
import "@/lib/pwa/install";
import { checkPushOwnerAction, savePushSubscriptionAction } from "@/lib/push/actions";

/** This device's push subscription, if notifications are on (never waits long). */
async function deviceSubscription(): Promise<PushSubscription | null> {
  if (!("serviceWorker" in navigator)) return null;
  const registration = await Promise.race([
    navigator.serviceWorker.getRegistration(),
    new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 1500)),
  ]);
  return registration ? registration.pushManager.getSubscription() : null;
}

/** Registers the service worker (public/sw.js) in production builds and
 * gives it this page's design files to keep (see sw.js). */
export function PwaRegister() {
  // Signing out also takes this device off the account's notifications:
  // every sign-out form (data-signout) first sends the device's endpoint
  // to the server and drops the browser's subscription.
  useEffect(() => {
    const onSubmit = (event: SubmitEvent) => {
      const form = event.target as HTMLFormElement | null;
      if (!form?.hasAttribute?.("data-signout") || form.dataset.pushReady === "1") return;
      event.preventDefault();
      event.stopPropagation();
      const finish = () => {
        form.dataset.pushReady = "1";
        form.requestSubmit();
      };
      deviceSubscription()
        .then(async (subscription) => {
          if (subscription) {
            let input = form.querySelector<HTMLInputElement>('input[name="push_endpoint"]');
            if (!input) {
              input = document.createElement("input");
              input.type = "hidden";
              input.name = "push_endpoint";
              form.appendChild(input);
            }
            input.value = subscription.endpoint;
            await subscription.unsubscribe().catch(() => false);
          }
        })
        .catch(() => {})
        .finally(finish);
    };
    document.addEventListener("submit", onSubmit, true);
    return () => document.removeEventListener("submit", onSubmit, true);
  }, []);

  // A device whose notifications belong to another account (someone used
  // it before and didn't sign out) is taken off that account.
  useEffect(() => {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    deviceSubscription()
      .then(async (subscription) => {
        if (!subscription) return;
        const result = await checkPushOwnerAction(subscription.endpoint);
        if (result.foreign) await subscription.unsubscribe().catch(() => false);
      })
      .catch(() => {});
  }, []);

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
            // Only the device's own account re-saves it (never someone
            // who just signed in on a device another person set up).
            if (!(await checkPushOwnerAction(subscription.endpoint)).mine) return;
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
