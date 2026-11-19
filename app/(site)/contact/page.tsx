import { CopyEmail } from "@/components/site/copy-email";
import { getProfile } from "@/lib/data";

export const metadata = { title: "Contact" };

// Plain contact: the email and the links. The work order joins in Phase 9.
export default async function Contact() {
  const p = await getProfile();
  const links = [
    ["GITHUB", p.githubUrl],
    ["LINKEDIN", p.linkedinUrl],
    ["X", p.xUrl],
    ["INSTAGRAM", p.instagramUrl],
  ].filter((l): l is [string, string] => !!l[1]);
  return (
    <div className="wrap grid gap-8 py-12">
      <header className="grid gap-3">
        <p className="cap">FIG. 4 — WORK ORDER</p>
        <h1 className="h1">SEND A WORK ORDER</h1>
        <p className="max-w-[60ch] text-lg">Have an idea, a fix, or a question? Write to Rey.</p>
      </header>
      <div className="pt flat grid w-fit max-w-full gap-3 p-6">
        <p className="lbl">EMAIL</p>
        <div className="flex flex-wrap items-center gap-3">
          <a className="h2 break-all" href={`mailto:${p.email}`}>
            {p.email}
          </a>
          <CopyEmail email={p.email} />
        </div>
      </div>
      {links.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {links.map(([label, url]) => (
            <li key={label}>
              <a className="bt" href={url} target="_blank" rel="noopener me">
                {label} ↗
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
