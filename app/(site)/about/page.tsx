import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { Bench, type Counter, Gauges, type Note, Portrait, ReplyRow, type Skill } from "@/components/about/about";
import { Warnings } from "@/components/about/warnings";
import { city, githubLogin, scaleOf, splitLines, yearsRunning } from "@/lib/about";
import { getExperience, getMachineText, getProfile, getProjects } from "@/lib/data";
import { getBench } from "@/lib/github";
import { pad } from "@/lib/machine/math";
import { fill } from "@/lib/machine/text";
import { mediaUrl } from "@/lib/site";
import { CAPACITY, lit } from "@/lib/warehouse";
import { Belt, BELT } from "@/components/site/belt";

export const metadata = { title: "About" };

const thumb = (src: string) => getImageProps({ src, alt: "", width: 64, height: 40 }).props.src;
const paras = (t: string) => t.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

// The operator's manual: bio, exploded portrait, experience, specs, warnings, troubleshooting, skill gauges and the test bench.
export default async function About() {
  const [p, projects, all, xp] = await Promise.all([getProfile(), getProjects(), getMachineText(), getExperience()]);
  const t = all.about;
  const bench = await getBench(githubLogin(p.githubUrl));

  const skills: Skill[] = p.skills.map((name) => {
    const on = lit(projects, name);
    return { name, count: on.size, projects: projects.flatMap((q, i) => (on.has(q.slug) ? [{ slug: q.slug, n: pad(i + 1), title: q.title, cover: thumb(mediaUrl(q.coverKey)) }] : [])) };
  });
  const scale = scaleOf(skills.map((s) => s.count));
  const skillLine = (list: string) =>
    list.split(",").map((s) => s.trim()).filter(Boolean).map((s) => `${s} × ${lit(projects, s).size}`).join(" · ");
  const notes: Note[] = t.notes.map((n) => ({ no: n.no, name: n.name, lines: splitLines(n.lines), skills: skillLine(n.skills) }));

  const shipped = projects.filter((q) => q.type !== "experiment").length;
  // from the earliest of the first project year and the GitHub account year
  const years = yearsRunning([...projects.map((q) => q.yearStart), bench.since], bench.year);
  const counters: Counter[] = [{ label: t.shipped, value: shipped, len: 4 }];
  if (CAPACITY > shipped) counters.push({ label: t.slots, value: CAPACITY - shipped, len: 4 });
  if (years !== null) counters.push({ label: t.years, value: years, len: 2 });

  const specs: [string, React.ReactNode][] = [
    [t.specName, p.name],
    [t.specRole, p.role],
    [t.specLocation, p.location],
    [t.specEducation, p.education],
    [t.specAvailability, p.availability],
    [t.specInput, t.specInputValue],
    [t.specOutput, t.specOutputValue],
  ];

  return (
    <Belt>
      <div className="wrap ab">
        <header className="ab-hd">
          <p className="cap">{t.caption}</p>
          <p className="lbl">{t.label}</p>
          <h1 className="h1">{t.title}</h1>
          <p className="ab-role mono">
            {p.role} · {p.location}
          </p>
        </header>

        <div className="ab-top">
          <div className="ab-side">
            <h2 className="ab-sh">
              <i aria-hidden="true" />
              {t.quick}
            </h2>
            <div className="ab-bio">
              {paras(p.bio).map((x, i) => (
                <p key={i}>{x}</p>
              ))}
            </div>
            {p.resumeKey && (
              <a className="bt go" href={mediaUrl(p.resumeKey)} target="_blank" rel="noopener">
                {t.resume}
              </a>
            )}
          </div>
          {p.portraitKey && <Portrait src={mediaUrl(p.portraitKey)} name={p.name} notes={notes} text={t} />}
        </div>

        {xp.length > 0 && (
          <section className="ab-xp">
            <h2 className="ab-sh">
              <i aria-hidden="true" />
              {t.experience}
            </h2>
            <ol className="ab-xl">
              {xp.map((x, i) => {
                const points = paras(x.points.replace(/\n/g, "\n\n"));
                // the published projects of this job, in work-page order
                const built = projects.flatMap((q, n) => (x.projects.includes(q.slug) ? [{ slug: q.slug, name: `${pad(n + 1)} ${q.title}` }] : []));
                return (
                  <li key={i} className="ab-xr">
                    <span className="ab-xlogo" aria-hidden="true">
                      {x.logoKey ? <Image src={mediaUrl(x.logoKey)} alt="" width={88} height={88} /> : x.company[0]}
                    </span>
                    <p className="ab-xh">
                      <b>
                        {x.url ? (
                          <a href={x.url} target="_blank" rel="noopener">
                            {x.company}
                          </a>
                        ) : (
                          x.company
                        )}
                      </b>
                      <span className="ab-dim"> / {x.role}</span>
                    </p>
                    <p className="ab-xd mono">{x.dates}</p>
                    {points.length > 0 && (
                      <ul className="ab-xpts">
                        {points.map((s, j) => (
                          <li key={j}>{s}</li>
                        ))}
                      </ul>
                    )}
                    {built.length > 0 && (
                      <p className="ab-xbuilt">
                        <span className="lbl">{t.built}</span>
                        {built.map((q) => (
                          <Link key={q.slug} href={`/work/${q.slug}`} className="chip" transitionTypes={BELT}>
                            {q.name}
                          </Link>
                        ))}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        <div className="ab-man">
          <section className="pt ab-pg">
            <h2 className="ab-sh">
              <i aria-hidden="true" />
              {t.specs}
            </h2>
            <dl className="ab-spec">
              {specs
                .filter((s) => s[1])
                .map(([k, v], i) => (
                  <div key={i} className="contents">
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
            </dl>
            <p className="ab-pno mono" aria-hidden="true">
              — 2 —
            </p>
          </section>

          <section className="pt ab-pg">
            {p.taglines.length > 0 && (
              <>
                <h2 className="ab-sh">
                  <i aria-hidden="true" />
                  {t.warnings}
                </h2>
                {/* a new tagline count starts the labels again */}
                <Warnings key={p.taglines.length} lines={p.taglines} text={t} />
                <p className="cap">{t.warnHint}</p>
              </>
            )}
            <h2 className="ab-sh">
              <i aria-hidden="true" />
              {t.trouble}
            </h2>
            <table className="ab-ts">
              <thead>
                <tr>
                  <th scope="col">{t.symptom}</th>
                  <th scope="col">{t.cause}</th>
                  <th scope="col">{t.remedy}</th>
                </tr>
              </thead>
              <tbody>
                {t.rows.map((r, i) => (
                  <tr key={i}>
                    <td>{r.symptom}</td>
                    <td className="ab-dim">{r.cause}</td>
                    <td>
                      {!r.link ? (
                        r.remedy
                      ) : r.link.startsWith("/") ? (
                        <Link href={r.link} transitionTypes={BELT}>{r.remedy}</Link>
                      ) : (
                        <a href={r.link} target="_blank" rel="noopener">
                          {r.remedy}
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
                <ReplyRow tz={p.timezone} place={city(p.location)} text={t} />
                <tr className="ab-fix">
                  <td>{t.orderSymptom}</td>
                  <td className="ab-dim">{t.orderCause}</td>
                  <td>
                    <Link className="bt go sm" href="/contact" transitionTypes={BELT}>
                      {t.orderRemedy}
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
            <p className="ab-pno mono" aria-hidden="true">
              — 3 —
            </p>
          </section>
        </div>

        <section className="ab-ins">
          <h2 className="ab-sh">
            <i aria-hidden="true" />
            {t.instruments}
          </h2>
          {skills.length > 0 && (
            <>
              <p className="cap">{fill(t.gauges, { n: scale })}</p>
              <Gauges skills={skills} scale={scale} text={t} />
            </>
          )}
          <Bench days={bench.days} end={bench.end} counters={counters} text={t} />
        </section>
      </div>
    </Belt>
  );
}
