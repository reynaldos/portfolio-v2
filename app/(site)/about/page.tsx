import Image from "next/image";
import { getProfile } from "@/lib/data";
import { mediaUrl } from "@/lib/site";

export const metadata = { title: "About" };

// Plain about: portrait, bio, specs, résumé. The exploded view and gauges join in Phase 8.
export default async function About() {
  const p = await getProfile();
  const specs = [
    ["NAME", p.name],
    ["ROLE", p.role],
    ["LOCATION", p.location],
    ["EDUCATION", p.education],
    ["AVAILABILITY", p.availability],
    ["INPUT", "IDEAS"],
    ["OUTPUT", "SHIPPED PRODUCTS"],
  ].filter((s) => s[1]);
  return (
    <div className="wrap grid gap-10 py-12">
      <header className="grid gap-3">
        <p className="cap">FIG. 2 — THE OPERATOR, EXPLODED VIEW</p>
        <h1 className="h1">OPERATOR&apos;S MANUAL · MODEL RS</h1>
      </header>
      <div className="grid gap-10 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        {p.portraitKey && (
          <div className="pt flat h-fit">
            <Image src={mediaUrl(p.portraitKey)} alt={p.portraitAlt ?? p.name} width={640} height={800} sizes="(max-width: 768px) 100vw, 20rem" className="block h-auto w-full" />
          </div>
        )}
        <div className="grid content-start gap-8">
          <p className="max-w-[68ch] text-lg">{p.bio}</p>
          <dl className="facts">
            {specs.map(([k, v]) => (
              <div key={k}>
                <dt className="lbl">{k}</dt>
                <dd className="mono text-sm">{v}</dd>
              </div>
            ))}
          </dl>
          {p.skills.length > 0 && (
            <ul aria-label="Skills" className="flex flex-wrap gap-2">
              {p.skills.map((s) => (
                <li key={s} className="chip">
                  {s}
                </li>
              ))}
            </ul>
          )}
          {p.resumeKey && (
            <a className="bt go w-fit" href={mediaUrl(p.resumeKey)} target="_blank" rel="noopener">
              RÉSUMÉ (PDF) ↗
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
