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

// v1 lamp: on shift Mon–Fri 9–5 New York time. A real ping from Rey's Mac replaces it later.
export function onShift(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, x.value]));
  const h = +p.hour;
  return !["Sat", "Sun"].includes(p.weekday) && h >= 9 && h < 17;
}

// Empty on the server, so the static page has no wrong state in it
export function Shift({ dot = true }: { dot?: boolean }) {
  const on = useSyncExternalStore(tick, () => onShift(), () => null);
  if (on === null) return null;
  return (
    <>
      {dot && <i className={on ? "on" : undefined} aria-hidden="true" />}
      <span className="lb">{on ? "ONLINE" : "OFF SHIFT"}</span>
    </>
  );
}
