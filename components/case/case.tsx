"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, ViewTransition } from "react";
import type { MachineText } from "@/lib/machine/text";
import { register } from "@/lib/prompt";
import { reduceMotion } from "@/lib/view";
import "./case.css";
import { BELT } from "@/components/site/belt";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";

type Text = MachineText["case"];
export type Slide = { src: string; alt: string; label: string };
type HeroProps = { slug: string; cover: string; slides: Slide[]; live: string; visit: string | null; prev: string | null; next: string | null; text: Text };

const noSub = () => () => {};

// The case study window: the project's media, one at a time. Also the prompt commands of the page.
export function CaseHero({ slug, cover, slides, live, visit, prev, next, text }: HeroProps) {
  const router = useRouter();
  const reel = useRef<HTMLDivElement>(null);
  const step = (d: number) => reel.current?.scrollBy({ left: d * reel.current.clientWidth });

  useEffect(() => {
    const go = (to: string | null) => (to ? (router.push(`/work/${to}`, { transitionTypes: BELT }), `opening ${to}`) : "no other project yet");
    const off = [
      register("next", { help: "the next project", run: () => go(next) }),
      register("prev", { help: "the previous project", run: () => go(prev) }),
      register("visit", {
        help: "open the live project in a new tab",
        run: () => (visit ? (open(visit, "_blank", "noopener"), `opening ${live}`) : "this project has no live link"),
      }),
    ];
    return () => off.forEach((f) => f());
  }, [router, next, prev, visit, live]);

  const many = slides.length > 1;
  return (
    <div className="cs-hero">
      {/* a keyboard can scroll the strip */}
      <div ref={reel} className="cs-reel" tabIndex={many ? 0 : undefined} role="group" aria-label={text.plates}>
        {slides.map((s, i) => (
          // the work page's table cover zooms into the first frame
          <Plate key={i} {...s} text={text} vt={i ? undefined : `cover-${slug}`} poster={cover} />
        ))}
      </div>
      {many && (
        <div className="cs-reel-nav">
          <span className="lbl">
            {text.plates} · {slides.length}
          </span>
          <button type="button" className="bt sm" onClick={() => step(-1)}>
            {text.platePrev}
          </button>
          <button type="button" className="bt sm" onClick={() => step(1)}>
            {text.plateNext}
          </button>
        </div>
      )}
    </div>
  );
}

// One plate: an image or a loop in a fixed frame (no layout shift) with its caption. An image opens large.
// vt marks the first frame of the page: it loads first and takes the cover zoom.
export function Plate({ src, alt, label, text, vt, poster }: Slide & { text: Text; vt?: string; poster?: string }) {
  const loop = /\.(mp4|webm)$/i.test(src);
  const media = loop ? (
    <Loop src={src} alt={alt} text={text} poster={poster} />
  ) : (
    <DialogTrigger className="cs-frame" aria-label={`${text.enlarge}: ${alt || label}`}>
      <Image src={src} alt={alt} fill sizes={vt ? "(max-width: 900px) 100vw, 960px" : "(max-width: 720px) 100vw, 640px"} loading={vt ? "eager" : undefined} fetchPriority={vt ? "high" : undefined} />
    </DialogTrigger>
  );
  const frame = vt ? (
    <ViewTransition name={vt} share="zoom" default="none">
      {media}
    </ViewTransition>
  ) : (
    media
  );
  return (
    <figure className="cs-plate">
      {loop ? (
        frame
      ) : (
        <Dialog>
          {frame}
          <DialogContent title={label} className="cs-zoom">
            <Image src={src} alt={alt} width={1280} height={800} sizes="(max-width: 1232px) 100vw, 1200px" />
            {alt && <p className="cap">{alt}</p>}
          </DialogContent>
        </Dialog>
      )}
      <figcaption className="cap">
        <b>{label}</b>
        {alt && ` — ${alt}`}
      </figcaption>
    </figure>
  );
}

// only one loop plays at a time
let nowPlaying: HTMLVideoElement | null = null;

// A loop (mp4 / webm): plays muted while most of it is on screen, pauses off screen; the button pauses and plays. Reduced motion starts paused.
function Loop({ src, alt, text, poster }: { src: string; alt: string; text: Text; poster?: string }) {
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
    const io = new IntersectionObserver(([x]) => (x.isIntersecting ? el.play().catch(() => {}) : el.pause()), { threshold: 0.6 });
    io.observe(el);
    return () => {
      io.disconnect();
      el.pause();
    };
  }, [want]);
  return (
    <div className="cs-loop cs-frame">
      <video
        ref={v}
        src={src}
        poster={poster}
        aria-label={alt}
        muted
        loop
        playsInline
        preload="metadata"
        onClick={toggle}
        onPlay={(e) => {
          if (nowPlaying !== e.currentTarget) nowPlaying?.pause();
          nowPlaying = e.currentTarget;
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
      />
      <button type="button" className="bt sm" aria-label={alt ? `${playing ? text.pause : text.play}: ${alt}` : undefined} onClick={toggle}>
        {playing ? text.pause : text.play}
      </button>
    </div>
  );
}
