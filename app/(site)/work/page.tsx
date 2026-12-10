import { getImageProps } from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Warehouse } from "@/components/work/warehouse";
import { getMachineText, getProfile, getProjects } from "@/lib/data";
import { pad } from "@/lib/machine/math";
import { fill } from "@/lib/machine/text";
import { mediaUrl, years } from "@/lib/site";
import { type Bay, CAPACITY, YOU, lit } from "@/lib/warehouse";
import { Belt, BELT } from "@/components/site/belt";

export const metadata = { title: "Work" };

type Project = Awaited<ReturnType<typeof getProjects>>[number];
type Filter = { type?: string; tech?: string };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.toLowerCase() || undefined;
const href = (f: Filter) => {
  const q = new URLSearchParams(Object.entries(f).filter((e): e is [string, string] => !!e[1])).toString();
  return q ? `/work?${q}` : "/work";
};
// the 640 px cover from the image optimizer (the first srcSet entry)
const cover640 = (src: string, alt: string) => getImageProps({ src, alt, width: 640, height: 400 }).props.srcSet?.split(" ")[0] ?? src;
const bay = (p: Project, n: string): Bay => ({ slug: p.slug, n, name: p.title, line: p.subtitle, stack: p.stack, type: p.type, cover: cover640(mediaUrl(p.coverKey), p.coverAlt), alt: p.coverAlt, live: p.liveUrl, repo: p.repoUrl, status: p.linkStatus, year: years(p.yearStart, p.yearEnd) });

// The warehouse on desktop (client island over the rack data); the plain parts list is the phone, keyboard and no-JS path.
export default async function Work({ searchParams }: PageProps<"/work">) {
  const [projects, profile, text] = await Promise.all([getProjects(), getProfile(), getMachineText()]);
  const t = text.warehouse;
  const rack = projects.filter((p) => p.type !== "experiment");
  const items: Bay[] = rack.map((p, i) => bay(p, pad(i + 1)));
  items.push({ slug: YOU, n: pad(Math.max(CAPACITY, rack.length) + 1), name: t.yourBay, line: t.yourLine, stack: [], type: "yours", cover: "", alt: "", live: null, repo: null, status: "live", year: "" });
  const experiments = projects.filter((p) => p.type === "experiment").map((p, i) => bay(p, `X${i + 1}`));
  return (
    <Belt>
      <div className="wrap w-pg">
        <header className="w-hd">
          <div>
            <p className="cap">{t.caption}</p>
            <h1 className="h1">{t.title}</h1>
          </div>
          <p className="mono w-sum">{fill(t.count, { n: rack.length })}</p>
        </header>
        <Warehouse items={items} experiments={experiments} techs={profile.skills} text={t} />
        {/* the rack on a phone: one bay per row. Server HTML, so it works with no JS. */}
        <Bays items={items} label={t.rack} yourType={t.yourType} />
        {experiments.length > 0 && (
          <>
            <p className="lbl w-pxh">{t.plateExperiments}</p>
            <Bays items={experiments} label={t.plateExperiments} yourType={t.yourType} />
          </>
        )}
        <div className="w-srv">
          {/* the static page holds the full list; a filtered URL streams its own */}
          <Suspense fallback={<Parts projects={projects} techs={profile.skills} filter={{}} />}>
            <Filtered projects={projects} techs={profile.skills} searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </Belt>
  );
}

// One bay per row: number, cover, name, type and the shipped lamp. The open bay goes to the work order.
function Bays({ items, label, yourType }: { items: Bay[]; label: string; yourType: string }) {
  return (
    <ol className="w-ph" aria-label={label}>
      {items.map((b) => {
        const you = b.slug === YOU;
        return (
          <li key={b.slug}>
            <Link className="w-pb" href={you ? "/contact" : `/work/${b.slug}`} transitionTypes={BELT}>
              <span className="w-pn">{b.n}</span>
              {b.cover ? (
                // eslint-disable-next-line @next/next/no-img-element -- the src is already the optimized 640 px URL
                <img className="w-pc" src={b.cover} alt="" loading="lazy" />
              ) : (
                <span className="w-pc w-pe" aria-hidden="true" />
              )}
              <span className="w-pt">
                <span className="w-pnm">{b.name}</span>
                <span className="lbl">{you ? yourType : [b.type.toUpperCase(), b.year].filter(Boolean).join(" · ")}</span>
              </span>
              <i className={you ? "lamp" : "lamp on"} aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

async function Filtered({ projects, techs, searchParams }: { projects: Project[]; techs: string[]; searchParams: PageProps<"/work">["searchParams"] }) {
  const sp = await searchParams;
  return <Parts projects={projects} techs={techs} filter={{ type: one(sp.type), tech: one(sp.tech) }} />;
}

// the tech chips are the same 8 profile skills as the rack, with the same match rule
function Parts({ projects, techs, filter }: { projects: Project[]; techs: string[]; filter: Filter }) {
  const types = [...new Set(projects.map((p) => p.type))];
  const tech = techs.find((t) => t.toLowerCase() === filter.tech);
  const on = tech ? lit(projects, tech) : null;
  const rows = projects.filter((p) => (!filter.type || p.type === filter.type) && (!on || on.has(p.slug)));
  const chip = (label: string, f: Filter, on: boolean) => (
    <Link key={label} className="chip" href={href(f)} scroll={false} aria-current={on || undefined}>
      {label}
    </Link>
  );

  return (
    <div className="grid gap-4">
      <nav aria-label="Filter by type" className="flex flex-wrap items-center gap-2">
        <span className="lbl mr-1">TYPE</span>
        {chip("ALL", { tech: filter.tech }, !filter.type)}
        {types.map((t) => chip(t, { ...filter, type: filter.type === t ? undefined : t }, filter.type === t))}
      </nav>
      <nav aria-label="Filter by stack" className="flex flex-wrap items-center gap-2">
        <span className="lbl mr-1">STACK</span>
        {techs.map((t) => {
          const sel = t === tech;
          return chip(`${t} ${lit(projects, t).size}`, { ...filter, tech: sel ? undefined : t.toLowerCase() }, sel);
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
                    <Link href={`/work/${p.slug}`} className="name" transitionTypes={BELT}>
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
