import Link from "next/link";
import { Suspense } from "react";
import { getProjects } from "@/lib/data";
import { years } from "@/lib/site";

export const metadata = { title: "Work" };

type Project = Awaited<ReturnType<typeof getProjects>>[number];
type Filter = { type?: string; stack?: string };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.toLowerCase() || undefined;
const href = (f: Filter) => {
  const q = new URLSearchParams(Object.entries(f).filter((e): e is [string, string] => !!e[1])).toString();
  return q ? `/work?${q}` : "/work";
};

// Plain parts list: the keyboard and no-JS path. The warehouse rack joins it in Phase 6.
export default async function Work({ searchParams }: PageProps<"/work">) {
  const projects = await getProjects();
  return (
    <div className="wrap grid gap-6 py-12">
      <header className="grid gap-3">
        <p className="cap">FIG. 6 — WAREHOUSE. ONE BAY FOR EACH PRODUCT.</p>
        <h1 className="h1">ALL WORK</h1>
        <p className="lbl">{projects.length} SHIPPED</p>
      </header>
      {/* the static page holds the full list; a filtered URL streams its own */}
      <Suspense fallback={<Parts projects={projects} filter={{}} />}>
        <Filtered projects={projects} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Filtered({ projects, searchParams }: { projects: Project[]; searchParams: PageProps<"/work">["searchParams"] }) {
  const sp = await searchParams;
  return <Parts projects={projects} filter={{ type: one(sp.type), stack: one(sp.stack) }} />;
}

function Parts({ projects, filter }: { projects: Project[]; filter: Filter }) {
  const types = [...new Set(projects.map((p) => p.type))];
  const count = new Map<string, number>();
  for (const s of projects.flatMap((p) => p.stack)) count.set(s, (count.get(s) ?? 0) + 1);
  const stacks = [...count.keys()].sort((a, b) => count.get(b)! - count.get(a)! || a.localeCompare(b));
  const rows = projects.filter((p) => (!filter.type || p.type === filter.type) && (!filter.stack || p.stack.some((s) => s.toLowerCase() === filter.stack)));
  const chip = (label: string, f: Filter, on: boolean) => (
    <Link key={label} className="chip" href={href(f)} scroll={false} aria-current={on || undefined}>
      {label}
    </Link>
  );

  return (
    <div className="grid gap-4">
      <nav aria-label="Filter by type" className="flex flex-wrap items-center gap-2">
        <span className="lbl mr-1">TYPE</span>
        {chip("ALL", { stack: filter.stack }, !filter.type)}
        {types.map((t) => chip(t, { ...filter, type: filter.type === t ? undefined : t }, filter.type === t))}
      </nav>
      <nav aria-label="Filter by stack" className="flex flex-wrap items-center gap-2">
        <span className="lbl mr-1">STACK</span>
        {stacks.map((s) => {
          const on = filter.stack === s.toLowerCase();
          return chip(s, { ...filter, stack: on ? undefined : s.toLowerCase() }, on);
        })}
      </nav>
      {rows.length ? (
        <div className="parts pt flat">
          <table>
            <caption className="lbl">
              PARTS LIST · {rows.length} OF {projects.length}
            </caption>
            <thead>
              <tr>
                <th scope="col">NO.</th>
                <th scope="col">PART NAME</th>
                <th scope="col">TYPE</th>
                <th scope="col">STACK</th>
                <th scope="col">YEAR</th>
                <th scope="col">STATE</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.slug}>
                  <td className="mono">{String(projects.indexOf(p) + 1).padStart(2, "0")}</td>
                  <td>
                    <Link href={`/work/${p.slug}`} className="name">
                      {p.title}
                    </Link>
                    <span className="block text-sm text-dim">{p.subtitle}</span>
                  </td>
                  <td className="mono">{p.type.toUpperCase()}</td>
                  <td className="mono">{p.stack.join(" · ")}</td>
                  <td className="mono">{years(p.yearStart, p.yearEnd) || "—"}</td>
                  <td className="mono">1.00 SHIPPED</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>
          No project matches.{" "}
          <Link href="/work" scroll={false}>
            Clear the filters
          </Link>
          .
        </p>
      )}
    </div>
  );
}
