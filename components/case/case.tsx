"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, ViewTransition } from "react";
import type { Stack } from "@/lib/case/stack3d";
import { ensureGl, hasGl } from "@/lib/gl/kit";
import type { MachineText } from "@/lib/machine/text";
import { register } from "@/lib/prompt";
import { isView, onView, reduceMotion } from "@/lib/view";
import "./case.css";
import { BELT } from "@/components/site/belt";

type Text = MachineText["case"];
export type CaseData = {
  slug: string;
  cover: string;
  coverAlt: string;
  summary: string;
  designNote: string | null;
  testNote: string | null;
  stack: string[];
  type: string;
  live: string;
  year: string;
  visit: string | null;
  repo: string | null;
  prev: string | null;
  next: string | null;
};
type Props = { p: CaseData; text: Text; children: React.ReactNode };

const RUN = ["idea", "design", "build", "test", "ship"] as const;
// ?dbg= hooks hold a state for screenshots: dev builds only
const DBG_ON = process.env.NODE_ENV !== "production";
const noSub = () => () => {};
const dbgOf = () => Object.fromEntries((new URLSearchParams(location.search).get("dbg") ?? "").split(",").filter(Boolean).map((kv) => [kv.split(":")[0], kv.split(":")[1] ?? "1"]));
const loadStack = () => import("@/lib/case/stack3d");

// The case study stage: the project as one object that pulls apart into five layers, and the layer panel beside it.
export function CaseStage({ p, text, children }: Props) {
  const router = useRouter();
  const glOk = useSyncExternalStore(noSub, () => hasGl() && !(DBG_ON && dbgOf().nogl), () => true);
  const [glBad, setGlBad] = useState(false);
  const [ready, setReady] = useState(false);
  const [apart, setApart] = useState(false);
  const [sel, setSel] = useState(-1);
  const stage = useRef<HTMLDivElement>(null);
  const sep = useRef<HTMLSpanElement>(null);
  const labs = useRef<HTMLDivElement[]>([]);
  const eng = useRef<Stack>(null);
  const gl = glOk && !glBad;

  const apartTo = (v: number, dragging = false) => {
    eng.current?.apart(v);
    setApart(v > 0.5);
    if (v <= 0.5 && !dragging) setSel(-1);
  };
  const pick = (n: number) => {
    setSel(n);
    if (n >= 0 && (eng.current ? eng.current.et() < 0.5 : !apart)) apartTo(1);
  };
  // the engine calls back through this, so it always sees the latest state
  const live = useRef({ apartTo, pick, sel, apart });
  useLayoutEffect(() => {
    live.current = { apartTo, pick, sel, apart };
  });

  useEffect(() => eng.current?.select(sel), [sel]);

  // the 3D object: three.js loads after the first paint; all of it goes in the cleanup (also when Activity hides the page)
  useEffect(() => {
    if (!gl) return;
    let alive = true;
    const img = stage.current!.querySelector<HTMLImageElement>("[data-hero] img");
    const dbg = DBG_ON ? dbgOf() : {};
    Promise.all([ensureGl(), loadStack()]).then(
      ([kit, m]) => {
        if (!alive) return;
        if (!kit) return setGlBad(true);
        const e = (eng.current = m.createStack(kit, {
          stage: stage.current!,
          labels: labs.current,
          sep: sep.current,
          // the optimized cover the page already loaded (same origin), else the source file
          cover: img?.currentSrc || p.cover,
          stack: p.stack,
          sel: live.current.sel,
          onPick: (n) => live.current.pick(n),
          onApart: (v, d) => live.current.apartTo(v, d),
          onReady: (ok) => alive && (ok ? setReady(true) : setGlBad(true)),
        }));
        // a chip picked while three.js loaded
        if (live.current.apart) e.apart(1, true);
        e.select(live.current.sel);
        const ln = RUN.indexOf(dbg.layer as (typeof RUN)[number]);
        if (dbg.act === "apart" || ln >= 0 || dbg.hover) {
          e.apart(1, true);
          setApart(true);
        }
        if (ln >= 0) live.current.pick(ln);
        if (dbg.hover) e.hold(+dbg.hover);
      },
      () => alive && setGlBad(true),
    );
    const offView = onView(() => eng.current?.paint());
    return () => {
      alive = false;
      offView();
      eng.current?.destroy();
      eng.current = null;
      // a later visit starts at rest, with a new print sweep
      setReady(false);
      setApart(false);
      setSel(-1);
    };
  }, [gl, p.cover, p.stack]);

  // debug: a view, and a layer without the 3D
  useEffect(() => {
    if (!DBG_ON) return;
    const d = dbgOf();
    if (isView(d.theme)) document.documentElement.dataset.view = d.theme;
    const ln = RUN.indexOf(d.layer as (typeof RUN)[number]);
    if (!gl && ln >= 0) live.current.pick(ln);
  }, [gl]);

  // prompt commands while the case study shows
  useEffect(() => {
    const go = (slug: string | null) => (slug ? (router.push(`/work/${slug}`, { transitionTypes: BELT }), `opening ${slug}`) : "no other project yet");
    const off = [
      register("apart", { help: "pull the project apart into its layers", run: () => (live.current.apartTo(1), "layers apart") }),
      register("together", { help: "put the layers back together", run: () => (live.current.apartTo(0), "one finished object") }),
      register("layer", {
        help: `open one layer: layer ${RUN.join(" | ")}`,
        args: () => [...RUN],
        run: (a) => {
          const n = RUN.indexOf(a.toLowerCase() as (typeof RUN)[number]);
          if (n < 0) return `layer: ${RUN.join(" · ")}`;
          live.current.pick(n);
          return `layer ${RUN[n]}`;
        },
      }),
      register("next", { help: "the next project", run: () => go(p.next) }),
      register("prev", { help: "the previous project", run: () => go(p.prev) }),
      register("visit", {
        help: "open the live project in a new tab",
        run: () => (p.visit ? (open(p.visit, "_blank", "noopener"), `opening ${p.live}`) : "this project has no live link"),
      }),
    ];
    return () => off.forEach((f) => f());
  }, [router, p.next, p.prev, p.visit, p.live]);

  const no = (n: number) => `${(n + 1) * 10}`;
  const chips = RUN.map((k, n) => `${no(n)} ${text[k]}`);
  const bodies = [
    <>
      <p className="lbl">{text.restLabel}</p>
      <p className="cs-big">{text.restTitle}</p>
      <p>{text.restBody}</p>
    </>,
    p.summary && <p className="cs-big">“{p.summary}”</p>,
    <>
      <div className="cs-wf" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      {p.designNote && <p>{p.designNote}</p>}
    </>,
    p.stack.length > 0 && (
      <>
        <div className="cs-chain">
          {p.stack.map((t, i) => (
            <Fragment key={t}>
              {i > 0 && <i aria-hidden="true">→</i>}
              <span>{t}</span>
            </Fragment>
          ))}
        </div>
        <p className="cap">{text.buildCaption}</p>
      </>
    ),
    <>
      <div className="cs-lamps" aria-hidden="true">
        <span className="lamp on" />
        <span className="lamp on" />
        <span className="lamp bad" />
      </div>
      <p className="lbl">{text.testLamps}</p>
      {p.testNote && <p>{p.testNote}</p>}
    </>,
    <>
      <span className="stamp">{text.stamp}</span>
      <dl className="cs-dl">
        {[[text.type, p.type], [text.live, p.live], [text.year, p.year]].filter((r) => r[1]).map(([k, v]) => (
          <Fragment key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </Fragment>
        ))}
      </dl>
      {(p.visit || p.repo) && (
        <p className="flex flex-wrap gap-2">
          {p.visit && (
            <a className="bt go" href={p.visit} target="_blank" rel="noopener">
              {text.visit}
            </a>
          )}
          {p.repo && (
            <a className="bt" href={p.repo} target="_blank" rel="noopener">
              {text.repo}
            </a>
          )}
        </p>
      )}
    </>,
  ];

  return (
    <div className={gl ? "cs-grid" : "cs-grid cs-nogl"}>
      <div ref={stage} className={ready ? "cs-stage cs-ready" : "cs-stage"}>
        <div className="labels">
          {gl &&
            RUN.map((k, n) => (
              <div key={k} className="lab" ref={(el) => void (el && (labs.current[n] = el))}>
                <button type="button" className={sel === n ? "co cs-lb on" : "co cs-lb"} aria-pressed={sel === n} onClick={() => pick(sel === n ? -1 : n)}>
                  <b>{no(n)}</b>
                  {text[k]}
                </button>
              </div>
            ))}
        </div>
        {/* the work page's table cover zooms into this box; it sits on the 3D cover at rest */}
        <ViewTransition name={`cover-${p.slug}`} share="zoom" default="none">
          <div data-hero className="cs-hero">
            <Image src={p.cover} alt={p.coverAlt} fill sizes="(max-width: 720px) 80vw, 640px" loading="eager" fetchPriority="high" />
          </div>
        </ViewTransition>
        <div className="cs-ui">
          {gl ? (
            <>
              <button type="button" className="bt go" onClick={() => apartTo(apart ? 0 : 1)}>
                {apart ? text.together : text.apart}
              </button>
              <span className="lbl cs-hint">
                {text.hint} <span ref={sep}>0.00</span>
              </span>
            </>
          ) : (
            <span className="lbl">{text.noGl}</span>
          )}
        </div>
      </div>
      <div className="cs-side">
        <section className="cs-panel pt" aria-label={text.panel}>
          <span className="tape" style={{ left: -14, top: -10 }} aria-hidden="true" />
          <p className="lbl">{text.panel}</p>
          <div className="cs-chips">
            {chips.map((c, n) => (
              <button key={c} type="button" className="chip" aria-pressed={sel === n} onClick={() => pick(sel === n ? -1 : n)}>
                {c}
              </button>
            ))}
          </div>
          <div className="cs-body" aria-live="polite">
            {bodies.map((b, i) => (
              <div key={i} className="cs-lay" hidden={sel !== i - 1}>
                {i > 0 && <p className="lbl">{chips[i - 1].replace(" ", " · ")}</p>}
                {b}
              </div>
            ))}
          </div>
          {/* no JavaScript: every layer shows */}
          <noscript>
            <style>{".cs-lay[hidden]{display:grid!important}"}</style>
          </noscript>
        </section>
        {children}
      </div>
    </div>
  );
}

// A loop (mp4 / webm): plays muted while on screen, pauses off screen; the button pauses and plays. Reduced motion starts paused.
export function Loop({ src, alt, text }: { src: string; alt: string; text: Text }) {
  const v = useRef<HTMLVideoElement>(null);
  const rd = useSyncExternalStore(noSub, reduceMotion, () => true);
  const [pick, setPick] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const want = pick ?? !rd;
  const toggle = () => {
    setPick(!playing);
    if (!playing) v.current?.play().catch(() => {});
  };
  useEffect(() => {
    const el = v.current!;
    if (!want) return void el.pause();
    const io = new IntersectionObserver(([x]) => (x.isIntersecting ? el.play().catch(() => {}) : el.pause()));
    io.observe(el);
    return () => {
      io.disconnect();
      el.pause();
    };
  }, [want]);
  return (
    <div className="cs-loop">
      <video ref={v} src={src} aria-label={alt} muted loop playsInline preload="metadata" onClick={toggle} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <button type="button" className="bt sm" onClick={toggle}>
        {playing ? text.pause : text.play}
      </button>
    </div>
  );
}
