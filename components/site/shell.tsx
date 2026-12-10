import { getImageProps } from "next/image";
import { Dock } from "@/components/site/dock";
import { PlantMap } from "@/components/site/map";
import { Mat } from "@/components/site/mat";
import { Prompt } from "@/components/site/prompt";
import { TopStrip } from "@/components/site/top-strip";
import { profileLinks } from "@/components/site/social";
import { PlotBar } from "@/components/site/view-toggle";
import { getMachineText, getProfile, getProjects, getYear } from "@/lib/data";
import { getRevisions } from "@/lib/github";
import { mediaUrl } from "@/lib/site";

const thumb = (src: string) => getImageProps({ src, alt: "", width: 128, height: 80 }).props.src;

// The public shell: mat, top strip, page, footer (loading dock), prompt strip, map. Used by the site layout and the 404.
export async function Shell({ children }: { children: React.ReactNode }) {
  const [profile, projects, text, revisions, year] = await Promise.all([getProfile(), getProjects(), getMachineText(), getRevisions(), getYear()]);
  const resume = profile.resumeKey ? mediaUrl(profile.resumeKey) : null;
  return (
    <>
      <a href="#main" className="skip bt go">
        Skip to content
      </a>
      <Mat />
      <TopStrip name={profile.name} location={profile.location} tz={profile.timezone} resume={resume} menu={text.menu} />
      <main id="main" className="site">
        {children}
      </main>
      <Dock
        key={projects.map((p) => p.slug).join()}
        text={text.footer}
        projects={projects.map((p) => ({ slug: p.slug, name: p.title, line: p.subtitle, type: p.type, stack: p.stack, live: p.linkStatus === "live" ? p.liveUrl : null, cover: thumb(mediaUrl(p.coverKey)) }))}
        name={profile.name}
        email={profile.email}
        links={profileLinks(profile)}
        revisions={revisions}
        year={year}
      />
      <Prompt projects={projects.map(({ slug, title }) => ({ slug, title }))} email={profile.email} resume={resume} />
      <PlantMap text={text.map} count={projects.length} name={profile.name} resume={resume} />
      <PlotBar />
      <i className="belt-strip" aria-hidden="true" />
    </>
  );
}
