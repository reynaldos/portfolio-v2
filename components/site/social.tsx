// The profile links as 44 px icon buttons (contact, footer)
type Social = keyof typeof SOCIAL;
export type Link = { kind: Social; url: string };

// 24 px artwork, ink colour
const SOCIAL = {
  mail: ["Email", <path key="m" fill="none" stroke="currentColor" strokeWidth="2" d="M2 5h20v14H2z M2 5l10 8 10-8" />],
  github: ["GitHub", <path key="g" d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3" />],
  linkedin: ["LinkedIn", <path key="l" d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />],
  x: ["X", <path key="x" d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.41l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.15h7.59l5.24 6.93zm-1.29 19.5h2.04L6.49 3.24H4.3z" />],
  instagram: ["Instagram", <path key="i" fillRule="evenodd" d="M7 1h10a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H7a6 6 0 0 1-6-6V7a6 6 0 0 1 6-6zm0 2.2A3.8 3.8 0 0 0 3.2 7v10A3.8 3.8 0 0 0 7 20.8h10a3.8 3.8 0 0 0 3.8-3.8V7A3.8 3.8 0 0 0 17 3.2zM12 6.6a5.4 5.4 0 1 1 0 10.8 5.4 5.4 0 0 1 0-10.8zm0 2.2a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4zM17.8 4.9a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6z" />],
} as const;

// the links the profile has, in a fixed order
export const profileLinks = (p: { githubUrl: string | null; linkedinUrl: string | null; xUrl: string | null; instagramUrl: string | null }): Link[] =>
  ([["github", p.githubUrl], ["linkedin", p.linkedinUrl], ["x", p.xUrl], ["instagram", p.instagramUrl]] as const).flatMap(([kind, url]) => (url ? [{ kind, url }] : []));

export function IconLinks({ links, className }: { links: Link[]; className?: string }) {
  if (!links.length) return null;
  return (
    <span className={className}>
      {links.map((l) => (
        <a
          key={l.url}
          className="bt ico"
          href={l.url}
          // mailto opens the mail app, not a tab
          {...(l.kind === "mail" ? {} : { target: "_blank", rel: "noopener me" })}
          aria-label={l.kind === "mail" ? `Email ${l.url.slice(7)}` : `${SOCIAL[l.kind][0]} (opens a new tab)`}
          title={l.kind === "mail" ? l.url.slice(7) : SOCIAL[l.kind][0]}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {SOCIAL[l.kind][1]}
          </svg>
        </a>
      ))}
    </span>
  );
}
