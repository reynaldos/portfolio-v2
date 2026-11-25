import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { SECTION_KINDS } from "@/lib/admin-schemas";
import { getProject, getProjects } from "@/lib/data";
import { mediaUrl, years } from "@/lib/site";

export const ensureStatic = "navigation";

export async function generateStaticParams() {
  return (await getProjects()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const found = await getProject((await params).slug);
  return found ? { title: found.project.title, description: found.project.subtitle } : {};
}

type Section = { kind: string; heading: string; body: string; mediaKey?: string; mediaAlt?: string };

const paras = (t: string) => t.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
const kindLabel = (k: string) => SECTION_KINDS.find(([x]) => x === k)?.[1] ?? k;
const isVideo = (key: string) => /\.(mp4|webm)$/i.test(key);

function Media({ k, alt }: { k: string; alt: string }) {
  return isVideo(k) ? (
    <video src={mediaUrl(k)} aria-label={alt} controls muted loop playsInline preload="metadata" className="w-full border-2 border-ink" />
  ) : (
    <Image src={mediaUrl(k)} alt={alt} width={1280} height={800} sizes="(max-width: 720px) 100vw, 60vw" className="h-auto w-full border-2 border-ink" />
  );
}

export default function CasePage({ params }: PageProps<"/work/[slug]">) {
  return (
    <Suspense>
      <Case params={params} />
    </Suspense>
  );
}

// Plain case study: every field that is set, nothing for one that is not. The 3D layers join in Phase 7.
async function Case({ params }: { params: PageProps<"/work/[slug]">["params"] }) {
  const found = await getProject((await params).slug);
  if (!found) notFound();
  const { project: p, prev, next } = found;
  const sections = (Array.isArray(p.sections) ? p.sections : []) as Section[];
  const facts = [
    ["TYPE", p.type.toUpperCase()],
    ["ROLE", p.role],
    ["COMPANY", p.company],
    ["YEAR", years(p.yearStart, p.yearEnd)],
  ].filter((f): f is [string, string] => !!f[1]);
  const layers = [
    ["10 IDEA", p.summary],
    ["20 DESIGN", p.designNote],
    ["30 BUILD", p.stack.join(" · ")],
    ["40 TEST", p.testNote],
    ["50 SHIP", p.liveUrl && `${p.linkStatus.toUpperCase()} · ${p.liveUrl.replace(/^https?:\/\//, "")}`],
  ].filter((l): l is [string, string] => !!l[1]);

  return (
    <article className="wrap grid gap-10 py-12">
      <Link href="/work" className="nav w-fit">
        ← ALL WORK
      </Link>
      <header className="grid gap-3">
        <p className="cap">FIG. 3 — {p.title.toUpperCase()}</p>
        <h1 className="h1">{p.title}</h1>
        <p className="text-lg">{p.subtitle}</p>
      </header>
      {/* the work page's inspection-table cover zooms into this box (same name, one per page) */}
      <ViewTransition name={`cover-${p.slug}`} share="zoom" default="none">
        <div data-hero className="pt flat">
          <Image src={mediaUrl(p.coverKey)} alt={p.coverAlt} width={1440} height={900} sizes="(max-width: 1440px) 100vw, 1440px" fetchPriority="high" className="block h-auto w-full" />
        </div>
      </ViewTransition>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="grid content-start gap-8">
          {layers.length > 0 && (
            <dl className="grid gap-px border-2 border-ink bg-ink sm:grid-cols-2">
              {layers.map(([k, t]) => (
                <div key={k} className="grid content-start gap-1 bg-bg p-3">
                  <dt className="lbl">{k}</dt>
                  <dd className="text-sm break-words">{t}</dd>
                </div>
              ))}
            </dl>
          )}
          {sections.map((s, i) => (
            <section key={i} className="grid max-w-[68ch] gap-2">
              <p className="lbl">{kindLabel(s.kind)}</p>
              <h2 className="h2">{s.heading}</h2>
              {paras(s.body).map((t, j) => (
                <p key={j}>{t}</p>
              ))}
              {s.mediaKey && <Media k={s.mediaKey} alt={s.mediaAlt ?? ""} />}
            </section>
          ))}
          {p.media.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {p.media.map((m) => (
                <Media key={m.id} k={m.key} alt={m.alt} />
              ))}
            </div>
          )}
        </div>
        <aside className="grid content-start gap-6">
          {facts.length > 0 && (
            <dl className="facts">
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt className="lbl">{k}</dt>
                  <dd className="mono text-sm">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          {p.stack.length > 0 && (
            <div className="grid gap-2">
              <p className="lbl">PARTS LIST</p>
              <ul className="flex flex-wrap gap-2">
                {p.stack.map((s) => (
                  <li key={s} className="chip">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {(p.liveUrl || p.repoUrl) && (
            <p className="flex flex-wrap gap-2">
              {p.liveUrl && p.linkStatus !== "offline" && (
                <a className="bt go" href={p.liveUrl} target="_blank" rel="noopener">
                  VISIT{p.linkStatus === "archived" && " (ARCHIVED)"} ↗
                </a>
              )}
              {p.repoUrl && (
                <a className="bt" href={p.repoUrl} target="_blank" rel="noopener">
                  REPO ↗
                </a>
              )}
            </p>
          )}
          {p.proof.length > 0 && (
            <ul className="grid gap-2">
              {p.proof.map((t) => (
                <li key={t} className="warn w-fit">
                  {t}
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
      {prev.slug !== p.slug && (
        <nav aria-label="More work" className="flex flex-wrap justify-between gap-4 border-t-2 border-ink pt-6">
          <Link href={`/work/${prev.slug}`} className="bt">
            ← PREVIOUS · {prev.title}
          </Link>
          <Link href={`/work/${next.slug}`} className="bt">
            NEXT · {next.title} →
          </Link>
        </nav>
      )}
    </article>
  );
}
