"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, ViewTransition } from "react";
import { Input } from "@/components/ui/input";
import { ensureGl, hasGl } from "@/lib/gl/kit";
import { createClock, DRAW_S, IDEA_MAX, SEG } from "@/lib/machine/clock";
import { mountLine, type Dbg, type MachineProject } from "@/lib/machine/line";
import { clamp, pad } from "@/lib/machine/math";
import { fill, type MachineText } from "@/lib/machine/text";
import { register, run } from "@/lib/prompt";
import { setIdea, takeReplay } from "@/lib/state";
import { isView, onView, reduceMotion as reduce } from "@/lib/view";
import { createChrome } from "./chrome";
import "./hero.css";
import { useZoom, Zoom } from "@/components/site/zoom";

type Profile = { name: string; role: string; location: string; intro: string };
type Props = { projects: MachineProject[]; profile: Profile; text: MachineText };
type Engine = { scrollT(): number; openCard(i: number): void; closePat(kind: "back" | "send", done: () => void): void; view3d(on: boolean): void; warm3d(): void };

// ?dbg= hooks hold a state for tests: dev builds, or a build made with NEXT_PUBLIC_HERO_DBG=1
const DBG_ON = process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_HERO_DBG === "1";
const KEY = "rs-hero";
const WIDE = "(min-width: 721px)";
const RATE = 0.65;
// reduced motion opens settled with a sheet at the plotter
const STILL_T = 1.56;
// with no published project the line runs blank sheets
const BLANK: MachineProject[] = [1, 2, 3, 4].map((i) => ({ n: pad(i), slug: "", name: "", line: "", stack: [], type: "", cover: "", alt: "" }));

const onWide = (f: () => void) => {
  const m = matchMedia(WIDE);
  m.addEventListener("change", f);
  return () => m.removeEventListener("change", f);
};
const loadPatent = () => import("@/lib/machine/patent");
const noSub = () => () => {};

function readDbg(): Dbg {
  const out: Dbg = {};
  new URLSearchParams(location.search).get("dbg")?.split(",").forEach((kv) => {
    if (!kv) return;
    const i = kv.indexOf(":");
    if (i < 0) out[kv] = "1";
    else out[kv.slice(0, i)] = kv.slice(i + 1);
  });
  return out;
}
const saved = (): number | null => {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    return typeof v?.T === "number" ? v.T : null;
  } catch {
    return null;
  }
};

export function Hero({ projects, profile, text }: Props) {
  const router = useRouter();
  const P = projects.length ? projects : BLANK;
  const N = P.length;
  const [clock] = useState(() => createClock({ n: N, rate: RATE }));
  const snap = useSyncExternalStore(clock.subscribe, clock.snapshot, clock.snapshot);
  const wide = useSyncExternalStore(onWide, () => matchMedia(WIDE).matches, () => false);
  const glOk = useSyncExternalStore(noSub, hasGl, () => false);
  const [glBad, setGlBad] = useState(false);
  const [zoom, arm] = useZoom();
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const ideaIn = useRef<HTMLInputElement>(null);
  const patCv = useRef<HTMLCanvasElement>(null);
  const patEl = useRef<HTMLDivElement>(null);
  // after the dialog closes: back to the idea field (not after SEND, the page changes)
  const refocus = useRef(true);
  const backBt = useRef<HTMLButtonElement>(null);
  const banBt = useRef<HTMLButtonElement>(null);
  const eng = useRef<Engine>(null);
  const booted = useRef(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  // the engine: one clock, one line, one rAF loop; all of it stops in the cleanup (also when Activity hides the page).
  // A layout effect with one frame drawn at once, so the first paint shows the restored state
  useLayoutEffect(() => {
    const html = document.documentElement;
    if (!wide) {
      // the hydration pass reads "not wide" first; keep the hold until the real mount
      if (!matchMedia(WIDE).matches) delete html.dataset.hxHold;
      return;
    }
    const rootEl = root.current!;
    const trk = track.current!;
    const dbg = DBG_ON ? readDbg() : {};
    if (dbg.theme && isView(dbg.theme)) document.documentElement.dataset.view = dbg.theme;
    let topBar = 48;
    const trackTop = () => trk.getBoundingClientRect().top + scrollY - topBar;
    const scrollT = () => clamp((scrollY - trackTop()) / SEG, 0, N);
    const last = saved();
    const rd = reduce();
    const fresh = last == null && clock.st.T === 0 && dbg.T == null;
    const chrome = createChrome(rootEl, clock, { P, text, reduce, dbg });
    const line = mountLine(stage.current!, { P, text, ui: chrome.ui, settle: true, fresh, dbg });
    // where it was: the live clock (a return through Activity), the session (a reload), or the start
    const T0 = dbg.T != null ? +dbg.T || 0 : clock.st.T || last || (rd ? STILL_T : 0);
    clock.seek(T0, scrollT());
    if (!booted.current) {
      booted.current = true;
      if (rd || dbg.T != null || dbg.auto === "0") clock.setAuto(false);
      if (fresh && !rd && dbg.draw == null) clock.hold(DRAW_S);
    }
    if (dbg.halt === "jam" || dbg.halt === "estop") clock.halt(dbg.halt);
    if (dbg.idea) clock.feed(dbg.idea, scrollT(), true);
    if (dbg.card != null) chrome.ui.openCard(+dbg.card);
    // the 3D view: three.js and the scene load on first use (or when the button is pointed at)
    clock.emit({ v3: false });
    let g3: Promise<boolean> | null = null;
    const load3d = () =>
      (g3 ??= Promise.all([ensureGl(), import("@/lib/machine/line3d")]).then(
        ([kit, m]) => {
          if (!kit) setGlBad(true);
          else if (alive) line.attach3d(m.createLine3d(kit, { P, text }));
          return !!kit && alive;
        },
        () => ((g3 = null), false),
      ));
    const view3d = (on: boolean) => {
      if (!on) {
        line.set3d(false);
        clock.emit({ v3: false });
      } else
        load3d().then((ok) => {
          if (!ok) return;
          line.set3d(true);
          clock.emit({ v3: true });
        });
    };
    if (dbg.zoom != null) view3d(true);

    const size = () => {
      topBar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--top")) || 48;
      const g = chrome.size();
      line.resize(g.W, g.H);
    };
    size();
    clock.tick(0, scrollT());
    line.frame(clock.st, 0);
    chrome.frame(0);
    delete html.dataset.hxHold;
    let alive = true;
    const ro = new ResizeObserver(size);
    ro.observe(rootEl);
    document.fonts?.ready.then(() => alive && size());
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(rootEl);
    const paint = () =>
      loadPatent().then((m) => {
        if (patCv.current) m.paintFig(patCv.current, text);
      });
    const offView = onView(() => {
      line.theme();
      if (clock.st.idea != null) paint();
    });

    // the page scroll is the crank; a scroll up shows REVERSE for a moment
    const rev = rootEl.querySelector(".hx-rev")!;
    let lastY = scrollY;
    let lastScroll = -1e9;
    let revT = 0;
    const onScroll = () => {
      const y = scrollY;
      const s = scrollT();
      if (y < lastY - 1 && !clock.st.halt && clock.st.idea == null && s < N && s > 0) {
        rev.classList.add("on");
        clearTimeout(revT);
        revT = window.setTimeout(() => rev.classList.remove("on"), 500);
      }
      lastY = y;
      lastScroll = performance.now();
    };
    addEventListener("scroll", onScroll, { passive: true });
    // Space runs or pauses the machine, unless a field, button or link has the key, or a dialog is open
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== " " || e.repeat || e.metaKey || e.ctrlKey || e.altKey || clock.snapshot().modal) return;
      if ((e.target as HTMLElement).closest?.("input,textarea,select,button,a,[contenteditable]")) return;
      e.preventDefault();
      clock.setAuto(!clock.auto());
    };
    addEventListener("keydown", onKey);
    const save = () => {
      try {
        sessionStorage.setItem(KEY, JSON.stringify({ T: clock.st.T }));
      } catch {}
    };
    addEventListener("pagehide", save);

    let raf = 0;
    let prev = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = clamp((now - prev) / 1000, 0, 0.05);
      prev = now;
      if (document.hidden) return;
      clock.tick(dt, scrollT(), now - lastScroll < 1500 || chrome.held());
      chrome.frame(dt);
      if (visible) line.frame(clock.st, dt);
    };
    raf = requestAnimationFrame(loop);
    eng.current = { scrollT, openCard: chrome.ui.openCard, closePat: chrome.closePat, view3d, warm3d: () => void load3d() };

    // hero commands for the prompt strip
    const off = [
      register("feed", {
        help: "feed <idea>: run your idea through the machine",
        run: (a) => {
          const idea = clock.feed(a, scrollT(), reduce());
          if (!idea) return "feed: type an idea after the word feed";
          loadPatent();
          return `feeding: ${idea}`;
        },
      }),
      register("run", {
        help: "run or pause the machine",
        run: () => {
          clock.setAuto(!clock.auto());
          return clock.auto() ? "running" : "paused. scroll still drives it";
        },
      }),
      register("cover", { help: "open or close the gear covers", run: () => (line.covers() ? "covers open. the gears mesh" : "covers closed") }),
      register("replay", {
        help: "draw the machine and run the tour again",
        run: () => {
          clock.fix(scrollT());
          scrollTo({ top: trackTop(), behavior: "instant" });
          clock.seek(0, 0);
          chrome.closeCard();
          clock.emit({ v3: false });
          line.replay();
          if (!reduce()) {
            clock.hold(DRAW_S);
            clock.setAuto(true);
          }
          return "replay: from the top";
        },
      }),
      register("estop", { help: "press the emergency stop", run: () => (clock.halt("estop"), "emergency stop. press RESET") }),
      register("jam", { help: "jam the machine at the test gate", run: () => (clock.halt("jam"), "jam at 40. type fix or press CLEAR JAM") }),
      register("fix", { help: "clear a jam or a stop", run: () => (clock.fix(scrollT()) ? "cleared. it still ships" : "nothing to fix") }),
    ];
    // the footer REPLAY from another page
    if (takeReplay()) run("replay");

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      clearTimeout(revT);
      ro.disconnect();
      io.disconnect();
      offView();
      off.forEach((f) => f());
      removeEventListener("scroll", onScroll);
      removeEventListener("keydown", onKey);
      removeEventListener("pagehide", save);
      save();
      if (clock.st.idea != null) clock.back();
      chrome.destroy();
      line.destroy();
      eng.current = null;
      // SEND IT TO REY: the new page fades in
      if (html.dataset.hxFade === "out") {
        html.dataset.hxFade = "in";
        setTimeout(() => delete html.dataset.hxFade, 600);
      }
    };
  }, [wide, clock, P, N, text]);

  // the patent figure, once the sheet is out
  useEffect(() => {
    if (snap.filed) loadPatent().then((m) => patCv.current && m.paintFig(patCv.current, text));
  }, [snap.filed, text]);
  useEffect(() => {
    if (snap.halt) banBt.current?.focus({ preventScroll: true });
  }, [snap.halt]);
  // the sheet is a modal dialog: the rest of the page is inert, focus starts on BACK and comes back to the idea field
  useLayoutEffect(() => {
    if (!snap.modal || !patEl.current) return;
    refocus.current = true;
    const off: HTMLElement[] = [];
    for (let n: Element = patEl.current; n.parentElement && n !== document.body; n = n.parentElement)
      for (const sib of n.parentElement.children) {
        const h = sib as HTMLElement;
        if (h !== n && !h.inert && !h.classList.contains("hx-bd")) {
          h.inert = true;
          off.push(h);
        }
      }
    const input = ideaIn.current;
    backBt.current?.focus({ preventScroll: true });
    return () => {
      off.forEach((h) => (h.inert = false));
      // after the commit: a focus inside it is lost again
      if (refocus.current) requestAnimationFrame(() => input?.focus({ preventScroll: true }));
    };
  }, [snap.modal]);

  const onFeed = (e: React.FormEvent) => {
    e.preventDefault();
    const idea = clock.feed(ideaIn.current?.value ?? "", eng.current?.scrollT() ?? 0, reduce());
    setErr(idea ? "" : text.feed.empty);
    setMsg("");
    if (idea) loadPatent();
  };
  const close = (kind: "back" | "send", done: () => void) => (eng.current ? eng.current.closePat(kind, done) : done());
  const back = () => close("back", () => clock.back());
  const send = () => {
    setIdea(snap.idea);
    refocus.current = false;
    // the sheet stays put; the view transition morphs it into the work order
    if (!reduce() && "startViewTransition" in document) return router.push("/contact");
    close("send", () => {
      const html = document.documentElement;
      if (!reduce()) {
        html.dataset.hxFade = "out";
        setTimeout(() => html.dataset.hxFade === "out" && delete html.dataset.hxFade, 4000);
      }
      clock.back();
      router.push("/contact");
    });
  };
  const onPatKey = (e: React.KeyboardEvent) => {
    if (!snap.modal) return;
    if (e.key === "Escape") {
      e.preventDefault();
      back();
    } else if (e.key === "Tab") {
      // keep Tab inside the sheet
      const bs = [...e.currentTarget.querySelectorAll("button")];
      const i = bs.indexOf(document.activeElement as HTMLButtonElement);
      if (e.shiftKey && i <= 0) bs[bs.length - 1].focus();
      else if (!e.shiftKey && i === bs.length - 1) bs[0].focus();
      else return;
      e.preventDefault();
    }
  };
  const download = () => {
    const idea = snap.idea ?? "";
    loadPatent()
      .then((m) => m.downloadPatent(idea, text))
      .then(
        (name) => setMsg(fill(text.patent.saved, { name })),
        () => setMsg(text.patent.failed),
      );
  };

  const cp = snap.card >= 0 ? P[snap.card] : null;
  const fig = fill(text.patent.fig, { idea: snap.idea ?? "" });
  const stations = text.stations.map((s) => `${s.no} ${s.label}`).join(", ");
  return (
    <div ref={track} className="hx-track" style={{ height: `calc(100svh - var(--top) - var(--bot) + ${N * SEG}px)` }}>
      <section ref={root} className={snap.modal ? "hx modal" : "hx"} aria-labelledby="hx-name" aria-describedby="hx-fig">
        <div className="hx-ov">
          <div className="hx-who">
            <h1 id="hx-name">{profile.name}</h1>
            <p className="role">
              {profile.role} · {profile.location}
            </p>
            <p className="line">{profile.intro}</p>
          </div>
          <p id="hx-fig" className="sr-only">
            A drawing of a production line that builds each featured project, station by station: {stations}. {text.hint}.
          </p>
          <div className="hx-read" aria-hidden="true">
            <p className="r">
              <b>0.00</b> · <span>{text.stations[0].step}</span>
            </p>
            <i />
          </div>
          <p className="hx-rev stamp" aria-hidden="true">
            {text.reverse}
          </p>
          <div className="hx-out">
            <div className="hx-strip">
              <h2 className="lbl">{projects.length ? text.strip.title : text.strip.empty}</h2>
              {projects.length > 0 && (
                <div className="hx-thumbs">
                  {projects.map((p, i) => (
                    <Link
                      key={p.slug}
                      href={`/work/${p.slug}`}
                      data-i={i}
                      data-stamp={text.stamp}
                      aria-label={p.name}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
                        if (!eng.current) return arm(p.slug);
                        e.preventDefault();
                        eng.current.openCard(i);
                      }}
                    >
                      {p.cover && (
                        <Zoom slug={p.slug} on={zoom}>
                          {/* eslint-disable-next-line @next/next/no-img-element -- the src is already the optimized 640 px URL */}
                          <img src={p.cover} alt="" loading="lazy" />
                        </Zoom>
                      )}
                      <i aria-hidden="true">{p.n}</i>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="hx-card pt" role="group" aria-label={cp?.name} data-i={cp ? snap.card : undefined} hidden>
            <i className="tape t1" aria-hidden="true" />
            <i className="tape t2" aria-hidden="true" />
            <Zoom slug={cp?.slug ?? ""} on={zoom}>
              <div className="pic">
                {/* eslint-disable-next-line @next/next/no-img-element -- the src is already the optimized 640 px URL */}
                {cp?.cover && <img src={cp.cover} alt={cp.alt} />}
                <span className="stamp">{text.stamp}</span>
              </div>
            </Zoom>
            <div className="cb">
              <button type="button" className="keep" aria-pressed={snap.kept} aria-label="Keep this card open">
                {text.card.keep}
              </button>
              <button type="button" className="shut" aria-label="Close this card">
                ×
              </button>
            </div>
            <p className="lbl k">{cp ? fill(text.card.kicker, { n: cp.n, total: pad(N), type: cp.type.toUpperCase() }) : ""}</p>
            <h2>{cp?.name}</h2>
            <p className="b">{cp?.line}</p>
            {cp && (
              <Link className="bt go sm open" href={`/work/${cp.slug}`} onClick={() => arm(cp.slug)}>
                {text.card.open} →
              </Link>
            )}
            <div className="nx">
              <p className="lbl" aria-live="polite" />
              <div className="bar">
                <i />
              </div>
            </div>
          </div>
          {snap.halt && (
            <div className="hx-ban pt" role="alert">
              <p>{snap.halt === "jam" ? text.banner.jam : text.banner.estop}</p>
              <button ref={banBt} type="button" className="bt go" onClick={() => clock.fix(eng.current?.scrollT() ?? 0)}>
                {snap.halt === "jam" ? text.banner.clear : text.banner.reset}
              </button>
            </div>
          )}
          <i className="hx-ld" aria-hidden="true" />
          <div className="hx-bd" aria-hidden="true" hidden onClick={back} />
          {/* SEND IT TO REY: the sheet morphs into the work order on /contact */}
          <ViewTransition name="work-order" share="morph" default="none">
          <div
            ref={patEl}
            className="hx-pat pt"
            hidden
            role={snap.modal ? "dialog" : undefined}
            aria-modal={snap.modal || undefined}
            aria-labelledby={snap.modal ? "hx-pat-t" : undefined}
            aria-hidden={snap.modal ? undefined : true}
            onKeyDown={onPatKey}
          >
            <i className="tape t1" aria-hidden="true" />
            <i className="tape t2" aria-hidden="true" />
            <p className="lbl" id="hx-pat-t">
              {text.patent.title}
            </p>
            <h2 className="fig">{fig}</h2>
            <canvas ref={patCv} width={632} height={400} aria-hidden="true" />
            <p className="cap">{text.patent.caption}</p>
            <div className="row">
              <button type="button" className="bt go sm" tabIndex={snap.modal ? 0 : -1} onClick={send}>
                {text.patent.send} →
              </button>
              <button type="button" className="bt sm" tabIndex={snap.modal ? 0 : -1} onClick={download}>
                {text.patent.download}
              </button>
              <button ref={backBt} type="button" className="bt sm" tabIndex={snap.modal ? 0 : -1} onClick={back}>
                {text.patent.back}
              </button>
            </div>
            <p className="cap msg" role="status">
              {msg}
            </p>
          </div>
          </ViewTransition>
          <div className="hx-ctl">
            <form className="hx-feed" noValidate onSubmit={onFeed}>
              <label htmlFor="hx-idea">{text.feed.label}</label>
              <span className="fi">
                <Input ref={ideaIn} id="hx-idea" type="text" maxLength={IDEA_MAX} autoComplete="off" placeholder={text.feed.placeholder} />
                <button type="submit" className="bt go">
                  {text.feed.button}
                </button>
              </span>
              <span className="cap err" role="status">
                {err}
              </span>
            </form>
            <span className="grow" />
            <span className="cap hint">{text.hint}</span>
            {glOk && !glBad && (
              <button type="button" className="bt v3" aria-pressed={snap.v3} onClick={() => eng.current?.view3d(!snap.v3)} onPointerEnter={() => eng.current?.warm3d()} onFocus={() => eng.current?.warm3d()}>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M8 1.5 14 5v6l-6 3.5L2 11V5zM2 5l6 3.5L14 5M8 8.5v6" />
                </svg>
                {snap.v3 ? "SIDE VIEW" : "VIEW IN 3D"}
              </button>
            )}
            <button type="button" className="bt pp" aria-label={snap.auto ? "Pause the machine" : "Run the machine"} aria-pressed={!snap.auto} onClick={() => clock.setAuto(!snap.auto)}>
              {snap.auto ? "❚❚" : "▶"}
            </button>
          </div>
        </div>
        <div ref={stage} className="hx-stage" />
      </section>
    </div>
  );
}
