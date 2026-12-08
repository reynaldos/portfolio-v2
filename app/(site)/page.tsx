import { getImageProps } from "next/image";
import Link from "next/link";
import { Hero } from "@/components/hero/hero";
import { getFeatured, getMachineText, getProfile } from "@/lib/data";
import type { MachineProject } from "@/lib/machine/line";
import { pad } from "@/lib/machine/math";
import { mediaUrl } from "@/lib/site";
import { Belt, BELT } from "@/components/site/belt";

// the 640 px cover from the image optimizer (the first srcSet entry)
const cover640 = (src: string, alt: string) => getImageProps({ src, alt, width: 640, height: 400 }).props.srcSet?.split(" ")[0] ?? src;

// Home: hero D on desktop; the plain home on phones (the phone bay comes in Phase 12). Name, role, intro and links are server HTML.
export default async function Home() {
  const [profile, featured, text] = await Promise.all([getProfile(), getFeatured(), getMachineText()]);
  const projects: MachineProject[] = featured.map((p, i) => ({ n: pad(i + 1), slug: p.slug, name: p.title, line: p.subtitle, stack: p.stack, type: p.type, cover: cover640(mediaUrl(p.coverKey), p.coverAlt), alt: p.coverAlt }));
  return (
    <Belt>
      <div data-home>
        <div className="ph-hide">
          <Hero projects={projects} profile={{ name: profile.name, role: profile.role, location: profile.location, intro: profile.intro }} text={text} />
        </div>
        <div className="wrap grid gap-12 py-12 ph-only">
          <header className="grid max-w-3xl gap-3">
            <p className="cap">FIG. 1 — MACHINE FOR TURNING IDEAS INTO REALITY</p>
            <h1 className="h1">{profile.name}</h1>
            <p className="lbl">
              {profile.role} · {profile.location}
            </p>
            <p className="text-lg">{profile.intro}</p>
            <p className="mono flex items-center gap-2 text-xs">
              <span className="lamp on" aria-hidden="true" />
              {profile.availability}
            </p>
          </header>
          <section aria-labelledby="output" className="grid gap-4">
            <h2 id="output" className="lbl">
              {text.strip.title}
            </h2>
            <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((p, i) => (
                <li key={p.slug}>
                  <Link href={`/work/${p.slug}`} className="pt card" transitionTypes={BELT}>
                    {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- optimized props from getImageProps, no client image code */}
                    <img {...getImageProps({ src: mediaUrl(p.coverKey), alt: p.coverAlt, width: 640, height: 400, sizes: "100vw" }).props} />
                    <span className="grid gap-1 p-3">
                      <span className="co">
                        <b>{i + 1}</b>
                        {p.type.toUpperCase()}
                      </span>
                      <span className="h2">{p.title}</span>
                      <span className="text-sm text-dim">{p.subtitle}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
            <Link className="bt go w-fit" href="/work" transitionTypes={BELT}>
              ALL WORK →
            </Link>
          </section>
        </div>
      </div>
    </Belt>
  );
}
