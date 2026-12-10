import { getImageProps } from "next/image";
import { Hero } from "@/components/hero/hero";
import { getFeatured, getMachineText, getProfile } from "@/lib/data";
import type { MachineProject } from "@/lib/machine/line";
import { pad } from "@/lib/machine/math";
import { mediaUrl } from "@/lib/site";
import { Belt } from "@/components/site/belt";

// the 640 px cover from the image optimizer (the first srcSet entry)
const cover640 = (src: string, alt: string) => getImageProps({ src, alt, width: 640, height: 400 }).props.srcSet?.split(" ")[0] ?? src;

// Home: hero D on desktop, the work bay on phones. One Hero serves both; name, role, intro and links are server HTML.
export default async function Home() {
  const [profile, featured, text] = await Promise.all([getProfile(), getFeatured(), getMachineText()]);
  const projects: MachineProject[] = featured.map((p, i) => ({ n: pad(i + 1), slug: p.slug, name: p.title, line: p.subtitle, stack: p.stack, type: p.type, cover: cover640(mediaUrl(p.coverKey), p.coverAlt), alt: p.coverAlt }));
  return (
    <Belt>
      <div data-home>
        <Hero projects={projects} profile={{ name: profile.name, role: profile.role, location: profile.location, intro: profile.intro }} text={text} />
      </div>
    </Belt>
  );
}
