"use client";

import { useEffect } from "react";
import { watchRegistration } from "@/lib/swUpdate";

/** Registers /sw.js in production builds so the whole app works offline, and checks for a new release on each open. */
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    if (new URLSearchParams(location.search).has("nosw")) return;
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        watchRegistration(reg);
        void reg.update().catch(() => undefined);
      })
      .catch((err) => {
        console.error("service worker registration failed", err);
      });
  }, []);
  return null;
}
