import Link from "next/link";
import { InboxOrder } from "@/components/admin/inbox-order";
import { db } from "@/lib/db";

export const instant = false;

const TABS = [["new", "New"], ["read", "Read"], ["archived", "Archived"]] as const;
type Tab = (typeof TABS)[number][0];

// Work orders from the contact page; the folder tabs pick New, Read or Archived
export default async function AdminInbox({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: raw } = await searchParams;
  const tab: Tab = TABS.find(([t]) => t === raw)?.[0] ?? "new";
  const [rows, counts, profile] = await Promise.all([
    db.contactSubmission.findMany({ where: { status: tab }, orderBy: { createdAt: "desc" }, take: 200, omit: { ipHash: true } }),
    db.contactSubmission.groupBy({ by: ["status"], _count: true }),
    db.profile.findUnique({ where: { id: 1 }, select: { timezone: true } }),
  ]);
  const count = (t: Tab) => counts.find((c) => c.status === t)?._count ?? 0;
  const when = (d: Date) => d.toLocaleString("en-US", { timeZone: profile?.timezone ?? "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  return (
    <>
      <h1 className="h2 mb-6">Inbox</h1>
      <section className="pt flat relative mt-12 min-w-0">
        <nav aria-label="Inbox folders" className="absolute bottom-full -left-0.5 flex items-end gap-1">
          {TABS.map(([t, name]) => {
            const on = t === tab;
            return (
              <Link key={t} href={`/admin/inbox?tab=${t}`} aria-current={on ? "page" : undefined} className={`lbl border-2 border-ink px-3 pt-1.5 pb-2 no-underline ${on ? "translate-y-0.5 border-b-0 bg-fill text-ink" : "bg-bg2 hover:text-ink"}`}>
                {name} · {count(t)}
              </Link>
            );
          })}
        </nav>
        <div className="p-4">
          {rows.length === 0 ? <p className="mono text-xs text-dim">Nothing here.</p> : (
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
              {rows.map((m) => <InboxOrder key={m.id} o={{ ...m, when: when(m.createdAt) }} />)}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
