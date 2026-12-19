"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type CSSProperties, startTransition, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Ago } from "@/components/site/ago";
import { Logo } from "@/components/site/logo";
import { IconLinks, type Link as Social } from "@/components/site/social";
import { BELT as BELT_ART, TRUCK_BACK, TRUCK_FRONT } from "@/components/site/truck-art";
import { useFit } from "@/components/site/use-fit";
import { useZoom, Zoom } from "@/components/site/zoom";
import type { Revision } from "@/lib/github";
import { pad } from "@/lib/machine/math";
import { fill, type MachineText } from "@/lib/machine/text";
import { names, register, run } from "@/lib/prompt";
import { askReplay, getIdea, onIdea } from "@/lib/state";
import { reduceMotion } from "@/lib/view";
import "./dock.css";
import { BELT as BELT_GO } from "@/components/site/belt";

export type Crate = { slug: string; name: string; line: string; type: string; stack: string[]; live: string | null; cover: string };
type Props = { text: MachineText["footer"]; projects: Crate[]; name: string; email: string; links: Social[]; revisions: Revision[] | null; year: number };
type Ticket = { id: number; i: number; r: number; x: number; op: boolean; torn: boolean };

const DOCK = 4; // crates on the dock
const REST = 8; // resting tickets at most
const ROT = [-3, 2.5, -1.5, 4, -4, 1.5, -2.5, 3];
const BELT = 0.2094; // the belt slope, 12°
const CAP = 25; // crates in one truck
// the place of crate n (0-based) in the cargo bay, truck coordinates: 3 high, filled from the front
const slot = (n: number) => [384 - 34 * (Math.floor(n / 3) + 1), 154 - 24 * ((n % 3) + 1)] as const;
const DBG_ON = process.env.NODE_ENV !== "production";
const parseDbg = (q: string): Record<string, string> => Object.fromEntries((new URLSearchParams(q).get("dbg") ?? "").split(",").filter(Boolean).map((kv) => [kv.split(":")[0], kv.split(":")[1] ?? "1"]));
const SAMPLE: Revision[] = [
  { sha: "a9c5762", date: "2026-12-04T15:00:00Z", msg: "refactor(admin): folder-tab cards" },
  { sha: "cd8fdad", date: "2026-12-03T12:00:00Z", msg: "feat(contact): work order" },
  { sha: "f4c3e78", date: "2026-11-30T09:00:00Z", msg: "feat(about): operator's manual" },
];

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const end = (a: Animation) => a.finished.then(() => {}, () => {});
const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
const noSub = () => () => {};

// resting tickets: a group centred on the page that spreads out as it grows (oldest left, newest on top)
function spread(ts: Ticket[]) {
  const rest = ts.filter((t) => !t.op && !t.torn);
  const n = rest.length;
  const u = n > 1 ? Math.max(0, Math.min(200, (document.documentElement.clientWidth - 336) / (n - 1))) : 0;
  return ts.map((t) => {
    const k = rest.indexOf(t);
    return k < 0 ? t : { ...t, x: Math.round((k - (n - 1) / 2) * u) };
  });
}

// decorative barcode
const Bars = ({ n }: { n: number }) => (
  <span className="ft-bc" aria-hidden="true">
    {Array.from({ length: 30 }, (_, i) => (
      <i key={i} style={{ width: 1 + (((i + n) * 7) % 4) }} />
    ))}
  </span>
);

// The footer: the loading dock (crates, truck, manifest tickets) and the title block of the drawing.
export function Dock({ text: t, projects, name, email, links, revisions, year }: Props) {
  const path = usePathname();
  const router = useRouter();
  const N = projects.length;
  const idea = useSyncExternalStore(onIdea, getIdea, () => null);
  const q = useSyncExternalStore(noSub, () => (DBG_ON ? location.search : ""), () => "");
  const dbg = useMemo(() => parseDbg(q), [q]);
  const revs = revisions ?? (dbg.revs ? SAMPLE : null);

  // crates: 4 on the dock; the queue is every published project in order, looping
  const [crates, setCrates] = useState(() => projects.slice(0, DOCK).map((_, i) => ({ key: i, i })));
  const next = useRef(Math.min(DOCK, N));
  const seq = useRef(Math.min(DOCK, N));
  const busy = useRef(false); // a crate is flying or the truck is moving
  const els = useRef(new Map<number, HTMLButtonElement>());
  const flip = useRef<{ old: Map<number, DOMRect>; fresh: number; calm: boolean; focus: boolean } | null>(null);
  const dock = useRef<HTMLDivElement>(null);
  const belt = useRef<HTMLDivElement>(null);
  const beltArt = useRef<SVGSVGElement>(null);
  const yours = useRef<HTMLAnchorElement>(null);

  // truck
  const truck = useFit<HTMLButtonElement>(540, 206);
  const [no, setNo] = useState(1);
  const [loaded, setLoaded] = useState(0);
  const [tr, setTr] = useState("");

  // tickets
  const [tks, setTks] = useState<Ticket[]>([]);
  const [zoom, arm] = useZoom();
  const tkEls = useRef(new Map<number, HTMLDivElement>());
  const dropped = useRef(new Set<number>());
  const tid = useRef(0);
  const live = useRef(tks); // the list as last drawn, for a drop at the end of a crate's flight
  useLayoutEffect(() => {
    live.current = tks;
  }, [tks]);
  const open = tks.find((x) => x.op && !x.torn);


  function drop(i: number, quiet = false) {
    const id = tid.current++;
    if (quiet) dropped.current.add(id);
    const rest = live.current.filter((x) => !x.op && !x.torn);
    if (rest.length >= REST) tear(rest[0].id, false);
    setTks((ts) => spread([...ts, { id, i, r: ROT[id % ROT.length], x: 0, op: false, torn: false }]));
  }

  // the crate lifts, lands on the tail lift and goes to its place in the bay; then its ticket falls and the next crate rolls in
  function load(key: number) {
    if (busy.current) return;
    const b = els.current.get(key);
    const c = crates.find((x) => x.key === key);
    if (!b || !c) return;
    const calm = reduceMotion();
    const focus = document.activeElement === b;
    const finish = () => {
      setLoaded((l) => l + 1);
      drop(c.i);
      const fresh = seq.current++;
      // the next project in the queue that is not on the dock already
      const on = new Set(crates.filter((x) => x.key !== key).map((x) => x.i));
      let i = c.i;
      for (let k = 0; k < N; k++) {
        const j = next.current++ % N;
        if (!on.has(j)) {
          i = j;
          break;
        }
      }
      flip.current = { old: new Map([...els.current].map(([k, el]) => [k, el.getBoundingClientRect()])), fresh, calm, focus };
      setCrates((cs) => [{ key: fresh, i }, ...cs.filter((x) => x.key !== key)]);
    };
    if (calm || !truck.current) return finish();
    busy.current = true;
    const r = b.getBoundingClientRect();
    const T = truck.current.getBoundingClientRect();
    const k = T.width / 540;
    const s = (34 * k) / r.width;
    // truck point → the crate's translate
    const to = (x: number, y: number) => `translate(${T.left + x * k - r.left}px,${T.top + y * k - r.top}px) scale(${s})`;
    const [sx, sy] = slot(Math.min(loaded, CAP - 1));
    const fly = b.cloneNode(true) as HTMLElement;
    fly.classList.add("ft-fly");
    fly.setAttribute("aria-hidden", "true");
    fly.removeAttribute("aria-label");
    fly.tabIndex = -1;
    Object.assign(fly.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    document.body.append(fly);
    b.style.visibility = "hidden";
    const a = fly.animate(
      [
        { transform: "translate(0,0) scale(1)" },
        { transform: "translate(0,-40px) scale(1)", offset: 0.2 },
        { transform: to(10, 130), offset: 0.55 },
        { transform: to(70, 130), offset: 0.72 },
        { transform: to(sx, sy) },
      ],
      { duration: 1000, easing: "ease-in-out", fill: "forwards" },
    );
    end(a).then(() => {
      fly.remove();
      finish();
    });
  }

  // after a load: the crates left of the gap slide one place right, the new one rides down the belt and tips off its end
  useLayoutEffect(() => {
    const f = flip.current;
    if (!f) return;
    flip.current = null;
    const n = els.current.get(f.fresh);
    if (f.focus) (n ?? yours.current)?.focus({ preventScroll: true });
    if (f.calm || !n || !dock.current || !belt.current) {
      busy.current = false;
      return;
    }
    for (const [k, el] of els.current) {
      const o = f.old.get(k);
      if (!o || k === f.fresh) continue;
      const r = el.getBoundingClientRect();
      if (o.left !== r.left || o.top !== r.top) el.animate([{ transform: `translate(${o.left - r.left}px,${o.top - r.top}px)` }, { transform: "none" }], { duration: 350, easing: "ease-out" });
    }
    const bl = belt.current;
    const D = dock.current.getBoundingClientRect();
    const F = n.getBoundingClientRect();
    const L = bl.offsetWidth;
    const at = (dd: number, rot: number) => `translate(${bl.offsetLeft + dd * Math.cos(BELT) - (F.left - D.left)}px,${bl.offsetTop + dd * Math.sin(BELT) - (F.bottom - D.top)}px) rotate(${rot}deg)`;
    n.style.transformOrigin = "0 100%";
    const run = beltArt.current?.classList;
    run?.add("ft-run");
    const a = n.animate(
      [
        { transform: at(0, 12), opacity: 0 },
        { transform: at(10, 12), opacity: 1, offset: 0.08 },
        { transform: at(L - F.width * 0.55, 12), opacity: 1, offset: 0.62 },
        { transform: at(L - F.width * 0.3, 30), opacity: 1, offset: 0.74, easing: "cubic-bezier(.5,0,1,1)" },
        { transform: "none", opacity: 1 },
      ],
      { duration: 1100, easing: "linear" },
    );
    end(a).then(() => {
      run?.remove("ft-run");
      n.style.transformOrigin = "";
      busy.current = false;
    });
  }, [crates]);

  function openTicket(id: number) {
    if (open) return;
    setTks((ts) => spread(ts.map((x) => (x.id === id ? { ...x, op: true } : x))));
  }

  // the ticket tears along its perforation; the halves turn apart and fall off the bottom
  function tear(id: number, back: boolean) {
    setTks((ts) => spread(ts.map((x) => (x.id === id ? { ...x, torn: true } : x))));
    if (back) dock.current?.querySelector<HTMLElement>(".ft-cr")?.focus({ preventScroll: true });
    const gone = () => setTks((ts) => ts.filter((x) => x.id !== id));
    const el = tkEls.current.get(id);
    if (!el || reduceMotion()) return gone();
    const ha = el.querySelector<HTMLElement>(".ft-ha")!;
    const hb = el.querySelector<HTMLElement>(".ft-hb")!;
    const o = { duration: 850, easing: "ease-in", fill: "forwards" } as const;
    const A = [
      ha.animate([{ transform: "none" }, { transform: "translate(-10px,-8px) rotate(-7deg)", offset: 0.3 }, { transform: "translate(-70px,110vh) rotate(-26deg)" }], o),
      hb.animate([{ transform: "none" }, { transform: "translate(12px,10px) rotate(9deg)", offset: 0.3 }, { transform: "translate(60px,110vh) rotate(30deg)" }], o),
    ];
    Promise.all(A.map(end)).then(gone);
  }

  // a new ticket falls from above the screen to the peek at the bottom edge
  const tkRef = (tk: Ticket) => (el: HTMLDivElement | null) => {
    if (!el) return;
    tkEls.current.set(tk.id, el);
    if (!dropped.current.has(tk.id)) {
      dropped.current.add(tk.id);
      if (!reduceMotion()) {
        const at = (y: string) => `translate(${tk.x}px,${y}) rotate(${tk.r}deg)`;
        el.animate([{ transform: at("calc(-100vh - 100%)") }, { transform: at("-56px"), offset: 0.72 }, { transform: at("-74px"), offset: 0.86 }, { transform: at("-56px") }], { duration: 820, easing: "ease-in" });
      }
    }
    return () => {
      tkEls.current.delete(tk.id);
    };
  };

  // OPEN PROJECT: the ticket leaves in the same commit as the page change, so its zoom pairs with the case cover
  const openProject = (e: React.MouseEvent, id: number, slug: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    arm(String(id));
    startTransition(() => {
      setTks((ts) => ts.filter((x) => x.id !== id));
      router.push(`/work/${slug}`);
    });
  };

  // the open ticket: focus on TEAR OFF; Esc tears it
  const onEsc = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Escape" && open) tear(open.id, true);
  });
  useEffect(() => {
    if (!open) return;
    tkEls.current.get(open.id)?.querySelector<HTMLElement>(".ft-tear")?.focus({ preventScroll: true });
    addEventListener("keydown", onEsc);
    return () => removeEventListener("keydown", onEsc);
  }, [open?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // tickets do not follow the visitor to another page: they slide down out of view
  const lastPath = useRef(path);
  useEffect(() => {
    if (lastPath.current === path) return;
    lastPath.current = path;
    const all = [...tkEls.current.values()];
    if (!all.length) return;
    // only these go; a ticket that drops during the slide stays
    const ids = new Set(tkEls.current.keys());
    const clear = () => setTks((ts) => ts.filter((x) => !ids.has(x.id)));
    if (reduceMotion()) return clear();
    setTks((ts) => ts.map((x) => (ids.has(x.id) ? { ...x, torn: true } : x)));
    Promise.all(all.map((el) => end(el.animate([{ transform: getComputedStyle(el).transform }, { transform: `translate(${el.style.getPropertyValue("--x") || "0px"},100vh)` }], { duration: 450, easing: "ease-in", fill: "forwards" })))).then(clear);
  }, [path]);

  // the truck: lift up, door down, drives off; the next one drives in, door up, lift down
  async function send() {
    if (busy.current) return;
    const el = truck.current;
    if (reduceMotion() || !el) {
      setNo((n) => n + 1);
      setLoaded(0);
      return;
    }
    busy.current = true;
    setTr("ft-rin");
    await wait(350);
    setTr("ft-rin ft-dc");
    await wait(350);
    setTr("ft-rin ft-dc ft-go");
    const r = el.getBoundingClientRect();
    await end(el.animate([{ transform: "none" }, { transform: `translateX(${document.documentElement.clientWidth - r.left + 40}px)` }], { duration: 1050, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" }));
    setNo((n) => n + 1);
    setLoaded(0);
    await end(el.animate([{ transform: `translateX(${-r.right - 40}px)` }, { transform: "none" }], { duration: 1250, easing: "cubic-bezier(.2,.6,.3,1)", fill: "forwards" }));
    el.getAnimations().forEach((a) => a.cancel());
    setTr("ft-rin ft-dc");
    await wait(250);
    setTr("ft-rin");
    await wait(350);
    setTr("");
    await wait(350);
    busy.current = false;
  }

  // START-UP REPLAY: the hero draws itself again, here or after the move home
  const replay = () => {
    if (path !== "/") {
      askReplay();
      router.push("/", { transitionTypes: BELT_GO });
    } else if (names().includes("replay")) run("replay");
    else scrollTo({ top: 0, behavior: reduceMotion() ? "instant" : "smooth" });
  };

  const cmd = useEffectEvent((c: "dock" | "truck") => {
    if (c === "dock") {
      document.getElementById("dock")?.scrollIntoView({ behavior: reduceMotion() ? "instant" : "smooth" });
      return "to the loading dock";
    }
    if (busy.current) return "the dock is busy. try again in a moment";
    send();
    return `truck ${pad(no)} drives off`;
  });
  useEffect(() => {
    const off = [register("dock", { help: "go to the loading dock", run: () => cmd("dock") }), register("truck", { help: "send the truck off", run: () => cmd("truck") })];
    return () => off.forEach((f) => f());
  }, []);

  // dev hooks: tickets:<n> resting tickets, open = the newest one open, revs = sample revisions
  useEffect(() => {
    if (!N) return;
    const n = Math.min(+dbg.tickets || 0, REST);
    if (!n) return;
    const add = Array.from({ length: n }, (_, k) => ({ id: tid.current++, i: k % N, r: ROT[k % ROT.length], x: 0, op: false, torn: false }));
    add.forEach((x) => dropped.current.add(x.id));
    if (dbg.open) add[n - 1].op = true;
    setTks(spread(add));
  }, [dbg, N]);

  const slug = path.startsWith("/work/") ? path.slice(6) : "";
  const sheet =
    path === "/" ? t.sheetHome
    : path === "/about" ? t.sheetAbout
    : path === "/contact" ? t.sheetContact
    : path === "/work" ? t.sheetWork
    : slug ? fill(t.sheetCase, { name: (projects.find((p) => p.slug === slug)?.name ?? slug).toUpperCase() })
    : t.sheetLost;
  const ideaText = idea && idea.length > 40 ? `${idea.slice(0, 39)}…` : idea;

  return (
    <footer id="dock" className="ft-foot" aria-labelledby="ft-cap">
      <div className="wrap ft">
        <div className="ft-top">
          <p className="lbl" id="ft-cap">
            {t.caption}
          </p>
          <p className="ft-count">
            <span className="any">{fill(t.shipped, { n: N })}</span>
            <Link className="lbl ft-more" href="/work" transitionTypes={BELT_GO}>
              {fill(t.more, { dock: Math.min(DOCK, N), n: N })}
            </Link>
          </p>
        </div>

        <div className="ft-row">
          <div className="ft-dock" ref={dock}>
            {/* the belt box: the crate's path; the drawing sits on it */}
            <div className="ft-belt" ref={belt} aria-hidden="true" />
            <svg ref={beltArt} className="ft-art ft-bart" viewBox="0 0 440 290" aria-hidden="true" dangerouslySetInnerHTML={{ __html: BELT_ART }} />
            <span className="co ft-co" aria-hidden="true">
              <b>70</b>
              {t.beltEnd}
            </span>
            <div className="ft-crates">
              {crates.map((c) => {
                const p = projects[c.i];
                return (
                  <button
                    key={c.key}
                    type="button"
                    className="pt ft-cr"
                    aria-label={fill(t.crateLabel, { n: pad(c.i + 1), name: p.name })}
                    onClick={() => load(c.key)}
                    ref={(el) => {
                      if (el) els.current.set(c.key, el);
                      return () => {
                        els.current.delete(c.key);
                      };
                    }}
                  >
                    <i className="ft-pk" style={{ top: 33 }} />
                    <i className="ft-pk" style={{ top: 66 }} />
                    <svg className="ft-ar" width="20" height="18" viewBox="0 0 20 18" aria-hidden="true">
                      <path d="M5 13V2 M1 6l4-4 4 4 M15 13V2 M11 6l4-4 4 4 M1 16.5H19" />
                    </svg>
                    <span className="ft-no mono">{pad(c.i + 1)}</span>
                    <span className="ft-lab cv" style={{ backgroundImage: `url(${p.cover})` }} aria-hidden="true" />
                    <span className="ft-nm stn">{p.name}</span>
                  </button>
                );
              })}
              <Link ref={yours} href="/contact" transitionTypes={BELT_GO} className={`ft-cr ft-yours${ideaText ? " ft-has" : ""}`} aria-label={ideaText ? fill(t.ideaLabel, { idea: ideaText }) : t.yoursLabel}>
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                  <path d="M9 1V17 M1 9H17" />
                </svg>
                <span className="ft-yt stn">{ideaText || t.yours}</span>
                <span className="ft-go mono">{t.start}</span>
              </Link>
            </div>
          </div>

          <div className="ft-trk">
            <span className="co ft-co2" aria-hidden="true">
              <b>71</b>
              {t.nextShip}
            </span>
            <button ref={truck} type="button" className={`fitbox ft-tr ${tr}`} aria-label={fill(t.truckLabel, { n: pad(no), loaded, cap: CAP })} onClick={() => send()}>
              <div className="ft-art" aria-hidden="true">
                <svg className="ft-lay" viewBox="0 0 540 206">
                  <g dangerouslySetInnerHTML={{ __html: TRUCK_BACK }} />
                  {/* the load, 3 high from the front */}
                  <g className="pk bd">
                    {Array.from({ length: Math.min(loaded, CAP) }, (_, n) => {
                      const [x, y] = slot(n);
                      return (
                        <g key={n} transform={`translate(${x} ${y})`}>
                          <rect className="fl th" width="34" height="24" />
                          <path className="l1" d="M0 8 H34 M0 16 H34" />
                        </g>
                      );
                    })}
                  </g>
                </svg>
                <svg className="ft-lay" viewBox="0 0 540 206">
                  <g dangerouslySetInnerHTML={{ __html: TRUCK_FRONT }} />
                  {/* the mark on the cab door */}
                  <g className="pk bd ft-mk">
                    <Logo x="417" y="112" width="30" height="30" />
                  </g>
                </svg>
              </div>
            </button>
            <p className="mono ft-tn" aria-live="polite">
              {fill(t.truck, { n: pad(no) })} · {fill(t.capacity, { n: pad(loaded), cap: CAP })}
            </p>
          </div>
        </div>
        <div className="ft-hz" aria-hidden="true" />

        <div className={`ft-sh${revs ? "" : " ft-solo"}`}>
          {revs && (
            <div className="ft-rev">
              <p className="lbl">
                {t.revisions} ·{" "}
                <span className="ft-ink">
                  <Ago iso={revs[0].date} wrap={t.pushed} />
                </span>
              </p>
              <table>
                <thead>
                  <tr>
                    <th>{t.rev}</th>
                    <th>{t.date}</th>
                    <th>{t.desc}</th>
                    <th>{t.by}</th>
                  </tr>
                </thead>
                <tbody>
                  {revs.map((r, k) => (
                    <tr key={r.sha}>
                      <td className={`ft-r${k ? "" : " ft-new"}`}>{r.sha}</td>
                      <td className="ft-dt">
                        {r.date.slice(0, 10)}
                        {k === 0 && (
                          <em>
                            <Ago iso={r.date} />
                          </em>
                        )}
                      </td>
                      <td>
                        <span className="ft-msg" title={r.msg}>
                          {r.msg}
                        </span>
                      </td>
                      <td>{t.byName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="ft-tb">
            <div>
              <i>{t.drawnBy}</i>
              <b className="any">{name}</b>
            </div>
            <div className="ft-ck">
              <i>{t.checkedBy}</i>
              <Link className="ft-sign" href="/contact" transitionTypes={BELT_GO} aria-label={t.signLabel} data-sign={t.sign}>
                ________
              </Link>
            </div>
            <div>
              <i>{t.dwgLabel}</i>
              <b>{t.dwg}</b>
            </div>
            <div className="ft-w">
              <i>{t.titleLabel}</i>
              <b className="any ft-tt">{t.title}</b>
            </div>
            <div>
              <i>{t.scaleLabel}</i>
              <b>{t.scale}</b>
            </div>
            <div>
              <i>{t.sheetLabel}</i>
              <b className="ft-sheet">{sheet}</b>
            </div>
            <div>
              <i>{t.dateLabel}</i>
              <b>{year}</b>
            </div>
            <div>
              <i>{t.finishLabel}</i>
              <b className="ft-fin">{t.finish}</b>
            </div>
            <div>
              <i>{t.startup}</i>
              <button className="bt sm ft-rp" type="button" aria-label={t.replayLabel} onClick={replay}>
                {t.replay}
              </button>
            </div>
            <div className="ft-pjc">
              <i>{t.projection}</i>
              <svg width="98" height="23" viewBox="0 0 120 28" role="img" aria-label="Third-angle projection symbol" className="ft-pj">
                <path d="M8 6 L44 1 L44 27 L8 22 Z" />
                <path d="M2 14 H50" className="ft-cl" />
                <circle cx="86" cy="14" r="12" />
                <circle cx="86" cy="14" r="6" />
                <path d="M70 14 H102 M86 0 V28" className="ft-cl" />
              </svg>
            </div>
            <div className="ft-w">
              <i>{t.links}</i>
              <span className="ft-links">
                <IconLinks links={[{ kind: "mail", url: `mailto:${email}` }, ...links]} className="ft-soc" />
              </span>
            </div>
          </div>
          <p className="lbl ft-end">{fill(t.end, { year, name })}</p>
        </div>
      </div>

      {tks.length > 0 &&
        createPortal(
          <>
            {open && <div className="ft-catch" aria-hidden="true" onClick={() => tear(open.id, true)} />}
            {tks.map((tk) => {
              const p = projects[tk.i];
              const n = pad(tk.i + 1);
              return (
                <div
                  key={tk.id}
                  ref={tkRef(tk)}
                  className={`ft-tk ${tk.op ? "ft-op" : "ft-pkd"}${tk.torn ? " ft-torn" : ""}`}
                  style={{ "--x": `${tk.x}px`, "--r": `${tk.r}deg` } as CSSProperties}
                  role={tk.op ? "dialog" : undefined}
                  aria-modal={tk.op ? false : undefined}
                  aria-label={tk.op ? `${fill(t.manifest, { n })} ${p.name}` : undefined}
                >
                  <Zoom slug={p.slug} on={zoom} k={String(tk.id)}>
                    <div className="pt ft-ha">
                      <button className="ft-hd" type="button" aria-expanded={tk.op} tabIndex={tk.op ? -1 : 0} aria-label={tk.op ? undefined : `${fill(t.manifest, { n })} ${p.name}. Open it.`} onClick={() => !tk.op && openTicket(tk.id)}>
                        <span className="lbl">{fill(t.manifest, { n })} </span>
                        <span className="ft-hn">{p.name}</span>
                      </button>
                      <div className="ft-bd" inert={!tk.op}>
                        <dl>
                          {p.live && (
                            <>
                              <dt>{t.shipTo}</dt>
                              <dd>{host(p.live)}</dd>
                            </>
                          )}
                          <dt>{t.contents}</dt>
                          <dd className="any ft-mt">{p.name}</dd>
                          <dt>{t.note}</dt>
                          <dd>{p.line}</dd>
                          <dt>{t.type}</dt>
                          <dd>{p.type.toUpperCase()}</dd>
                          <dt>{t.parts}</dt>
                          <dd className="ft-tech">
                            {p.stack.map((s) => (
                              <span key={s} className="chip">
                                {s}
                              </span>
                            ))}
                          </dd>
                        </dl>
                        <div className="ft-acts">
                          <Link className="bt sm go" href={`/work/${p.slug}`} onClick={(e) => openProject(e, tk.id, p.slug)}>
                            {t.open}
                          </Link>
                          {p.live && (
                            <a className="bt sm" href={p.live} target="_blank" rel="noopener">
                              {t.visit}
                            </a>
                          )}
                          <button className="bt sm ft-tear" type="button" onClick={() => tear(tk.id, true)}>
                            {t.tear}
                          </button>
                        </div>
                      </div>
                    </div>
                  </Zoom>
                  <div className="pt ft-hb">
                    <i className="ft-hole" aria-hidden="true" />
                    <Bars n={n.charCodeAt(1)} />
                    <span className="mono ft-bn" aria-hidden="true">
                      WO-RS-{n}
                    </span>
                  </div>
                </div>
              );
            })}
          </>,
          document.body,
        )}
    </footer>
  );
}
