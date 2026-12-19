"use client";

import { useEffect } from "react";

/** Registers /sw.js in production builds so the whole app works offline. */
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    if (new URLSearchParams(location.search).has("nosw")) return;
    navigator.serviceWorker.register("/sw.js").catch((err) => {
      console.error("service worker registration failed", err);
    });
  }, []);
  return null;
}
