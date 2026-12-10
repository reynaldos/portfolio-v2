"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, ViewTransition } from "react";
import { fill, type MachineText } from "@/lib/machine/text";
import { register } from "@/lib/prompt";
import { getIdea, onIdea } from "@/lib/state";
import { reduceMotion as reduce } from "@/lib/view";
import { type Bay, type Layout, type UrlState, CRANE_MS, MODES, SIZE, W, X0, X1, YOU, firstLit, isExperiment, isYou, layout, lit, parseState, step, toSearch } from "@/lib/warehouse";
import "./warehouse.css";
import { BELT } from "@/components/site/belt";

type Text = MachineText["warehouse"];
type Props = { items: Bay[]; experiments: Bay[]; techs: string[]; text: Text };
type SortKey = "n" | "name" | "type" | "tech" | "year" | "state";

const COLS: [SortKey, string][] = [
  ["n", "ITEM"],
  ["name", "PART NAME"],
  ["type", "TYPE"],
  ["tech", "TECHNOLOGIES"],
  ["year", "YEAR"],
  ["state", "STATE"],
];
// the URL is the state store: Back and Forward (popstate) and our own pushes (rs-url) both wake it
const onUrl = (cb: () => void) => {
  addEventListener("popstate", cb);
  addEventListener("rs-url", cb);
  return () => {
    removeEventListener("popstate", cb);
    removeEventListener("rs-url", cb);
  };
};
const search = () => location.search;
const none = () => "";
const noIdea = () => null;
const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
const host = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

// The warehouse: a rack of bays, a rotary switch that regroups them, a crane, an inspection table, a parts list.
// Desktop with JS only; the server parts list under it is the phone and no-JS path. View, group, tech and bay live in the URL.
export function Warehouse({ items, experiments, techs, text }: Props) {
  const q = useSyncExternalStore(onUrl, search, none);
  const s = useMemo(() => parseState(q, techs), [q, techs]);
  const idea = useSyncExternalStore(onIdea, getIdea, noIdea);
  const [sort, setSort] = useState<{ k: SortKey; d: 1 | -1 }>({ k: "n", d: 1 });
  const fit = useRef<HTMLDivElement>(null);
  const rack = useRef<HTMLDivElement>(null);
  const mast = useRef<HTMLDivElement>(null);
  const cart = useRef<HTMLDivElement>(null);
  const tcv = useRef<HTMLDivElement>(null);
  const bench = useRef<HTMLSpanElement>(null);
  const lsc = useRef<HTMLDivElement>(null);
  const hl = useRef<HTMLSpanElement>(null); // the selector that slides to the picked row
  const hlOn = useRef(false);
  const [ready, setReady] = useState(false); // no travel until the URL state has been drawn once
  const at = useRef({ x: -1, y: -1 }); // where the crane is
  const pulled = useRef(false); // the lever was pulled by hand: scroll the bench into view

  const plateName = useMemo(() => {
    const names: Record<string, string> = { client: text.plateClient, work: text.plateWork, personal: text.platePersonal, [YOU]: text.plateYours };
    return (k: string) => names[k] ?? k.toUpperCase();
  }, [text]);
  const rackItems = useMemo(() => items.filter((b) => !isYou(b)), [items]);
  const all = useMemo(() => [...items, ...experiments], [items, experiments]);
  const L = useMemo(() => layout(items, s.mode, { lever: s.lever, experiments, plateName }), [items, s.mode, s.lever, experiments, plateName]);
  const on = useMemo(() => lit([...rackItems, ...experiments], s.tech), [rackItems, experiments, s.tech]);
  const fits = (b: Bay) => !s.tech || on.has(b.slug);
  // the URL's bay; else the first lit bay when the lamps are on; else bay 01
  const sel = s.bay && L.pos[s.bay] ? s.bay : (s.tech && firstLit(L, on)) || items[0].slug;
  const cur = all.find((b) => b.slug === sel)!;
  const you = isYou(cur);
  const filed = you && !!idea;
  const lamps = rackItems.filter(fits).length;

  // state → URL. Picks replace the entry; view, group, tech and the lever push one, so Back walks them
  const go = (patch: Partial<UrlState>, push = true) => {
    const next = { ...parseState(location.search, techs), ...patch };
    if (patch.tech !== undefined) next.bay = null; // the crane goes to the first lit bay
    if (!next.lever && next.bay && experiments.some((b) => b.slug === next.bay)) next.bay = null;
    const url = location.pathname + toSearch(next);
    if (url !== location.pathname + location.search) history[push ? "pushState" : "replaceState"](null, "", url);
    dispatchEvent(new Event("rs-url"));
    return next;
  };
  const pick = (slug: string) => go({ bay: slug }, false);
  const lever = () => {
    const open = !parseState(location.search, techs).lever;
    pulled.current = open;
    go({ lever: open });
    return open ? `experiments shelf open: ${experiments.length || "nothing on the bench"}` : "experiments shelf closed";
  };

  useEffect(() => {
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(() => setReady(true))));
    return () => cancelAnimationFrame(id);
  }, []);

  // own fit: the height changes with the grouping
  useLayoutEffect(() => {
    const f = fit.current!;
    const r = rack.current!;
    const rf = () => {
      const k = Math.min(1, (f.clientWidth || W) / W);
      r.style.transform = `scale(${k})`;
      f.style.height = `${Math.ceil(L.H * k)}px`;
    };
    rf();
    const ro = new ResizeObserver(rf);
    ro.observe(f);
    return () => ro.disconnect();
  }, [L.H]);

  // like a real stacker crane: first along the rail, then up or down the mast; the part lands on the table after the travel
  useLayoutEffect(() => {
    const q = L.pos[sel];
    const m = mast.current!;
    const c = cart.current!;
    if (!q) return;
    const sz = SIZE[q.size].cover;
    const d = reduce() ? 0 : CRANE_MS;
    const dx = q.x !== at.current.x ? d : 0;
    const dy = q.y !== at.current.y ? d : 0;
    at.current = { x: q.x, y: q.y };
    c.style.transitionDelay = `0ms,${dx}ms`;
    m.style.left = `${q.x + sz.x - 13}px`;
    m.style.height = `${L.floor}px`;
    Object.assign(c.style, { left: `${q.x + sz.x - 10}px`, top: `${q.y + sz.y - 6}px`, width: `${sz.w + 20}px`, height: `${sz.h + 14}px` });
    if (tcv.current) tcv.current.style.animationDelay = `${dx + dy}ms`;
  }, [L, sel]);

  // parts list: the selector slides to the picked row (no slide when it first shows)
  useLayoutEffect(() => {
    const box = lsc.current;
    const h = hl.current;
    if (!box || !h) return;
    const place = () => {
      const tr = s.list ? box.querySelector<HTMLElement>(`tr[data-row="${sel}"]`) : null;
      h.hidden = !tr;
      if (!tr) return void (hlOn.current = false);
      const r = tr.getBoundingClientRect();
      const first = !hlOn.current;
      if (first) h.style.transition = "none";
      Object.assign(h.style, { transform: `translateY(${r.top - box.getBoundingClientRect().top + box.scrollTop}px)`, width: `${r.width}px`, height: `${r.height}px` });
      if (first) {
        void h.offsetWidth;
        h.style.transition = "";
        hlOn.current = true;
      }
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(box);
    return () => ro.disconnect();
  }, [sel, s.list, s.lever, sort]);

  // the bench comes into view when the lever is pulled by hand
  useEffect(() => {
    if (!s.lever || !pulled.current || !bench.current) return;
    pulled.current = false;
    const r = bench.current.getBoundingClientRect();
    const bot = innerHeight - 60;
    if (r.bottom > bot || r.top < 60) scrollBy({ top: r.bottom - bot + 24, behavior: reduce() ? "auto" : "smooth" });
  }, [s.lever]);

  // prompt commands, only while the warehouse shows
  useEffect(() => {
    const low = techs.map((t) => t.toLowerCase());
    const off = [
      register("lever", { help: "pull the maintenance lever on the rack", run: lever }),
      register("group", {
        help: "group the shelves: group all | type | stack",
        args: () => MODES.map((m) => m[0]),
        run: (a) => {
          const m = MODES.find((x) => x[0] === a.toLowerCase());
          if (!m) return "group: all · type · stack";
          go({ mode: m[0] });
          return `shelves grouped by ${m[1].toLowerCase()}`;
        },
      }),
      register("light", {
        help: "light the bays by tech: light <tech> | light off",
        args: () => [...low, "off"],
        run: (a) => {
          const q = a.toLowerCase();
          if (!q || q === "off") {
            go({ tech: null });
            return "lamps off";
          }
          const t = techs.find((x) => x.toLowerCase() === q) ?? techs.find((x) => x.toLowerCase().startsWith(q));
          if (!t) return `light: ${low.join(" · ")} · off`;
          go({ tech: t });
          return `lamps on: ${t}`;
        },
      }),
    ];
    return () => off.forEach((f) => f());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- go and lever read the live state from the URL
  }, [techs]);

  // arrow keys walk the bays
  const onRackKey = (e: React.KeyboardEvent) => {
    const from = (e.target as HTMLElement).closest<HTMLElement>("[data-bay]")?.dataset.bay;
    if (!from || !/^Arrow/.test(e.key)) return;
    const to = step(L, from, e.key);
    if (!to) return;
    e.preventDefault();
    pick(to);
    rack.current?.querySelector<HTMLElement>(`[data-bay="${to}"]`)?.focus();
  };

  const mode = MODES.find((m) => m[0] === s.mode)!;
  const val = (b: Bay) => (sort.k === "n" ? b.n : sort.k === "tech" ? b.stack.join(", ") || "~" : sort.k === "state" ? (isYou(b) ? 0 : 1) : sort.k === "year" ? b.year || "~" : b[sort.k].toLowerCase());
  const rows = (s.lever ? all : items).map((b, i) => ({ b, i })).sort((a, b) => {
    const x = val(a.b);
    const y = val(b.b);
    return x < y ? -sort.d : x > y ? sort.d : a.i - b.i;
  });
  const sortBy = (k: SortKey) => setSort((o) => (o.k === k ? { k, d: o.d > 0 ? -1 : 1 } : { k, d: 1 }));
  const liveText = cur.live ? (cur.status === "live" ? host(cur.live) : cur.status.toUpperCase()) : "—";

  return (
    <div className="w-ui">
      <div className="w-ctl">
        <div className="w-sw" role="group" aria-label={text.groupBy}>
          <span className="stn w-swl">{text.groupBy}</span>
          <button type="button" className="pt flat w-dial" aria-label={`Group switch: ${mode[1]}. Press to step.`} onClick={() => go({ mode: MODES[(MODES.indexOf(mode) + 1) % 3][0] })}>
            <span className="w-ptr" aria-hidden="true" style={{ transform: `rotate(${mode[2]}deg)` }} />
            <span className="w-hub" aria-hidden="true" />
          </button>
          {MODES.map((m) => (
            <button key={m[0]} type="button" className="chip" aria-pressed={s.mode === m[0]} onClick={() => go({ mode: m[0] })}>
              {m[1]}
            </button>
          ))}
        </div>
        <div className="w-vw" role="group" aria-label="View">
          <button type="button" className="bt sm" aria-pressed={!s.list} onClick={() => go({ list: false })}>
            {text.rack}
          </button>
          <button type="button" className="bt sm" aria-pressed={s.list} onClick={() => go({ list: true })}>
            {text.list}
          </button>
        </div>
      </div>
      <div className="w-flt" role="group" aria-label={text.lightUp}>
        <span className="lbl">{text.lightUp}</span>
        {techs.map((t) => (
          <button key={t} type="button" className="chip" aria-pressed={s.tech === t} onClick={() => go({ tech: s.tech === t ? null : t })}>
            {t} <span className="w-ct">{lit(rackItems, t).size}</span>
          </button>
        ))}
        <span className="lbl w-lit" aria-live="polite">
          {s.tech ? fill(text.lampsOn, { n: lamps, total: rackItems.length }) : ""}
        </span>
      </div>
      <div className="w-body">
        <div className="w-main">
          <p className="lbl w-stat" aria-live="polite">
            {s.lever ? fill(text.shelfOpen, { n: experiments.length }) : ""}
          </p>
          <div ref={fit} className="fitbox w-fb" hidden={s.list}>
            <div ref={rack} className={cx("w-rack", s.lever && "w-lever", ready && "w-ready")} style={{ width: W }} onKeyDown={onRackKey}>
              <Drawing L={L} text={text} bench={bench} />
              {all.map((b, i) => {
                const p = L.pos[b.slug];
                const isYou_ = isYou(b);
                const xp = isExperiment(b);
                const lampOn = !!s.tech && on.has(b.slug);
                return (
                  <button
                    key={b.slug}
                    type="button"
                    data-bay={b.slug}
                    className={cx(xp ? "w-crate" : "w-bay", p?.size, isYou_ && "w-ybay", filed && isYou_ && "w-filed", sel === b.slug && "w-sel", s.tech && !on.has(b.slug) && "w-dim", b.status !== "live" && "w-off")}
                    hidden={!p}
                    style={p ? { left: p.x, top: p.y, transitionDelay: `${i * 30}ms` } : undefined}
                    aria-pressed={sel === b.slug}
                    aria-label={`Bay ${b.n}, ${b.name}`}
                    onClick={() => pick(b.slug)}
                  >
                    <i className={cx("lamp", lampOn && "on")} aria-hidden="true" />
                    <span className="w-bn mono">BAY {b.n}</span>
                    {xp ? (
                      <b className="stn">{b.name}</b>
                    ) : isYou_ ? (
                      <span className="w-cv cv-open w-you" aria-hidden="true">
                        <span className="w-idea">{idea || text.yourBay}</span>
                        <span className="w-tag">{text.filed}</span>
                      </span>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element -- the src is already the optimized 640 px URL
                      <img className="w-cv" src={b.cover} alt="" loading="lazy" />
                    )}
                    <span className={xp ? "lbl" : "w-nm"}>{xp ? b.line : b.name}</span>
                  </button>
                );
              })}
              <div ref={mast} className="w-mast" aria-hidden="true">
                <i />
              </div>
              <div ref={cart} className="w-cart" aria-hidden="true">
                <i />
              </div>
              <button type="button" className="w-lev" aria-pressed={s.lever} aria-label="Maintenance lever: pull to open or close the experiments shelf" onClick={lever}>
                <span className="pt flat w-lhs" aria-hidden="true">
                  <span className="w-lrod">
                    <i />
                  </span>
                </span>
                <span className="w-lt">{text.leverTag}</span>
                <span className="w-lt2 mono">{text.leverLabel}</span>
              </button>
            </div>
          </div>
          <div className="pt w-lst" hidden={!s.list}>
            <span className="tape" style={{ left: 24, top: -10 }} />
            <p className="lbl w-lcap">{text.listCaption}</p>
            <div ref={lsc} className="w-lsc">
              <span ref={hl} className="w-hl" aria-hidden="true" hidden />
              <table className="w-tbl">
                <thead>
                  <tr>
                    {COLS.map(([k, name]) => (
                      <th key={k} scope="col" aria-sort={sort.k === k ? (sort.d > 0 ? "ascending" : "descending") : "none"}>
                        <button type="button" className="w-sort" onClick={() => sortBy(k)}>
                          {name} <span aria-hidden="true">{sort.k === k ? (sort.d > 0 ? "▲" : "▼") : ""}</span>
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ b }) => (
                    <tr key={b.slug} data-row={b.slug} className={cx(sel === b.slug && "w-on", !fits(b) && "w-dim")} onClick={() => pick(b.slug)}>
                      <td className="mono">{b.n}</td>
                      <td>
                        <button type="button" className="w-rb">
                          {b.name}
                        </button>
                      </td>
                      <td className="mono">{isYou(b) ? text.plateYours : b.type.toUpperCase()}</td>
                      <td className="mono">{b.stack.join(" · ") || "—"}</td>
                      <td className="mono">{b.year || "—"}</td>
                      <td className={cx("mono", isYou(b) ? "w-no" : "w-ok")}>{isYou(b) ? `0.00 ${text.open}` : `1.00 ${text.shipped}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <aside className="pt w-tab" aria-label={text.tableTag}>
          <span className="tape" style={{ right: 28, top: -10 }} />
          <div className="co on">
            <b>62</b>
            {text.tableTag}
          </div>
          <div className="w-plat">
            {you ? (
              <div className={cx("w-tcv cv-open w-you", filed && "w-filed")}>
                <span className="w-idea">{idea || text.yourBay}</span>
                {filed && <span className="w-tag">{text.filed}</span>}
              </div>
            ) : (
              <ViewTransition key={cur.slug} name={`cover-${cur.slug}`} share="zoom" default="none">
                <div ref={tcv} className="w-tcv">
                  {/* eslint-disable-next-line @next/next/no-img-element -- the src is already the optimized 640 px URL */}
                  <img src={cur.cover} alt={cur.alt} className="block h-full w-full object-cover" />
                </div>
              </ViewTransition>
            )}
          </div>
          <div className="w-tst">
            <span className="any">{you ? "0.00" : "1.00"}</span>
            <span className="lbl">{you ? text.open : text.shipped}</span>
          </div>
          <h2 className="h2 w-tnm">
            <span>{cur.n}</span> {cur.name}
          </h2>
          <p className="w-tln">{filed ? text.filedLine : cur.line}</p>
          <dl className="w-rows mono">
            <dt>TYPE</dt>
            <dd>{you ? text.yourType : cur.type.toUpperCase()}</dd>
            <dt>TECH</dt>
            <dd>{cur.stack.join(" · ") || "—"}</dd>
            {!you && (
              <>
                <dt>YEAR</dt>
                <dd>{cur.year || "—"}</dd>
                <dt>LIVE</dt>
                <dd>{liveText}</dd>
              </>
            )}
          </dl>
          <div className="w-acts">
            {you ? (
              <Link className="bt go" href="/contact" transitionTypes={BELT}>
                {filed ? text.send : text.order}
              </Link>
            ) : (
              <>
                <Link className="bt go" href={`/work/${cur.slug}`}>
                  {text.openProject}
                </Link>
                {cur.live && cur.status === "live" ? (
                  <a className="bt" href={cur.live} target="_blank" rel="noopener">
                    {text.visit}
                  </a>
                ) : cur.live ? (
                  <span className="w-no">{cur.status.toUpperCase()}</span>
                ) : null}
                {cur.repo && (
                  <a className="bt" href={cur.repo} target="_blank" rel="noopener">
                    {text.repo}
                  </a>
                )}
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

// shelves, plates, posts, open bays, bench, uprights and the rail: the still parts of the drawing
function Drawing({ L, text, bench }: { L: Layout; text: Text; bench: React.RefObject<HTMLSpanElement | null> }) {
  return (
    <div className="w-draw" aria-hidden="true">
      {L.shelves.map((y) => (
        <i key={y} className="w-shelf" style={{ top: y }} />
      ))}
      {L.posts.map((p, i) => (
        <i key={i} className="w-post" style={{ left: p.x, top: p.y, height: p.h }} />
      ))}
      {L.plates.map((p) => (
        <span key={`${p.x},${p.y}`} className="pt flat w-plate stn" style={{ left: p.x, top: p.y, width: p.w }}>
          {p.name}
        </span>
      ))}
      {L.open && (
        <span className="w-open" style={{ left: L.open.x, top: L.open.y }}>
          <span className="lbl">{fill(text.openBays, { n: L.open.count, from: L.open.from, to: L.open.to })}</span>
          <span>
            {Array.from({ length: L.open.count }, (_, i) => (
              <i key={i} />
            ))}
          </span>
        </span>
      )}
      {L.bench && (
        <>
          <span ref={bench} className="pt flat w-plate stn" style={{ left: L.bench.x, top: L.bench.y, width: 200 }}>
            {text.plateExperiments}
          </span>
          {L.bench.crates.filter((c) => !c.slug).map((c) => (
            <span key="empty" className="w-crate" style={{ left: c.x, top: c.y }}>
              <b className="stn">{text.emptyCrate}</b>
            </span>
          ))}
        </>
      )}
      <i className="w-up" style={{ left: X0 - 14, height: L.floor }} />
      <i className="w-up" style={{ left: X1 + 6, height: L.floor }} />
      <i className="w-rail" style={{ top: L.floor }} />
      <span className="co" style={{ left: X0, top: L.floor + 16 }}>
        <b>61</b>
        {text.rackTag}
      </span>
    </div>
  );
}
