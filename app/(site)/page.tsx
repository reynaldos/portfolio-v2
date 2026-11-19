import Image from "next/image";
import Link from "next/link";
import { getFeatured, getProfile } from "@/lib/data";
import { mediaUrl } from "@/lib/site";

// Plain home: real HTML for the name, role and featured work. Hero D mounts over it in Phase 4.
export default async function Home() {
  const [profile, featured] = await Promise.all([getProfile(), getFeatured()]);
  return (
    <div data-home className="wrap grid gap-12 py-12">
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
          OUTPUT · FEATURED WORK
        </h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p, i) => (
            <li key={p.slug}>
              <Link href={`/work/${p.slug}`} className="pt card">
                <Image src={mediaUrl(p.coverKey)} alt={p.coverAlt} width={640} height={400} sizes="(max-width: 720px) 100vw, (max-width: 1100px) 50vw, 25vw" />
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
        <Link className="bt go w-fit" href="/work">
          ALL WORK →
        </Link>
      </section>
    </div>
  );
}
