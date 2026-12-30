"use client";

import { useEffect } from "react";

/** Registers the offline receipt cache. Safe to call twice; ignored when service workers are unavailable. */
export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* private mode or blocked */
    });
  }, []);
  return null;
}
