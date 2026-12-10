"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { openMap } from "@/components/site/map";
import { register } from "@/lib/prompt";
import { Belt, BELT } from "@/components/site/belt";

// the room ids and figure numbers match the plant map, so both plans read as one building
const ROOMS = [
  { id: "hall", name: "MACHINE HALL", tag: "FIG. 1 · HOME", href: "/" },
  { id: "wh", name: "WAREHOUSE", tag: "FIG. 6 · WORK", href: "/work" },
  { id: "booth", name: "OPERATOR'S BOOTH", tag: "FIG. 2 · ABOUT", href: "/about" },
  { id: "int", name: "INTAKE", tag: "FIG. 4 · CONTACT", href: "/contact" },
  { id: "dock", name: "LOADING DOCK", tag: "FIG. 5 · FOOTER", href: "#dock" },
] as const;

// 404: the visitor stands in the yard, outside the plant. A click on a room lights it and offers the way in.
export function Lost() {
  const [sel, setSel] = useState<(typeof ROOMS)[number] | null>(null);

  useEffect(() => register("whereami", { help: "where you are", run: () => "the yard. outside the plant. click a room on the plan." }), []);

  return (
    <Belt>
      <div className="lost wrap">
        <div className="grid content-start gap-5">
          <p className="cap">reysanchez.dev / ??? · ERROR 404</p>
          <h1 className="big">404</h1>
          <p className="here-tag stn">YOU ARE HERE · THE YARD</p>
          <p className="h2">YOU WALKED OUT OF THE PLANT.</p>
          <p className="text-lg text-dim">This address is not in any room. Click a room on the plan to go back in.</p>
          <div className="flex flex-wrap gap-3">
            <Link className={sel ? "bt" : "bt go"} href="/" transitionTypes={BELT}>
              ◀ HOME
            </Link>
            <Link className="bt" href="/work" transitionTypes={BELT}>
              ALL WORK ▶
            </Link>
            <button type="button" className="bt" aria-haspopup="dialog" onClick={openMap}>
              OPEN THE MAP
            </button>
          </div>
          <div aria-live="polite">
            {sel && (
              <p className="go-in flex flex-wrap items-center gap-3">
                <Link className="bt go" href={sel.href} transitionTypes={BELT}>
                  GO → {sel.name}
                </Link>
                <span className="cap">reysanchez.dev{sel.href}</span>
              </p>
            )}
          </div>
        </div>

        <figure className="grid gap-4">
          <p className="co">
            <b>00</b>PLAN OF THE PLANT · CLICK A ROOM
          </p>
          <div className="site-plan">
            <div className="plan">
              {ROOMS.map((r) => (
                <button key={r.id} type="button" className={`rm rm-${r.id}`} aria-pressed={sel?.id === r.id} onClick={() => setSel(r)}>
                  <i className={`lamp${sel?.id === r.id ? " on" : ""}`} aria-hidden="true" />
                  <span className="stn">{r.name}</span>
                  <span className="cap">{r.tag}</span>
                </button>
              ))}
              <div className="cor" aria-hidden="true">
                <span className="cap">CORRIDOR</span>
              </div>
            </div>
            <div className="yard" aria-hidden="true">
              <span className="stn">YARD</span>
              <i className="north" />
              <svg viewBox="0 0 60 140" className="steps">
                <path d="M2 10 C 40 20, 20 80, 44 132" />
              </svg>
              <i className="dot" />
            </div>
            <p className="you">
              <b>YOU ARE HERE</b>
              <br />
              OUTSIDE THE WALLS
            </p>
          </div>
          <div className="scale" aria-hidden="true">
            <i />
            <span className="cap">0 · 10 · 20 · 30 · 40 M</span>
          </div>
          <figcaption className="cap text-center">FIG. 404 — PLAN OF THE PLANT. YOU ARE OUTSIDE.</figcaption>
        </figure>
      </div>
    </Belt>
  );
}
