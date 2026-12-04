"use client";

import Image from "next/image";
import Script from "next/script";
import { type FormEvent, type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, ViewTransition } from "react";
import { press } from "@/components/fx/press";
import { Clock } from "@/components/site/clock";
import { CopyEmail } from "@/components/site/copy-email";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { type OrderResult, sendOrder } from "@/lib/actions/contact";
import { ez, lerp } from "@/lib/machine/math";
import { fill, type MachineText } from "@/lib/machine/text";
import { clip, COLS, type Draft, type Field, FIELDS, JOBS, MIN, phrase, punch, punchText, sayError, score, woLabel } from "@/lib/order";
import { register } from "@/lib/prompt";
import { getIdea, getOrder, onIdea, onOrder, setIdea, setOrder } from "@/lib/state";
import { isView, reduceMotion } from "@/lib/view";
import "./contact.css";

type Text = MachineText["contact"];
export type Social = keyof typeof SOCIAL;

// icon buttons for the profile links (24 px artwork, ink colour)
const SOCIAL = {
  github: ["GitHub", <path key="g" d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3" />],
  linkedin: ["LinkedIn", <path key="l" d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />],
  x: ["X", <path key="x" d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.41l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.15h7.59l5.24 6.93zm-1.29 19.5h2.04L6.49 3.24H4.3z" />],
  instagram: ["Instagram", <path key="i" fillRule="evenodd" d="M7 1h10a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H7a6 6 0 0 1-6-6V7a6 6 0 0 1 6-6zm0 2.2A3.8 3.8 0 0 0 3.2 7v10A3.8 3.8 0 0 0 7 20.8h10a3.8 3.8 0 0 0 3.8-3.8V7A3.8 3.8 0 0 0 17 3.2zM12 6.6a5.4 5.4 0 1 1 0 10.8 5.4 5.4 0 0 1 0-10.8zm0 2.2a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4zM17.8 4.9a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6z" />],
} as const;
type Props = { text: Text; name: string; email: string; location: string; tz: string; face: string | null; links: { kind: Social; url: string }[]; siteKey?: string };
type Ticket = { no: string; type: string; name: string; text: string; emailSent: boolean };
type Status = { text: string; mail?: boolean };

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
const EMPTY: Draft = { name: "", email: "", job: -1, message: "" };
const SAMPLE: Draft = { name: "Alex Rivera", email: "alex@example.com", job: 0, message: "A booking site for my barber shop, with a small admin page." };
const ID: Record<Field, string> = { name: "ct-name", email: "ct-mail", jobType: "ct-job", message: "ct-msg" };

// ?dbg= hooks: dev builds only. Any hook makes the submit use a fake result, so tests never write to the database.
const DBG_ON = process.env.NODE_ENV !== "production";
const dbgOf = (): Record<string, string> =>
  DBG_ON ? Object.fromEntries((new URLSearchParams(location.search).get("dbg") ?? "").split(",").filter(Boolean).map((kv) => [kv.split(":")[0], kv.split(":")[1] ?? "1"])) : {};
function fake(d: Record<string, string>): OrderResult {
  if (d.fail) return { ok: false, reason: "error" };
  if (d.rate) return { ok: false, reason: "rate" };
  if (d.invalid) return { ok: false, reason: "invalid", field: FIELDS.find((f) => f === d.invalid) ?? "name" };
  return { ok: true, no: 4321, emailSent: !d.nomail };
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
// ms since the form opened (browser clock only; the server never compares clocks)
const since = (t: number) => String(Date.now() - t);
// a Web Animation as a Promise; the timeout makes sure it always resolves
const anim = (n: Element, kf: Keyframe[], ms: number) => Promise.race([n.animate(kf, { duration: ms, fill: "forwards" }).finished, wait(ms + 300)]).catch(() => {});
// JS tween 0..1; ms 0 = jump to the end. The timeout ends it when rAF stalls
function tween(ms: number, fn: (p: number) => void) {
  if (!ms) return fn(1), Promise.resolve();
  return new Promise<void>((res) => {
    const t0 = performance.now();
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      fn(1);
      res();
    };
    const step = (now: number) => {
      if (done) return;
      const p = (now - t0) / ms;
      if (p >= 1) return end();
      fn(Math.max(0, p));
      requestAnimationFrame(step);
    };
    step(t0);
    setTimeout(end, ms + 400);
  });
}
function place(n: HTMLElement, cx: number, cy: number, w: number, h: number, r: number) {
  Object.assign(n.style, { left: `${cx - w / 2}px`, top: `${cy - h / 2}px`, width: `${w}px`, height: `${h}px`, transform: `rotate(${r}deg)` });
}
// the capsule rides the tube path (offset-path in the CSS): a creep, one long glide, a soft stop on the air
const DOCK = 512.5; // path length to the booth collar, px
const LEN = DOCK + 76; // then on into the booth, out of sight
const at = (px: number, easing?: string, offset?: number): Keyframe => ({ offsetDistance: `${px}px`, ...(easing && { easing }), ...(offset !== undefined && { offset }) });
const UP: Keyframe[] = [at(0, "ease-in-out"), at(6, "cubic-bezier(.5,0,.3,1)", 0.053), at(DOCK - 3)];
// it touches the collar, then slides through the wall into the booth
const LAND: Keyframe[] = [at(DOCK - 3, "ease-out"), at(DOCK, "ease-in", 0.25), at(LEN)];
const DOWN: Keyframe[] = [at(DOCK - 3, "cubic-bezier(.4,0,.6,1)"), at(6, "cubic-bezier(.3,1.4,.6,1)", 0.9), at(0)];
const FADE: Keyframe[] = [{ opacity: 1 }, { opacity: 0 }];
// the air cushion shows in front of the capsule near the end of the glide
const CUSHION: Keyframe[] = [{ opacity: 0 }, { opacity: 0, offset: 0.66 }, { opacity: 1, offset: 0.84 }, { opacity: 1 }];
const PUFF: Keyframe[] = [{ opacity: 0, transform: "translateY(0)" }, { opacity: 1, transform: "translateY(-3px)", offset: 0.2 }, { opacity: 0, transform: "translateY(-11px)" }];
const TURN: Keyframe[] = [{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }];
const ROLL = 46; // the roll diameter at the end

// a fixed-size drawing that scales down to the width of its wrapper, never up
function useFit(w: number, h: number) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current!;
    const d = box.firstElementChild as HTMLElement;
    const f = () => {
      const k = Math.min(1, (box.clientWidth || w) / w);
      d.style.transform = `scale(${k})`;
      box.style.height = `${Math.ceil(h * k)}px`;
    };
    f();
    const ro = new ResizeObserver(f);
    ro.observe(box);
    return () => ro.disconnect();
  }, [w, h]);
  return ref;
}

const noIdea = () => null;

// The work order: a sheet that rolls up into a capsule and goes up the tube to Rey; a punch ticket comes back.
export function Contact({ text: t, name, email, location, tz, face, links, siteKey }: Props) {
  const [d, setD] = useState<Draft>(EMPTY);
  const [tried, setTried] = useState(false);
  const [srv, setSrv] = useState<Field | null>(null); // a field the server refused
  const [phase, setPhase] = useState<"form" | "send" | "ticket">("form");
  const [status, setStatus] = useState<Status>({ text: "" });
  const [tk, setTk] = useState<Ticket | null>(null);
  const [delivered, setDelivered] = useState(false);
  const idea = useSyncExternalStore(onIdea, getIdea, noIdea);
  const last = useSyncExternalStore(onOrder, getOrder, noIdea);

  const root = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLFormElement>(null);
  const roll = useRef<HTMLDivElement>(null);
  const cap = useRef<HTMLDivElement>(null);
  const hp = useRef<HTMLInputElement>(null);
  const ts = useRef<HTMLDivElement>(null);
  const tkH = useRef<HTMLHeadingElement>(null);
  const opened = useRef(0);
  const busy = useRef(false);
  const gone = useRef(false);
  const focusNext = useRef<"name" | "ticket" | null>(null);
  const tube = useFit(560, 620);
  const card = useFit(610, 296); // the card, then the scrollbar and the caption under it

  const sc = score(d);
  const bad = (k: Field) => (tried && !sc.ok[k]) || srv === k;
  // a line the server refused: the email gets its own error line, other fields a general one
  const err = (k: Field) => (!bad(k) ? "" : !sc.ok[k] ? sayError(k, d, t) : k === "email" ? t.errEmail : t.errServer);
  const jobs = [t.job1, t.job2, t.job3, t.job4];
  const set = (k: keyof Draft, v: string | number) => {
    setD((o) => ({ ...o, [k]: v }));
    setSrv((s) => (s === (k === "job" ? "jobType" : k) ? null : s));
  };
  const say = (text: string, mail = false) => !gone.current && setStatus({ text, mail });

  const focusField = (k: Field) => {
    const el = k === "jobType" ? root.current!.querySelector<HTMLElement>('#ct-job [tabindex="0"]') : document.getElementById(ID[k]);
    el?.focus();
  };

  // the ticket takes the place of the sheet (under the press)
  const showTicket = (o: Ticket) => {
    if (gone.current) return;
    const s = sheet.current!;
    s.style.clipPath = s.style.height = "";
    setTk(o);
    setPhase("ticket");
    say("");
    busy.current = false;
    focusNext.current = "ticket";
  };

  const resetCapsule = () => {
    const c = cap.current!;
    c.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    c.classList.remove("ct-open", "ct-full", "ct-blow");
  };

  // the sheet rolls up from the bottom (back = unrolls); the roll gets thicker at the edge
  const rollUp = (ms: number, back = false) => {
    const s = sheet.current!;
    const r = roll.current!;
    const o = root.current!.getBoundingClientRect();
    const b = s.getBoundingClientRect();
    const x = b.left - o.left + b.width / 2;
    const y = b.top - o.top;
    s.style.height = `${b.height}px`; // status text must not move the tube during the send
    r.hidden = false;
    return tween(ms, (q) => {
      const p = back ? 1 - q : q;
      const flat = lerp(b.height, ROLL / 2, ez(p));
      s.style.clipPath = `inset(-40px -40px ${b.height - flat}px -40px)`;
      place(r, x, y + flat, b.width - 8, 10 + (ROLL - 10) * Math.sqrt(p), 0);
    });
  };

  // the valve wheel turns once and the air flows (on = false: the air stops)
  const air = (on: boolean) => {
    const c = cap.current!;
    if (!on) return c.classList.remove("ct-blow");
    c.classList.add("ct-blow");
    const w = tube.current!.querySelector(".ct-vw")!;
    anim(w, TURN, 400).then(() => w.getAnimations().forEach((a) => a.cancel()));
  };
  const cushion = (kf: Keyframe[], ms: number) => cap.current!.querySelectorAll(".ct-cu").forEach((n) => anim(n, kf, ms));

  // the sleeve slides up, the roll flies to the loading door, turns upright and slides into the open capsule (back = out again)
  const load = (ms: number, back = false) => {
    const s = sheet.current!;
    const r = roll.current!;
    const o = root.current!.getBoundingClientRect();
    const b = s.getBoundingClientRect();
    const c = cap.current!.querySelector(".ct-cap")!.getBoundingClientRect();
    const sx = b.left - o.left + b.width / 2;
    const sy = b.top - o.top + ROLL / 2;
    const cxx = c.left - o.left + c.width / 2;
    const cy = c.top - o.top + c.height / 2;
    const ay = cy - c.height * 1.4;
    cap.current!.classList.add("ct-open");
    s.style.clipPath = "inset(0 0 100% 0)";
    r.hidden = false;
    return tween(ms, (q) => {
      const p = back ? 1 - q : q;
      const k = ez(Math.min(1, p / 0.75));
      const k2 = ez(Math.max(0, (p - 0.75) / 0.25));
      place(r, lerp(sx, cxx, k), lerp(lerp(sy, ay, k), cy, k2), lerp(b.width - 8, c.height * 0.75, k), lerp(ROLL, c.width * 0.5, k), 90 * k);
    });
  };

  // bring a part into view first when it is off screen (phones: the tube is below the sheet)
  const intoView = (el: Element) => {
    const r = el.getBoundingClientRect();
    if (r.top > innerHeight - 260 || r.bottom < 120) {
      el.scrollIntoView({ block: "center", behavior: "smooth" });
      return wait(500);
    }
  };

  async function send() {
    const dbg = dbgOf();
    const hold = dbg["hold-roll"] ? "roll" : dbg["hold-load"] ? "load" : null;
    const reduce = reduceMotion() && !hold;
    const ms = hold ? 0 : 1;
    const order = { type: JOBS[d.job], name: d.name.trim(), text: punchText(idea, d.message, t) };
    busy.current = true;
    setPhase("send");
    say(t.rolling);

    // the server works while the capsule travels
    const raw = { name: d.name.trim(), email: d.email.trim(), jobType: JOBS[d.job], message: d.message.trim(), idea: idea ?? "", fax: hp.current?.value ?? "", elapsed: since(opened.current), turnstile: sheet.current!.querySelector<HTMLInputElement>('[name="cf-turnstile-response"]')?.value ?? "" };
    const result: Promise<OrderResult> = Object.keys(dbg).length ? wait(400).then(() => fake(dbg)) : Promise.race([sendOrder(raw), wait(20000).then((): OrderResult => ({ ok: false, reason: "error" }))]).catch((): OrderResult => ({ ok: false, reason: "error" }));

    const c = cap.current!;
    if (!reduce) {
      await rollUp(1200 * ms);
      if (hold === "roll") return say("HOLD: ROLL");
      say(t.loading);
      if (!hold) await intoView(tube.current!);
      await load(1000 * ms);
      if (hold === "load") return say("HOLD: LOAD");
      roll.current!.hidden = true;
      c.classList.remove("ct-open"); // the lid shuts and the sleeve slides down to seal
      c.classList.add("ct-full");
      say(t.inTube);
      await wait(200);
      air(true);
      cushion(CUSHION, 1900);
      await anim(c, UP, 1900); // the capsule waits on the air cushion for the answer
    }
    const r = await result;
    (window as { turnstile?: { reset: () => void } }).turnstile?.reset(); // a token works once
    if (gone.current) return;

    if (r.ok) {
      const no = woLabel(r.no);
      if (!reduce) {
        // it touches the collar and the vent lets the air out
        anim(tube.current!.querySelector(".ct-pf")!, PUFF, 750);
        cushion(FADE, 300);
        air(false);
        await anim(c, LAND, 700);
      }
      setDelivered(true);
      setOrder(no);
      if (!reduce) await wait(600);
      const o = { ...order, no, emailSent: r.emailSent };
      await Promise.race([press(t.press, { cover: () => showTicket(o) }), wait(4400)]);
      if (busy.current) showTicket(o);
      return;
    }

    // failure: the capsule drops back, the roll comes out and the sheet unrolls with the draft kept
    if (!reduce) {
      cushion(FADE, 200);
      await anim(c, DOWN, 1200);
      air(false);
      c.classList.remove("ct-full");
      await load(800, true);
      await intoView(sheet.current!);
      c.classList.remove("ct-open");
      await rollUp(800, true);
    }
    const s = sheet.current!;
    s.style.clipPath = s.style.height = "";
    roll.current!.hidden = true;
    resetCapsule();
    busy.current = false;
    setPhase("form");
    if (r.reason === "invalid" && r.field) {
      setTried(true);
      setSrv(r.field);
      say(t.notYet);
      focusField(r.field);
    } else say(r.reason === "rate" ? t.rate : t.jammed, true);
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (busy.current) return;
    setTried(true);
    setSrv(null);
    if (sc.pts < 100) {
      say(t.notYet);
      focusField(sc.first!);
      return;
    }
    // a page change mid-send leaves the animation refs empty; the order itself still goes through
    send().catch((e) => gone.current || console.error(e));
  };

  const newOrder = () => {
    resetCapsule();
    setD(EMPTY);
    setTried(false);
    setSrv(null);
    setTk(null);
    setDelivered(false);
    setPhase("form");
    say("");
    focusNext.current = "name";
  };

  // after a phase change: focus the ticket heading, or the name on a new order
  useEffect(() => {
    const f = focusNext.current;
    focusNext.current = null;
    if (f === "ticket") tkH.current?.focus({ preventScroll: true });
    if (f === "name") document.getElementById(ID.name)?.focus();
  }, [phase]);

  // chips are a radio group: arrows move the pick
  const chipKey = (e: KeyboardEvent, i: number) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const n = (i + step + JOBS.length) % JOBS.length;
    set("job", n);
    root.current!.querySelectorAll<HTMLElement>(".ct-chip")[n]?.focus();
  };

  // live refs for the command and the debug hooks
  const live = useRef({ phase, newOrder, send });
  useLayoutEffect(() => {
    live.current = { phase, newOrder, send };
  });

  useEffect(() => {
    gone.current = false;
    opened.current = Date.now();
    // Turnstile renders by itself on the first load; after a client-side visit the script is already there
    const tsw = (window as { turnstile?: { render: (el: HTMLElement) => void } }).turnstile;
    if (tsw && ts.current && !ts.current.childElementCount) tsw.render(ts.current);
    const dbg = dbgOf();
    if (isView(dbg.theme)) document.documentElement.dataset.view = dbg.theme;
    // debug states start after the first paint
    const id0 = window.setTimeout(() => {
      if (dbg.fill || dbg.ticket || dbg["hold-roll"] || dbg["hold-load"]) setD(SAMPLE);
      if (!dbg.ticket) return;
      setDelivered(true);
      cap.current?.animate([at(LEN)], { duration: 0, fill: "forwards" }); // inside the booth, as after a send
      setOrder(woLabel(4321));
      setTk({ no: woLabel(4321), type: JOBS[SAMPLE.job], name: SAMPLE.name, text: punchText(getIdea(), SAMPLE.message, t), emailSent: !dbg.nomail });
      setPhase("ticket");
    });
    let id = 0;
    if (dbg["hold-roll"] || dbg["hold-load"]) id = window.setTimeout(() => sheet.current?.requestSubmit(), 300);
    const off = register("fill", {
      help: "fill the work order with sample values (it does not send)",
      run: () => {
        if (live.current.phase === "send") return "the order is in the tube";
        if (live.current.phase === "ticket") live.current.newOrder();
        setD(SAMPLE);
        return "order filled. press ROLL IT UP AND SEND";
      },
    });
    return () => {
      gone.current = true;
      clearTimeout(id0);
      clearTimeout(id);
      off();
    };
  }, [t]);

  const ord = fill(t.lastOrder, { no: last ?? "" });
  const cols = punch(tk?.text ?? "");
  // the roll grows like a real one: its thickness goes with the square root of the length wound on
  const wind = (e: React.UIEvent<HTMLDivElement>) => {
    const x = e.currentTarget.scrollLeft;
    e.currentTarget.parentElement!.style.setProperty("--rw", `${x <= 0 ? 0 : Math.min(34, 8 + Math.sqrt(x) * 1.2).toFixed(1)}px`);
  };
  return (
    <div className="wrap ct" ref={root}>
      <div className="ct-head">
        <div>
          <p className="cap">{t.caption}</p>
          <h1 className="h1 ct-h1">{t.title}</h1>
          <p className="ct-sub">{t.sub}</p>
        </div>
        <div className="ct-links mono">
          <span className="lbl">{t.plain}</span>
          <span className="ct-mail">
            <span className="ct-addr">{email}</span>
            <CopyEmail email={email} />
          </span>
          {links.length > 0 && (
            <span className="ct-soc">
              {links.map((l) => (
                <a key={l.url} className="bt ct-ico" href={l.url} target="_blank" rel="noopener me" aria-label={`${SOCIAL[l.kind][0]} (opens a new tab)`} title={SOCIAL[l.kind][0]}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {SOCIAL[l.kind][1]}
                  </svg>
                </a>
              ))}
            </span>
          )}
        </div>
      </div>

      <div className="ct-grid">
        <div className="ct-left">
          {/* the hero patent sheet morphs into this sheet (SEND IT TO REY) */}
          <ViewTransition name="work-order" share="morph" default="none">
          <form ref={sheet} className="pt ct-sheet" noValidate aria-labelledby="ct-wo" onSubmit={submit} hidden={phase === "ticket"}>
            <span className="tape ct-t1" aria-hidden="true" />
            <span className="tape ct-t2" aria-hidden="true" />
            <div className="ct-top">
              <div>
                <h2 className="ct-wo" id="ct-wo">
                  {t.order}
                </h2>
                <p className="lbl">{t.orderSub}</p>
              </div>
              <div className="ct-score">
                <span className="ct-num" aria-hidden="true">
                  {sc.n}
                </span>
                <span className="ct-to" aria-hidden="true">
                  → 1
                </span>
                <span className="lbl ct-state">{sc.pts === 100 ? t.ready : fill(t.complete, { n: sc.n })}</span>
              </div>
            </div>
            {idea && (
              <div className="ct-idea">
                <span className="lbl">{t.idea}</span>
                <span className="ct-idea-t">{idea}</span>
                <button className="bt sm" type="button" onClick={() => (setIdea(null), document.getElementById(ID.message)?.focus())}>
                  {t.remove}
                </button>
              </div>
            )}
            <div className="ct-row">
              <div className="ct-f">
                <Label htmlFor={ID.name}>{t.name}</Label>
                <Input id={ID.name} type="text" autoComplete="name" placeholder={t.namePh} value={d.name} onChange={(e) => set("name", e.target.value)} aria-invalid={bad("name")} aria-describedby="ct-name-err" />
                <span className="ct-err" id="ct-name-err">
                  {err("name")}
                </span>
              </div>
              <div className="ct-f">
                <Label htmlFor={ID.email}>{t.email}</Label>
                <Input id={ID.email} type="email" autoComplete="email" placeholder={t.emailPh} value={d.email} onChange={(e) => set("email", e.target.value)} aria-invalid={bad("email")} aria-describedby="ct-mail-err" />
                <span className="ct-err" id="ct-mail-err">
                  {err("email")}
                </span>
              </div>
            </div>
            <div className="ct-f">
              <p className="lbl" id="ct-job-l">
                {t.job}
              </p>
              <div className="ct-chips" id={ID.jobType} role="radiogroup" aria-labelledby="ct-job-l" aria-describedby="ct-job-err" aria-invalid={bad("jobType")}>
                {jobs.map((j, i) => (
                  <button key={i} type="button" role="radio" className="ct-chip" aria-checked={d.job === i} tabIndex={(d.job < 0 ? i === 0 : d.job === i) ? 0 : -1} onClick={() => set("job", i)} onKeyDown={(e) => chipKey(e, i)}>
                    {j}
                  </button>
                ))}
              </div>
              <span className="ct-err" id="ct-job-err">
                {err("jobType")}
              </span>
            </div>
            <div className="ct-f">
              <Label htmlFor={ID.message}>{t.message}</Label>
              <Textarea id={ID.message} rows={5} placeholder={t.messagePh} value={d.message} onChange={(e) => set("message", e.target.value)} aria-invalid={bad("message")} aria-describedby="ct-msg-err ct-count" />
              <div className="ct-under">
                <span className="ct-err" id="ct-msg-err">
                  {err("message")}
                </span>
                <span className="lbl" id="ct-count">
                  {fill(t.count, { n: sc.len, min: MIN })}
                </span>
              </div>
            </div>
            {/* spam traps: a field people never see, and Turnstile (shows only when it must ask) */}
            <div className="ct-hp" aria-hidden="true" inert>
              <Input ref={hp} name="fax" tabIndex={-1} autoComplete="off" defaultValue="" />
            </div>
            {siteKey && (
              <>
                <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="lazyOnload" />
                <div ref={ts} className="cf-turnstile ct-ts" data-sitekey={siteKey} data-appearance="interaction-only" data-size="flexible" data-theme="auto" />
              </>
            )}
            <div className="ct-send">
              <button className="bt go ct-go" type="submit" disabled={phase === "send"}>
                {t.send}
              </button>
              <span className="mono ct-status">
                <span role="status">
                  {status.text}
                  {status.mail && <span className="ct-addr"> {email}</span>}
                </span>
                {status.mail && <CopyEmail email={email} />}
              </span>
            </div>
            <div className="ct-sign lbl">
              <span>
                {t.orderedBy} <span className="ct-by">{d.name.trim() || "________"}</span>
              </span>
              <span>{t.date}</span>
              <span>{t.copies}</span>
            </div>
          </form>
          </ViewTransition>

          <div className="pt ct-tkt" hidden={phase !== "ticket"}>
            <span className="tape ct-t1" aria-hidden="true" />
            <div className="ct-top">
              <div>
                <h2 className="ct-wo" tabIndex={-1} ref={tkH}>
                  {fill(t.ticket, { no: tk?.no ?? "" })}
                </h2>
                <p className="lbl">{t.stub}</p>
              </div>
              <span className="stamp ct-rcv">{t.received}</span>
            </div>
            <div className="fitbox ct-cardbox" ref={card}>
              <div>
                <div className="ct-card">
                  {/* the whole message on one strip; the card keeps its size and the strip scrolls sideways */}
                  <div className="ct-scrw" key={tk?.no}>
                  <div className="ct-scr" tabIndex={0} role="region" aria-label={t.cardCap} onScroll={wind}>
                    <p className="sr-only">{tk?.text}</p>
                    <div className="ct-strip" aria-hidden="true" style={{ width: Math.max(COLS, cols.length) * 16 }}>
                      {cols.map((col, c) => (
                        <span key={c} className="ct-col" style={{ backgroundImage: col.rows.map((r) => `radial-gradient(circle at 8px ${46 + r * 24}px,var(--ink) 4.5px,transparent 5.5px)`).join(",") || undefined }}>
                          {col.ch}
                        </span>
                      ))}
                    </div>
                  </div>
                  {/* the strip winds onto a roll at the left edge as it scrolls, and unwinds on the way back */}
                  <i className="ct-wind" aria-hidden="true" />
                  </div>
                  <span className="ct-cardcap" aria-hidden="true">
                    {t.cardCap}
                  </span>
                </div>
                <i className="ct-corner" aria-hidden="true" />
              </div>
            </div>
            <p className="ct-phrase">{tk ? phrase(tk.type, t) : ""}</p>
            <dl className="ct-dl mono">
              <dt>{t.jobType}</dt>
              <dd>{tk?.type}</dd>
              <dt>{t.for}</dt>
              <dd>{tk?.name}</dd>
              <dt>{t.punched}</dt>
              <dd>{clip(tk?.text ?? "")}</dd>
              <dt>{t.replyTime}</dt>
              <dd>{t.reply}</dd>
            </dl>
            {tk && !tk.emailSent && <p className="mono ct-bell">{t.noBell}</p>}
            <div className="ct-send">
              <button className="bt go" type="button" onClick={newOrder}>
                {t.newOrder}
              </button>
            </div>
          </div>
        </div>

        <div className="ct-right">
          <div className="fitbox ct-tubebox" ref={tube}>
            <div className="ct-draw">
              <div className="pt ct-booth">
                <p className="lbl">{t.booth}</p>
                <p className="ct-rey">{name}</p>
                <p className="ct-on mono">
                  <i className={cx("lamp", delivered && "on ct-blink")} aria-hidden="true" />
                  <span>
                    <Clock tz={tz} />
                    <br />
                    {location.toUpperCase()}
                  </span>
                </p>
                <p className="lbl ct-last">{last ? ord : t.lastNone}</p>
                <div className="ct-inbox" aria-hidden="true" />
                {face && <Image className="ct-face" src={face} alt={fill(t.face, { name })} width={184} height={224} sizes="92px" />}
                <span className="stamp ct-dlv" hidden={!delivered}>
                  {t.delivered}
                </span>
              </div>
              {/* glass tube, air marks, the lower glass, the air inlet */}
              <svg className="ct-lay" viewBox="0 0 560 620" aria-hidden="true" style={{ zIndex: 1 }}>
                <path className="ct-po" d="M71 490 L71 215 A64 64 0 0 1 135 151 L238 151" /><path className="ct-pi" d="M71 490 L71 215 A64 64 0 0 1 135 151 L238 151" /><path className="ct-pw1" d="M71 490 L71 215 A64 64 0 0 1 135 151 L238 151" /><path className="ct-pw2" d="M71 490 L71 215 A64 64 0 0 1 135 151 L238 151" />
                <path className="ct-hl" d="M61 490 L61 215 A74 74 0 0 1 135 141 L238 141" />
                <g className="ct-airs">
                  <path d="M65 580 L65 215 A70 70 0 0 1 135 145 L236 145" />
                  <path d="M77 580 L77 215 A58 58 0 0 1 135 157 L236 157" />
                </g>
                <path className="ct-po" d="M71 490 L71 586" /><path className="ct-pi" d="M71 490 L71 586" /><path className="ct-pw1" d="M71 490 L71 586" /><path className="ct-pw2" d="M71 490 L71 586" />
                <rect className="ct-fl" x="48" y="584" width="46" height="10" />
                <rect className="ct-gk" x="48" y="584" width="46" height="3" />
                <rect className="ct-fl" x="88" y="569" width="79" height="10" />
                <polygon className="ct-fd" points="140,574 147.5,576.5 147.5,571.5" />
                <polygon className="ct-fd" points="153,574 160.5,576.5 160.5,571.5" />
              </svg>
              <div className="ct-capw" ref={cap} aria-hidden="true">
                {[25, 30, 35].map((x) => (
                  <i key={x} className="ct-cu" style={{ left: x }} />
                ))}
                <i className="ct-cap" />
                <i className="ct-cw" />
                <i className="ct-cr" style={{ left: -18 }} />
                <i className="ct-cr" style={{ left: 7 }} />
                <i className="ct-lid" />
              </div>
              {/* collars, the docking collar and its vent, the glass sleeve, the valve wheel */}
              <svg className="ct-lay" viewBox="0 0 560 620" aria-hidden="true" style={{ zIndex: 4 }}>
                <rect className="ct-fl" x="49" y="222" width="44" height="12" />
                <rect className="ct-gk" x="49" y="226.5" width="44" height="3" />
                <rect className="ct-fl" x="142" y="129" width="12" height="44" />
                <rect className="ct-gk" x="146.5" y="129" width="3" height="44" />
                <rect className="ct-fl" x="49" y="354" width="44" height="12" />
                <rect className="ct-gk" x="49" y="358.5" width="44" height="3" />
                <rect className="ct-fl" x="236" y="127" width="14" height="48" />
                <rect className="ct-gk" x="241.5" y="127" width="3" height="48" />
                <rect className="ct-fl" x="240" y="119" width="6" height="8" />
                <g className="ct-pf">
                  <path className="ct-ln" d="M243 114 L243 106 M238 115 L234 108 M248 115 L252 108" />
                </g>
                <g className="ct-sv">
                  <rect className="ct-gs" x="50" y="496" width="42" height="90" rx="3" />
                  <rect className="ct-gk" x="50" y="496" width="42" height="6" />
                  <rect className="ct-gk" x="50" y="580" width="42" height="6" />
                  <rect className="ct-ln" x="50" y="496" width="42" height="90" rx="3" />
                  <path className="ct-l1" d="M58 510 L58 572" />
                  <rect className="ct-fi" x="44" y="536" width="6" height="10" />
                  <rect className="ct-fi" x="92" y="536" width="6" height="10" />
                </g>
                <g transform="translate(182 574)">
                  <g className="ct-vw">
                    <circle className="ct-wh" r="15" />
                    <path className="ct-ln" d="M-15 0 L15 0 M0 -15 L0 15" />
                    <circle className="ct-fi" r="4" />
                  </g>
                </g>
              </svg>
              <span className="co" style={{ left: 104, top: 290 }}>
                <b>70</b>
                {t.tube}
              </span>
              <span className="co" style={{ left: 130, top: 500 }}>
                <b>71</b>
                {t.door}
              </span>
              <span className="co" style={{ left: 300, top: 300 }}>
                <b>72</b>
                {t.booth}
              </span>
              <span className="co" style={{ left: 208, top: 561 }}>
                <b>73</b>
                {t.valve}
              </span>
              <p className="lbl ct-note" style={{ left: 300, top: 350 }}>
                {t.note.split("|").map((l, i) => (
                  <span key={i}>{l.trim()}</span>
                ))}
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="pt ct-roll" ref={roll} aria-hidden="true" hidden />
    </div>
  );
}
