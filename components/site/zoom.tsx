"use client";

import { useState, ViewTransition } from "react";

// The clicked cover takes the shared name for a moment, so a page never has two of one name and back / forward does not zoom.
export function useZoom() {
  const [on, setOn] = useState<string | null>(null);
  const arm = (slug: string) => {
    setOn(slug);
    setTimeout(() => setOn(null), 1500);
  };
  return [on, arm] as const;
}

// a cover that grows into the case page cover box (`cover-<slug>` in the case); `k` arms one of many covers of one slug
export function Zoom({ slug, on, k = slug, children }: { slug: string; on: string | null; k?: string; children: React.ReactNode }) {
  return (
    <ViewTransition name={on === k ? `cover-${slug}` : undefined} share="zoom" default="none">
      {children}
    </ViewTransition>
  );
}
