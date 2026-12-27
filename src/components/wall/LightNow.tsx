"use client";

import { useLayoutEffect } from "react";
import { hourNow } from "@/lib/hour-now";
import { STORAGE_KEYS } from "@/lib/storage";

function setHour() {
  let place = null;
  try {
    place = JSON.parse(localStorage.getItem(STORAGE_KEYS.settings) ?? "null")?.location ?? null;
  } catch {
    // Without a saved place the time zone is enough.
  }
  document.documentElement.dataset.now = hourNow(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone, place);
}

// Keeps the wall on the hour it is outside when the reader comes back to a tab
// that was left open. The first paint is set by the script beside it.
export function LightNow() {
  useLayoutEffect(() => {
    setHour();
    const onReturn = () => document.visibilityState === "visible" && setHour();
    document.addEventListener("visibilitychange", onReturn);
    return () => document.removeEventListener("visibilitychange", onReturn);
  }, []);
  return null;
}
