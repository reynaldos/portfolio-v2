"use client";

import { useState } from "react";

export function CopyEmail({ email }: { email: string }) {
  const [done, setDone] = useState(false);
  const copy = () =>
    navigator.clipboard?.writeText(email).then(() => {
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    });
  return (
    <button type="button" className="bt sm" onClick={copy}>
      <span aria-live="polite">{done ? "COPIED" : "COPY"}</span>
    </button>
  );
}
