import { Mat } from "@/components/site/mat";
import { Prompt } from "@/components/site/prompt";
import { TopStrip } from "@/components/site/top-strip";
import { PlotBar } from "@/components/site/view-toggle";
import { getProfile, getProjects } from "@/lib/data";
import { mediaUrl } from "@/lib/site";

// The public shell: mat, top strip, page, prompt strip. Used by the site layout and the 404.
// The footer, map and press layer join in later phases.
export async function Shell({ children }: { children: React.ReactNode }) {
  const [profile, projects] = await Promise.all([getProfile(), getProjects()]);
  const resume = profile.resumeKey ? mediaUrl(profile.resumeKey) : null;
  return (
    <>
      <a href="#main" className="skip bt go">
        Skip to content
      </a>
      <Mat />
      <TopStrip name={profile.name} location={profile.location} tz={profile.timezone} resume={resume} />
      <main id="main" className="site">
        {children}
      </main>
      <Prompt projects={projects.map(({ slug, title }) => ({ slug, title }))} email={profile.email} resume={resume} />
      <PlotBar />
    </>
  );
}
