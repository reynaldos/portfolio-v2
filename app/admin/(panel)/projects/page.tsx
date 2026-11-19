import Link from "next/link";
import { FeaturedDialog, OrderDialog } from "@/components/admin/order-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { publishable } from "@/lib/admin-schemas";
import { createProject, setStatus } from "@/lib/actions/projects";
import { db } from "@/lib/db";

export const instant = false;

export default async function AdminProjects() {
  const projects = await db.project.findMany({ orderBy: { sortOrder: "asc" } });
  const item = (p: (typeof projects)[number]) => ({ id: p.id, title: p.title, live: p.status === "published", cover: p.coverKey });
  const published = projects.filter((p) => p.status === "published");
  const featured = published.filter((p) => p.featured !== null).sort((a, b) => a.featured! - b.featured!);
  return (
    <>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-6">
        <h1 className="h2">Projects · {projects.length}</h1>
        <div className="flex gap-2">
          <FeaturedDialog featured={featured.map(item)} published={published.map(item)} />
          <OrderDialog items={projects.map(item)} />
        </div>
      </div>
      <form action={createProject} className="pt flat flex gap-2 flex-wrap items-end p-4 mb-6">
        <div className="grid gap-1 flex-1 min-w-48"><Label htmlFor="new-title">New project title</Label><Input id="new-title" name="title" required /></div>
        <button type="submit" className="bt go">Create draft</button>
      </form>
      {projects.length === 0 && <p className="mono text-xs text-dim">None yet.</p>}
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-1">
        {projects.map((p) => {
          const live = p.status === "published";
          const ready = live || publishable(p);
          return (
            <li key={p.id} className="flex items-center gap-2 border-2 border-ink bg-bg2 px-2 py-1">
              <Link href={`/admin/projects/${p.id}`} className="flex items-center gap-3 flex-1 min-w-0 py-2 text-ink no-underline">
                <span className="text-sm flex-1 min-w-0 truncate">{p.title}{p.subtitle && <span className="text-dim"> · {p.subtitle}</span>}</span>
                {p.featured !== null && live && <span className="mono text-[11px] text-spot">FEATURED {p.featured}</span>}
              </Link>
              {live && <a href={`/work/${p.slug}`} target="_blank" rel="noopener" aria-label={`View ${p.title} on the site`} className="mono text-[11px] px-2">VIEW ↗</a>}
              <form action={setStatus.bind(null, p.id, live ? "draft" : "published")}>
                <button type="submit" aria-pressed={live} disabled={!ready} title={ready ? (live ? "Unpublish" : "Publish") : "Add a subtitle, summary, stack and cover to publish"} className="bt sm w-20">{live ? "Live" : "Draft"}</button>
              </form>
            </li>
          );
        })}
      </ul>
    </>
  );
}
