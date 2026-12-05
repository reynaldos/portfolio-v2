"use client";

import { useSyncExternalStore } from "react";
import { fill } from "@/lib/machine/text";

const noSub = () => () => {};

// "3h ago" from an ISO date, in the visitor's clock (empty on the server)
export function ago(iso: string, now = Date.now()) {
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  if (m < 60) return `${m}m ago`;
  if (m < 60 * 48) return `${Math.round(m / 60)}h ago`;
  return `${Math.round(m / 1440)}d ago`;
}

export function Ago({ iso, wrap = "{ago}" }: { iso: string; wrap?: string }) {
  const text = useSyncExternalStore(noSub, () => ago(iso, Math.floor(Date.now() / 60000) * 60000), () => "");
  return text ? <>{fill(wrap, { ago: text })}</> : null;
}
