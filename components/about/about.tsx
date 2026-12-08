"use client";

import Image from "next/image";
import Link from "next/link";
import { type CSSProperties, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { angle, CHART_TOP, digits, hourIn, isNight, months, overflows, penAt, rolling, selfTest, TEST_HIT, TEST_MS, trace, yMarks } from "@/lib/about";
import { useZoom, Zoom } from "@/components/site/zoom";
import { clamp } from "@/lib/machine/math";
import { fill, type MachineText } from "@/lib/machine/text";
import { register } from "@/lib/prompt";
import { reduceMotion as reduce } from "@/lib/view";
import "./about.css";

type Text = MachineText["about"];
export type Note = { no: string; name: string; lines: string[]; skills: string };
export type Skill = { name: string; count: number; projects: { slug: string; n: string; title: string; cover: string }[] };
export type Counter = { label: string; value: number; len: number };

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
const css = (v: Record<string, string | number>) => v as CSSProperties;
const smooth = (): ScrollBehavior => (reduce() ? "auto" : "smooth");
// bring a part into view when a command acts on it off screen
const show = (el: Element | null) => {
  const r = el?.getBoundingClientRect();
  if (r && (r.top < 60 || r.bottom > innerHeight - 60)) el!.scrollIntoView({ block: "center", behavior: smooth() });
};
// fire once when the element is 30 % in view
function onReveal(el: Element, fn: () => void) {
  const io = new IntersectionObserver((en) => {
    if (!en.some((x) => x.isIntersecting)) return;
    io.disconnect();
    fn();
  }, { threshold: 0.3 });
  io.observe(el);
  return () => io.disconnect();
}

// two columns: 1 when the sticky figure lets go; one column: when the figure is 40 % past the top strip
function explodeEnd(fig: HTMLElement) {
  const top = fig.closest<HTMLElement>(".ab-top") ?? fig;
  const T = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--top")) || 48;
  const r = getComputedStyle(fig).position === "sticky"
    ? top.getBoundingClientRect().bottom + scrollY - (T + 16 + fig.offsetHeight)
    : fig.getBoundingClientRect().top + scrollY - T + fig.offsetHeight * 0.4;
  return Math.max(120, r);
}

// The exploded portrait: four strips that scroll pulls apart; a click peels a strip off like tape and shows its note.
export function Portrait({ src, name, notes, text }: { src: string; name: string; notes: Note[]; text: Text }) {
  const fig = useRef<HTMLElement>(null);
  const fit = useRef<HTMLDivElement>(null);
  const dw = useRef<HTMLDivElement>(null);
  const pct = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<boolean[]>(() => notes.map(() => false));
  const peel = (k: number, on?: boolean) => setOpen((o) => o.map((v, i) => (i === k ? (on ?? !v) : v)));

  // the drawing scales down to the column, never up; the height comes from CSS
  useLayoutEffect(() => {
    const f = fit.current!;
    const d = dw.current!;
    const rf = () => (d.style.transform = `scale(${Math.min(1, f.clientWidth / d.offsetWidth)})`);
    rf();
    const ro = new ResizeObserver(rf);
    ro.observe(f);
    return () => ro.disconnect();
  }, []);

  // scroll → separation; reduced motion = fully apart
  useEffect(() => {
    const set = (e: number) => {
      dw.current!.style.setProperty("--e", e.toFixed(3));
      (pct.current!.firstChild as CharacterData).data = fill(text.explode, { n: Math.round(e * 100) });
    };
    if (reduce()) return set(1);
    let raf = 0;
    const from = () => {
      raf = 0;
      set(clamp(scrollY / explodeEnd(fig.current!), 0, 1));
    };
    const on = () => (raf ||= requestAnimationFrame(from));
    from();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", on);
      removeEventListener("resize", on);
    };
  }, [text.explode]);

  useEffect(() => {
    const low = notes.map((n) => n.name.toLowerCase());
    const off = [
      register("peel", {
        help: `peel a part of the portrait: peel ${low.join(" | ")} | off`,
        args: () => [...low, "off"],
        run: (a) => {
          const q = a.toLowerCase();
          if (q === "off") return setOpen(notes.map(() => false)), "all parts back down";
          const k = low.findIndex((n) => n === q || (q && n.startsWith(q)));
          if (k < 0) return `peel: ${low.join(" · ")} · off`;
          peel(k, true);
          show(fit.current);
          return `part ${notes[k].no} peeled: ${low[k]}`;
        },
      }),
      register("explode", {
        help: "take the operator apart",
        run: () => (reduce() ? "already apart" : (scrollTo({ top: explodeEnd(fig.current!), behavior: "smooth" }), "exploding")),
      }),
      register("assemble", {
        help: "put the operator back together",
        run: () => (reduce() ? "the parts stay apart with reduced motion" : (scrollTo({ top: 0, behavior: "smooth" }), "assembling")),
      }),
    ];
    return () => off.forEach((f) => f());
  }, [notes]);

  return (
    <figure className="ab-fig" ref={fig}>
      <div className="ab-fit" ref={fit}>
        <div className="ab-dw" ref={dw}>
          <div className="ab-ax" aria-hidden="true" />
          <div className="cap ab-pct" aria-hidden="true" ref={pct}>
            {fill(text.explode, { n: 0 })}
          </div>
          <div role="group" aria-label={fill(text.portrait, { name })}>
            {notes.map((p, k) => (
              <div key={k} className="ab-part" data-side={k % 2 ? "r" : "l"} style={css({ "--k": k })}>
                <span className="ab-ll" aria-hidden="true" />
                <button type="button" className="ab-pp" aria-expanded={open[k]} onClick={() => peel(k)}>
                  <span className="sr-only">{fill(text.part, { no: p.no, name: p.name.toLowerCase() })} </span>
                  <span className="pt flat ab-nt" aria-hidden={!open[k]}>
                    <span className="co on">
                      <b>{p.no}</b>
                      {p.name}
                    </span>
                    <span className="ab-ul">
                      {[...p.lines, p.skills].filter(Boolean).map((l, i) => (
                        <span key={i}>{l}</span>
                      ))}
                    </span>
                  </span>
                  <span className="ab-sl" aria-hidden="true">
                    <span className="ab-im">
                      <Image src={src} alt="" width={400} height={400} sizes="400px" loading="eager" fetchPriority={k ? undefined : "high"} style={{ top: -100 * k - 2 }} />
                    </span>
                    {k === 0 && <i className="tape" style={{ left: -18, top: -8 }} />}
                  </span>
                  <span className="pt ab-rl" aria-hidden="true">
                    <i className="ab-bk" />
                    <i className="ab-cu" />
                  </span>
                </button>
                <button type="button" className={cx("co ab-co", open[k] && "on")} tabIndex={-1} aria-hidden="true" onClick={() => peel(k)}>
                  <b>{p.no}</b>
                  {p.name}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="cap">{text.figCaption}</figcaption>
    </figure>
  );
}

const everyMinute = (cb: () => void) => {
  const id = setInterval(cb, 60_000);
  return () => clearInterval(id);
};

// "Operator does not answer": the cause follows Rey's clock. The server has no time, so it renders the day line.
export function ReplyRow({ tz, place, text }: { tz: string; place: string; text: Text }) {
  const night = useSyncExternalStore(everyMinute, () => isNight(hourIn(tz)), () => false);
  return (
    <tr>
      <td>{text.replySymptom}</td>
      <td className="ab-dim">{night ? fill(text.nightCause, { city: place }) : text.dayCause}</td>
      <td>{night ? text.nightRemedy : text.dayRemedy}</td>
    </tr>
  );
}

const TICKS = "M12.2 75 L19.1 71 M8.3 37.8 L15.9 40.3 M33.3 10 L36.6 17.3 M70.7 10 L67.4 17.3 M95.7 37.8 L88.1 40.3 M91.8 75 L84.9 71";

const STAGGER = 110; // ms between gauges that come into view together
const TWITCH_MS = 700;

// Skill gauges: each time a gauge comes into view it powers on and runs a self-test; settled gauges twitch now and then.
// A gauge opens its test report.
export function Gauges({ skills, scale, text }: { skills: Skill[]; scale: number; text: Text }) {
  const [zoom, arm] = useZoom();
  const [sel, setSel] = useState(-1);
  const grid = useRef<HTMLDivElement>(null);
  const vals = useMemo(() => skills.map((s) => angle(s.count, scale)), [skills, scale]);
  const kick = useRef<(k: number) => void>(null); // a click twitches that needle

  useEffect(() => {
    if (reduce()) return;
    const btns = [...grid.current!.querySelectorAll<HTMLElement>(".ab-gg")];
    const nds = btns.map((b) => b.querySelector(".ab-nd")!);
    // write into React's own text node, so a later React update still lands on screen
    const nums = btns.map((b) => b.querySelector(".any")!.firstChild as CharacterData);
    // per gauge: 0 = off, > 0 = start time, -1 = done; tw = start of an idle twitch
    const st = btns.map(() => 0);
    const tw = btns.map(() => 0);
    let raf = 0;
    let idle = 0;
    const draw = (k: number, a: number, mode: string) => {
      nds[k].setAttribute("transform", `rotate(${a.toFixed(1)} 52 52)`);
      nums[k].data = String(Math.round(((a + 120) / 240) * scale));
      btns[k].dataset.g = mode;
    };
    const step = (now: number) => {
      raf = 0;
      st.forEach((t0, k) => {
        if (t0 <= 0) return;
        const t = now - t0;
        if (t >= TEST_MS) st[k] = -1;
        if (t >= 0) draw(k, selfTest(t, vals[k]), t < TEST_HIT ? "run" : "hit");
      });
      tw.forEach((t0, k) => {
        if (!t0) return;
        const t = (now - t0) / TWITCH_MS;
        if (t >= 1 || st[k] !== -1) tw[k] = 0;
        if (st[k] === -1) draw(k, t >= 1 ? vals[k] : vals[k] + 7 * Math.sin(t * Math.PI * 3) * (1 - t), "hit");
      });
      if (st.some((t0) => t0 > 0) || tw.some(Boolean)) raf = requestAnimationFrame(step);
    };
    // now and then one settled gauge twitches
    const twitch = () => {
      idle = window.setTimeout(() => {
        const done = st.flatMap((t0, k) => (t0 === -1 ? [k] : []));
        if (done.length) {
          tw[done[Math.floor(Math.random() * done.length)]] = performance.now();
          raf ||= requestAnimationFrame(step);
        }
        twitch();
      }, 1200 + Math.random() * 1800);
    };
    twitch();
    kick.current = (k) => {
      if (st[k] !== -1) return;
      tw[k] = performance.now();
      raf ||= requestAnimationFrame(step);
    };
    btns.forEach((_, k) => draw(k, -120, "off"));
    const io = new IntersectionObserver((en) => {
      let n = 0;
      for (const e of en) {
        const k = btns.indexOf(e.target as HTMLElement);
        if (!e.isIntersecting) {
          st[k] = 0;
          draw(k, -120, "off");
        } else if (e.intersectionRatio >= 0.5 && !st[k]) st[k] = performance.now() + n++ * STAGGER;
      }
      if (n && !raf) raf = requestAnimationFrame(step);
    }, { threshold: [0, 0.5] });
    btns.forEach((b) => io.observe(b));
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(idle);
      kick.current = null;
      btns.forEach((b, k) => {
        nds[k].setAttribute("transform", `rotate(${vals[k]} 52 52)`);
        nums[k].data = String(skills[k].count);
        delete b.dataset.g;
      });
    };
  }, [skills, scale, vals]);

  useEffect(() => {
    const low = skills.map((s) => s.name.toLowerCase());
    return register("gauge", {
      help: "open a skill's test report: gauge <skill> | off",
      args: () => [...low, "off"],
      run: (a) => {
        const q = a.toLowerCase();
        if (q === "off") return setSel(-1), "report closed";
        const k = low.findIndex((n) => n === q);
        const j = k >= 0 ? k : low.findIndex((n) => q && n.startsWith(q));
        if (j < 0) return `gauge: ${low.join(" · ")} · off`;
        setSel(j);
        show(grid.current);
        return `test report: ${skills[j].name} × ${skills[j].count}`;
      },
    });
  }, [skills]);

  const s = skills[sel];
  return (
    <>
      <div className="ab-ggs" ref={grid}>
        {skills.map((g, k) => (
          <button key={g.name} type="button" className={cx("ab-gg", sel === k && "on")} aria-expanded={sel === k} aria-controls="ab-proof" onClick={() => (kick.current?.(k), setSel(sel === k ? -1 : k))}>
            <svg viewBox="0 0 104 80" aria-hidden="true">
              <circle cx="52" cy="52" r="48" className="ab-dl" />
              <path d={TICKS} className="ab-tk" />
              <text x="23" y="66" className="ab-sc">0</text>
              <text x="81" y="66" className="ab-sc" textAnchor="end">{scale}</text>
              <line x1="52" y1="7" x2="52" y2="12" className="ab-mk" transform={`rotate(${vals[k]} 52 52)`} />
              <line x1="52" y1="52" x2="52" y2="14" className="ab-nd" transform={`rotate(${vals[k]} 52 52)`} />
              <circle cx="52" cy="52" r="6" className="ab-hb" />
            </svg>
            <span className="ab-gn">
              <span className="mono">{g.name}</span>
              <span className="any">{g.count}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="pt ab-proof" id="ab-proof" role="region" aria-label="Projects for the selected skill" hidden={!s}>
        {s && (
          <>
            <p className="lbl">{fill(text.report, { skill: s.name })}</p>
            <p className="ab-pr">{s.projects.length ? fill(s.projects.length === 1 ? text.reportOne : text.reportMany, { n: s.projects.length }) : text.reportNone}</p>
            <div className="ab-pl">
              {s.projects.map((p) => (
                <Link key={p.slug} className="bt sm" href={`/work/${p.slug}`} onClick={() => arm(p.slug)}>
                  <Zoom slug={p.slug} on={zoom}>
                    <i className="cv" aria-hidden="true" style={{ backgroundImage: `url("${p.cover}")` }} />
                  </Zoom>
                  {p.n} {p.title} →
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}

const DRAW_MS = 2400;
const SHEET_PAD = 60; // extension sheet margin each side of an overflow, in trace units
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
// ?dbg=weeks shows sample days when there is no token: dev builds only
const DBG_ON = process.env.NODE_ENV !== "production";
const noSub = () => () => {};
const SAMPLE = Array.from({ length: 364 }, (_, k) => (k % 7 > 4 || k % 23 < 6 ? 0 : Math.round(Math.max(0, 2 + 3 * Math.sin(k * 0.9) + 2 * Math.sin(k * 0.13)) + (k % 61 === 40 ? 30 : 0))));
const sampleWeeks = () => (DBG_ON && /[?&]dbg=[^&]*weeks/.test(location.search) ? SAMPLE : null);

// The test bench: a strip-chart recorder that plots the GitHub days once on first view, and digit-wheel counters
// that roll up each time they come into view.
// The server HTML shows the end state; JS winds it back and plays it when it comes into view.
export function Bench({ days: real, end: realEnd, counters, text }: { days: number[] | null; end: string; counters: Counter[]; text: Text }) {
  const dbg = useSyncExternalStore(noSub, sampleWeeks, () => null);
  const days = real ?? dbg;
  const end = real ? realEnd : "2026-12-02";
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const arm = useRef<HTMLSpanElement>(null);
  const pen = useRef<HTMLSpanElement>(null);
  const mean = useMemo(() => (days ? rolling(days) : []), [days]);
  const pts = useMemo(() => trace(mean), [mean]);
  const axis = useMemo(() => ({ x: days ? months(end, days.length) : [], y: yMarks() }), [days, end]);
  const last = pts[pts.length - 1] ?? { x: 0, y: 93 };
  // a peak above the paper gets an extension sheet taped on: x in trace units, h = sheet height in % of the paper
  const sheets = useMemo(
    () =>
      overflows(pts).map((o) => {
        const w = Math.max(70, o.x1 - o.x0 + 2 * SHEET_PAD);
        const h = -o.top + 9;
        const y30 = 93 - (30 / CHART_TOP) * 86; // a "30" mark on a tall sheet
        return { x: (o.x0 + o.x1) / 2 - w / 2, w, h, x0: o.x0, m30: y30 > -h + 8 ? (-y30 / h) * 100 : null };
      }),
    [pts],
  );
  const up = Math.max(0, ...sheets.map((s) => s.h));

  useEffect(() => {
    if (reduce()) return;
    const el = root.current!;
    const draw = (t: number) => {
      const p = penAt(pts, t);
      if (svg.current) svg.current.style.clipPath = `inset(-200% ${100 - p.x / 10}% 0 0)`; // the top stays open for the overflow
      if (arm.current) Object.assign(arm.current.style, { left: `${p.x / 10}%`, height: `${Math.max(0, p.y)}%` });
      if (pen.current) Object.assign(pen.current.style, { left: `${p.x / 10}%`, top: `${p.y}%` });
      // each extension sheet drops on just before the pen gets there
      el.querySelectorAll<HTMLElement>(".ab-ext").forEach((s) => s.classList.toggle("on", t >= 1 || p.x >= +s.dataset.x0! - 20));
    };
    let raf = 0;
    draw(0);
    // the counters roll up each time they come into view and wind back to 0 when they leave
    const ctr = el.querySelector<HTMLElement>(".ab-ctr")!;
    ctr.classList.add("ab-armed");
    const io = new IntersectionObserver((es) => {
      const en = es[es.length - 1];
      if (!en.isIntersecting) ctr.classList.add("ab-armed");
      else if (en.intersectionRatio >= 0.5) ctr.classList.remove("ab-armed");
    }, { threshold: [0, 0.5] });
    io.observe(ctr);
    // the chart draws once
    const stop = onReveal(el, () => {
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / DRAW_MS);
        draw(t);
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    return () => {
      stop();
      io.disconnect();
      cancelAnimationFrame(raf);
      ctr.classList.remove("ab-armed");
      draw(1);
    };
  }, [pts]);

  const total = days?.reduce((a, b) => a + b, 0) ?? 0;
  return (
    <div className="ab-bench" ref={root} style={css({ "--up": up })}>
      {days && (
        <figure className="ab-chart">
          <figcaption className="lbl">{text.chart}</figcaption>
          <div className="ab-plot">
          <div className="ab-yax" aria-hidden="true">
            {axis.y.map((m) => (
              <span key={m.v} style={{ top: `${m.y}%` }}>
                {m.v}
              </span>
            ))}
          </div>
          <div className="pt ab-rec" role="img" aria-label={fill(text.chartAlt, { n: total, max: Math.max(...days) })}>
            {sheets.map((s) => (
              <span key={s.x0} className="pt ab-ext on" data-x0={s.x0} aria-hidden="true" style={{ left: `${s.x / 10}%`, width: `${s.w / 10}%`, height: `${s.h}%` }}>
                {s.h >= 60 && <b className="ab-etg">{text.extension}</b>}
                {s.m30 !== null && (
                  <b className="ab-e30" style={{ bottom: `${s.m30}%` }}>
                    30
                  </b>
                )}
                <i className="tape ab-tp ab-tpl" />
                <i className="tape ab-tp ab-tpr" />
                {s.h >= 40 && <i className="tape ab-tp ab-tpt" />}
              </span>
            ))}
            <svg ref={svg} viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
              <polyline className="ab-tr" points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")} />
            </svg>
            <span className="ab-arm" ref={arm} aria-hidden="true" style={{ left: `${last.x / 10}%`, height: `${Math.max(0, last.y)}%` }} />
            <span className="ab-pen" ref={pen} aria-hidden="true" style={{ left: `${last.x / 10}%`, top: `${last.y}%` }} />
          </div>
          <div className="ab-xax" aria-hidden="true">
            {axis.x.map((m) => (
              <span key={m.x} style={{ left: `${m.x / 10}%` }}>
                {MONTHS[m.m]}
              </span>
            ))}
          </div>
          </div>
        </figure>
      )}
      <dl className="ab-ctr">
        {counters.map((c, i) => (
          <div key={i}>
            <dt className="lbl">{c.label}</dt>
            <dd>
              <span className="sr-only">{c.value}</span>
              {digits(c.value, c.len).map((d, i) => (
                <span key={i} className="ab-dg" aria-hidden="true">
                  <span className="ab-dgr" style={css({ "--d": d, "--i": i })}>
                    {"0123456789".split("").map((x) => (
                      <b key={x}>{x}</b>
                    ))}
                  </span>
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
