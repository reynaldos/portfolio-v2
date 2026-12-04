"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const NAV = [
  ["/admin/profile", "Profile"],
  ["/admin/projects", "Projects"],
  ["/admin/machine", "Machine"],
  ["/admin/inbox", "Inbox"],
  ["/admin/password", "Password"],
] as const;

// A column on wide screens; on phones a top bar whose button slides the same column in. A tap on a link closes it.
export function AdminNav({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  return (
    <>
      <header className="md:hidden sticky top-0 z-20 bg-bg border-b-2 border-ink h-12 px-2 flex items-center gap-2">
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="admin-nav" aria-label={open ? "Close menu" : "Open menu"} className="h-11 w-11 grid place-items-center text-xl">
          {open ? "✕" : "☰"}
        </button>
        <span className="lbl">reysanchez.dev · Admin</span>
      </header>
      {open && <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="md:hidden fixed inset-0 top-12 z-10 bg-black/60" />}
      <aside id="admin-nav" className={`${open ? "translate-x-0" : "-translate-x-full"} md:translate-x-0 transition-transform fixed md:sticky top-12 md:top-0 bottom-0 left-0 md:h-dvh z-10 w-64 md:w-auto bg-bg border-r-2 border-ink p-4 flex flex-col gap-1 min-w-0`}>
        <div className="hidden md:block lbl mb-3">reysanchez.dev · Admin</div>
        {NAV.map(([href, name]) => {
          const on = path === href || path.startsWith(`${href}/`);
          return <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={on ? "page" : undefined} className={`mono text-sm px-3 py-2 no-underline ${on ? "bg-ink text-bg" : "text-ink hover:bg-bg2"}`}>{name}</Link>;
        })}
        <div className="mt-auto pt-4 flex flex-col gap-2 min-w-0">
          <Link href="/" target="_blank" className="mono text-xs text-dim px-3 py-2">View site ↗</Link>
          {children}
        </div>
      </aside>
    </>
  );
}
