"use client";

import { useSyncExternalStore } from "react";

const tick = (cb: () => void) => {
  const id = setInterval(cb, 15_000);
  return () => clearInterval(id);
};

const fmt = (tz: string) => new Date().toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" });
function now(tz: string) {
  try {
    return fmt(tz);
  } catch {
    return fmt("America/New_York");
  }
}

// Rey's local time; empty on the server, so the static page has no wrong time in it
export function Clock({ tz }: { tz: string }) {
  const time = useSyncExternalStore(tick, () => now(tz), () => "");
  return <span className="clock">{time}</span>;
}
