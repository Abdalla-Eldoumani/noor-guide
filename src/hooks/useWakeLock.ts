"use client";

import { useEffect, useState } from "react";

// Keeps the screen on while the page is open. The browser drops the lock when
// the reader leaves the tab, so it's asked for again on return. Where it isn't
// allowed, nothing is said and nothing breaks.
export function useWakeLock(): boolean {
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (!("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let gone = false;

    const ask = async () => {
      if (document.visibilityState !== "visible" || (lock && !lock.released)) return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (gone) {
          void next.release();
          return;
        }
        lock = next;
        setHeld(true);
      } catch {
        // A low battery is one reason to be refused.
      }
    };

    void ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", ask);
      void lock?.release();
    };
  }, []);

  return held;
}
