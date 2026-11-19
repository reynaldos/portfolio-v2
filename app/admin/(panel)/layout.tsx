import { Suspense } from "react";
import { AdminNav } from "@/components/admin/nav";
import { Mat } from "@/components/site/mat";
import { logout } from "@/lib/actions/auth";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Admin", robots: { index: false } };
// Every admin page reads live data, so the panel renders on the server per request
export const instant = false;

// The panel is for Rey only: plain forms on the site tokens.
// The session check reads cookies, so it and everything under it render at request time.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    // minmax(0,1fr): a long row never widens the column past the screen. No site top strip or footer here, so the mat rulers sit at the edges
    <div className="relative min-h-dvh [--top:0px] [--bot:0px] grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr] md:grid-rows-1 md:grid-cols-[220px_minmax(0,1fr)]">
      <Mat />
      <AdminNav>
        <form action={logout}><button type="submit" className="mono text-xs text-dim hover:text-ink px-3 py-2">Log out</button></form>
      </AdminNav>
      <main className="relative p-4 md:p-6 max-w-4xl w-full min-w-0">
        <Suspense fallback={null}><Gate>{children}</Gate></Suspense>
      </main>
    </div>
  );
}

async function Gate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return children;
}
