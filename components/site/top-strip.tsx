"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock, Shift } from "@/components/site/clock";
import { Logo } from "@/components/site/logo";
import { openMap } from "@/components/site/map";
import { useView, ViewToggle } from "@/components/site/view-toggle";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ORDER, setView, VIEWS } from "@/lib/view";
import { BELT } from "@/components/site/belt";
import type { MachineText } from "@/lib/machine/text";

export const NAV = [
  { href: "/work", label: "WORK" },
  { href: "/about", label: "ABOUT" },
  { href: "/contact", label: "CONTACT" },
] as const;

const current = (path: string, href: string) => (path === href || (href !== "/" && path.startsWith(`${href}/`)) ? "page" : undefined);
// the figure each page is drawn as, for the index sheet
const FIG: Record<string, string> = { "/": "FIG. 1", "/work": "FIG. 6", "/about": "FIG. 2", "/contact": "FIG. 4" };

type Props = { name: string; location: string; tz: string; resume: string | null; menu: MachineText["menu"] };

export function TopStrip({ name, location, tz, resume, menu }: Props) {
  const path = usePathname();
  const view = useView();
  return (
    <header id="top">
      <Link className="brand" href="/" aria-current={current(path, "/")} transitionTypes={BELT}>
        <Logo />
        {name.toUpperCase()}
      </Link>
      {/* phones show only the lamp; a tap opens the card. Wider screens show it all, so no card */}
      <Popover>
        <PopoverTrigger className="st" aria-label="Status and local time" onClick={(e) => matchMedia("(min-width:861px)").matches && e.preventDefault()}>
          <Shift />
          <span className="long">
            · <Clock tz={tz} /> {location.toUpperCase()}
          </span>
        </PopoverTrigger>
        <PopoverContent className="tp-on mono">
          <p className="lbl">
            <Shift dot={false} />
          </p>
          <p>
            <Clock tz={tz} /> {location.toUpperCase()}
          </p>
        </PopoverContent>
      </Popover>
      <span className="grow" />
      <nav aria-label="Main" className="ph-hide">
        {NAV.map((n) => (
          <Link key={n.href} className="nav" href={n.href} aria-current={current(path, n.href)} transitionTypes={BELT}>
            {n.label}
          </Link>
        ))}
        {resume && (
          <a className="nav" href={resume} target="_blank" rel="noopener">
            RESUME
          </a>
        )}
      </nav>
      <button type="button" className="bt sm ph-hide" aria-haspopup="dialog" onClick={openMap}>
        MAP
      </button>
      <ViewToggle className="ph-hide" />
      {/* the phone menu: an index sheet taped over the page */}
      <Dialog>
        <DialogTrigger className="ph-only tp-menu" aria-label={menu.label}>
          <svg viewBox="0 0 22 16" aria-hidden="true">
            <path d="M0 1h22M0 8h22M0 15h22" />
          </svg>
        </DialogTrigger>
        <DialogContent
          className="ix"
          overlayClassName="ix-bd"
          title={menu.title}
          decor={
            <>
              <i className="tape t1" aria-hidden="true" />
              <i className="tape t2" aria-hidden="true" />
              <i className="tape t3" aria-hidden="true" />
              <i className="tape t4" aria-hidden="true" />
            </>
          }
          onCloseAutoFocus={(e) => document.querySelector(".pl") && e.preventDefault()}
        >
          <nav aria-label={menu.label} className="ix-rows">
            {[{ href: "/", label: menu.home }, ...NAV].map((n) => (
              <DialogClose key={n.href} asChild>
                <Link className="ix-r" href={n.href} aria-current={current(path, n.href)} transitionTypes={BELT}>
                  <span className="f">{FIG[n.href]}</span>
                  <span className="nm">{n.label}</span>
                  <i className="d" aria-hidden="true" />
                  <span className="r">{current(path, n.href) ? menu.here : "→"}</span>
                </Link>
              </DialogClose>
            ))}
            {resume && (
              <a className="ix-r" href={resume} target="_blank" rel="noopener">
                <span className="f">PDF</span>
                <span className="nm">{menu.resume}</span>
                <i className="d" aria-hidden="true" />
                <span className="r">↗</span>
              </a>
            )}
          </nav>
          <p className="lbl ix-vl">{menu.view}</p>
          <div className="ix-vw" role="group" aria-label={menu.view}>
            {ORDER.map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>
                <i className={`ix-sw ${v}`} aria-hidden="true" />
                {VIEWS[v]}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
}
