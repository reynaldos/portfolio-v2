import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectForm, type Media, type Sec } from "@/components/admin/project-form";
import { stackBank } from "@/lib/admin-schemas";
import { db } from "@/lib/db";
import { r2Ready } from "@/lib/r2";

export const instant = false;

export default async function AdminProject({ params }: PageProps<"/admin/projects/[id]">) {
  const { id } = await params;
  const [p, used] = await Promise.all([
    db.project.findUnique({ where: { id }, include: { media: { orderBy: { sortOrder: "asc" } } } }),
    db.project.findMany({ select: { stack: true } }),
  ]);
  if (!p) notFound();
  const { stack, proof, media, sections, ...rest } = p;
  const values = Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, v == null || typeof v === "object" ? "" : String(v)]));
  return (
    <>
      <p className="mono text-xs text-dim mb-2"><Link href="/admin/projects">Projects</Link> / {p.title}</p>
      <h1 className="h2 mb-6">{p.title}</h1>
      <ProjectForm
        id={p.id}
        values={{ ...values, proof: proof.join("\n") }}
        stack={stack}
        bank={stackBank(used)}
        media={media.map((m): Media => ({ key: m.key, alt: m.alt, kind: m.kind }))}
        sections={(Array.isArray(sections) ? sections : []) as Sec[]}
        uploads={r2Ready()}
      />
    </>
  );
}
