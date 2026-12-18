import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CaseHero, Plate, type Slide } from "@/components/case/case";
import { exitDraft } from "@/lib/actions/draft";
import { SECTION_KINDS } from "@/lib/admin-schemas";
import { getMachineText, getProject, getProjects } from "@/lib/data";
import { pad } from "@/lib/machine/math";
import { fill } from "@/lib/machine/text";
import { mediaUrl, years } from "@/lib/site";
import { Belt, BELT } from "@/components/site/belt";

export const ensureStatic = "navigation";

export async function generateStaticParams() {
  return (await getProjects()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const found = await getProject((await params).slug);
  return found ? { title: found.project.title, description: found.project.subtitle } : {};
}

type Section = { kind: string; heading: string; body: string; mediaKey?: string; mediaAlt?: string };
type Text = Awaited<ReturnType<typeof getMachineText>>["case"];

const paras = (t: string) => t.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
const kindLabel = (k: string) => SECTION_KINDS.find(([x]) => x === k)?.[1] ?? k;
const host = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

export default function CasePage({ params }: PageProps<"/work/[slug]">) {
  return (
    <Suspense>
      <Case params={params} />
    </Suspense>
  );
}

// the one data read of the page (getProject also finds drafts in draft mode)
async function Case({ params }: { params: PageProps<"/work/[slug]">["params"] }) {
  const [found, all] = await Promise.all([getProject((await params).slug), getMachineText()]);
  if (!found) notFound();
  return (
    <Belt key={found.project.slug}>
      <CaseView {...found} text={all.case} />
    </Belt>
  );
}

type Found = NonNullable<Awaited<ReturnType<typeof getProject>>>;

// The case study: header, the media window with the parts list, notes and proof beside it, the written sections, the way on.
function CaseView({ project: p, prev, next, n, total, drafts, text }: Found & { text: Text }) {
  const sections = (Array.isArray(p.sections) ? p.sections : []) as Section[];
  const more = total > 1;
  // plates count in reading order: the window, then the sections
  let plates = 0;
  const slide = (k: string, alt: string): Slide => ({ src: mediaUrl(k), alt, label: fill(text.plate, { n: pad(++plates) }) });
  // the window shows the media; the cover when there is none
  const slides = p.media.length ? p.media.map((m) => slide(m.key, m.alt)) : [slide(p.coverKey, p.coverAlt)];
  const prevLabel = fill(text.prev, { n: pad(((n + total - 2) % total) + 1), name: prev.title.toUpperCase() });
  const nextLabel = fill(text.next, { n: pad((n % total) + 1), name: next.title.toUpperCase() });
  const visit = p.liveUrl && p.linkStatus !== "offline" ? p.liveUrl : null;
  const live = !p.liveUrl ? "" : p.linkStatus === "offline" ? text.offline : p.linkStatus === "archived" ? `${host(p.liveUrl)} · ${text.archived}` : host(p.liveUrl);
  const year = years(p.yearStart, p.yearEnd);
  // [label, value, link]
  const parts = [
    [text.type, p.type, null],
    [text.role, p.role, null],
    [text.company, p.company, null],
    [text.stack, p.stack.join(" · "), null],
    [text.live, live, visit],
    [text.repoRow, p.repoUrl && host(p.repoUrl), p.repoUrl],
    [text.year, year, null],
  ].filter((r): r is [string, string, string | null] => !!r[1]);

  return (
    <article>
      {drafts && (
        <form action={exitDraft} className="wrap flex flex-wrap items-center gap-3 pt-4">
          <span className="warn">DRAFT PREVIEW · {p.status.toUpperCase()} · ONLY YOU SEE THIS</span>
          <button type="submit" className="bt sm">EXIT PREVIEW</button>
        </form>
      )}
      <div className="wrap cs-top">
        <nav className="cs-nav" aria-label="Case study">
          <Link href="/work" className="bt sm" transitionTypes={BELT}>
            {text.allWork}
          </Link>
          <span className="grow" />
          {more && (
            <>
              <Link href={`/work/${prev.slug}`} className="bt sm cs-pn" rel="prev" transitionTypes={BELT}>
                {prevLabel}
              </Link>
              <Link href={`/work/${next.slug}`} className="bt sm cs-pn" rel="next" transitionTypes={BELT}>
                {nextLabel}
              </Link>
            </>
          )}
        </nav>
        <header className="cs-head">
          <div>
            <p className="cap">{fill(text.path, { slug: p.slug })}</p>
            <p className="lbl cs-fig">{fill(text.caption, { n, name: p.title.toUpperCase() })}</p>
            <h1 className="h1">{p.title}</h1>
            <p className="cs-line">{p.subtitle}</p>
            {p.summary && <p className="cs-sum">{p.summary}</p>}
          </div>
          <div className="cs-meta">
            <span className="stamp">{text.stamp}</span>
            <span className="lbl">{fill(text.count, { n: pad(n), total: pad(total), type: p.type.toUpperCase() })}</span>
          </div>
        </header>
        <div className="cs-grid">
          <CaseHero slug={p.slug} cover={mediaUrl(p.coverKey)} slides={slides} live={live} visit={visit} prev={more ? prev.slug : null} next={more ? next.slug : null} text={text} />
          <div className="cs-side">
            {parts.length > 0 && (
              <div className="pt cs-parts">
                <p className="lbl">{text.parts}</p>
                <dl className="cs-dl">
                  {parts.map(([k, v, href]) => (
                    <div key={k} className="contents">
                      <dt>{k}</dt>
                      <dd>
                        {href ? (
                          <a href={href} target="_blank" rel="noopener">
                            {v}
                          </a>
                        ) : (
                          v
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
            {(p.designNote || p.testNote) && (
              <div className="pt cs-parts cs-notes">
                {p.designNote && (
                  <div>
                    <p className="lbl">{text.design}</p>
                    <p>{p.designNote}</p>
                  </div>
                )}
                {p.testNote && (
                  <div>
                    <p className="lbl">{text.test}</p>
                    <p>{p.testNote}</p>
                  </div>
                )}
              </div>
            )}
            {p.proof.length > 0 && (
              <ul className="cs-proof">
                {p.proof.map((t) => (
                  <li key={t} className="warn">
                    {t}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
      <div className="wrap cs-doc">
        {sections.length > 0 && (
          <div className="cs-run">
            {sections.map((s, i) => (
              <section key={i} className="cs-row">
                <span className="co">
                  <b>{pad(i + 1)}</b>
                </span>
                <span className="cs-nm stn">{kindLabel(s.kind)}</span>
                <div className="cs-txt">
                  <h2 className="cs-h">{s.heading}</h2>
                  {paras(s.body).map((t, j) => (
                    <p key={j}>{t}</p>
                  ))}
                </div>
                {s.mediaKey && <Plate {...slide(s.mediaKey, s.mediaAlt ?? "")} text={text} />}
              </section>
            ))}
          </div>
        )}
        <nav className="cs-end" aria-label="More work">
          <Link href="/work" className="bt" transitionTypes={BELT}>
            {text.allWork}
          </Link>
          {visit && (
            <a className="bt" href={visit} target="_blank" rel="noopener">
              {text.visit}
            </a>
          )}
          {more && (
            <Link href={`/work/${next.slug}`} className="bt go" transitionTypes={BELT}>
              {nextLabel}
            </Link>
          )}
        </nav>
      </div>
    </article>
  );
}
