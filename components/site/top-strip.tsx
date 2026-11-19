"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock } from "@/components/site/clock";
import { useView, ViewToggle } from "@/components/site/view-toggle";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { nextView, setView, VIEWS } from "@/lib/view";

export const NAV = [
  { href: "/work", label: "WORK" },
  { href: "/about", label: "ABOUT" },
  { href: "/contact", label: "CONTACT" },
] as const;

const current = (path: string, href: string) => (path === href || (href !== "/" && path.startsWith(`${href}/`)) ? "page" : undefined);

type Props = { name: string; location: string; tz: string; resume: string | null };

export function TopStrip({ name, location, tz, resume }: Props) {
  const path = usePathname();
  const view = useView();
  return (
    <header id="top">
      <Link className="brand" href="/" aria-current={current(path, "/")}>
        {name.toUpperCase()}
      </Link>
      <span className="st">
        <Clock tz={tz} /> {location.toUpperCase()}
      </span>
      <span className="grow" />
      <nav aria-label="Main" className="ph-hide">
        {NAV.map((n) => (
          <Link key={n.href} className="nav" href={n.href} aria-current={current(path, n.href)}>
            {n.label}
          </Link>
        ))}
        {resume && (
          <a className="nav" href={resume} target="_blank" rel="noopener">
            RESUME
          </a>
        )}
      </nav>
      <ViewToggle className="ph-hide" />
      <Dialog>
        <DialogTrigger className="bt sm ph-only">MENU</DialogTrigger>
        <DialogContent title="Menu">
          <nav aria-label="Menu" className="grid gap-2">
            {[{ href: "/", label: "HOME" }, ...NAV].map((n) => (
              <DialogClose key={n.href} asChild>
                <Link className="bt" href={n.href} aria-current={current(path, n.href)}>
                  {n.label}
                </Link>
              </DialogClose>
            ))}
            {resume && (
              <a className="bt" href={resume} target="_blank" rel="noopener">
                RESUME
              </a>
            )}
            <button type="button" className="bt" onClick={() => setView(nextView(view))}>
              CHANGE VIEW · {VIEWS[view]}
            </button>
          </nav>
        </DialogContent>
      </Dialog>
    </header>
  );
}
