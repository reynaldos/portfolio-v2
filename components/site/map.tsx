"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Dialog as D } from "radix-ui";
import { ROOM_SIZE, roomArt, type RoomId } from "@/components/site/plan-art";
import { useFit } from "@/components/site/use-fit";
import { fill, type MachineText } from "@/lib/machine/text";
import { register } from "@/lib/prompt";
import { reduceMotion } from "@/lib/view";
import "./map.css";

const W = 1100, H = 620;
const POS: Record<RoomId, { x: number; y: number; href: string }> = {
  rec: { x: 20, y: 20, href: "" },
  int: { x: 20, y: 190, href: "/contact" },
  booth: { x: 330, y: 20, href: "/about" },
  hall: { x: 290, y: 240, href: "/" },
  wh: { x: 800, y: 20, href: "/work" },
  dock: { x: 800, y: 400, href: "#dock" },
};
// door gaps over the walls, stairs between rooms (prototype plan)
const DOORS = [[236, 422, 6, 38], [288, 422, 6, 38], [736, 422, 6, 38], [798, 422, 6, 38], [100, 146, 40, 6], [100, 188, 40, 6], [460, 156, 40, 6], [460, 238, 40, 6], [920, 346, 40, 6], [920, 398, 40, 6]];
const STAIRS = [[100, 152, 40, 36], [460, 162, 40, 76], [920, 352, 40, 46]];
const box = ([x, y, w, h]: number[]) => ({ left: x, top: y, width: w, height: h });

const roomOf = (path: string): RoomId | null =>
  path === "/" ? "hall" : path === "/work" || path.startsWith("/work/") ? "wh" : path === "/about" ? "booth" : path === "/contact" ? "int" : null;

// the plan scales down to its column (mounted only while the map is open)
function Fit({ children }: { children: React.ReactNode }) {
  const ref = useFit(W, H);
  return (
    <div ref={ref} className="pl-fit">
      {children}
    </div>
  );
}

// any part of the site opens the map with this
export const openMap = () => dispatchEvent(new Event("rs-map"));

type Props = { text: MachineText["map"]; count: number; name: string; resume: string | null };

// The floor plan: each page is a room. Point at a room to light it, GO zooms into it, then the page changes.
export function PlantMap({ text: t, count, name, resume }: Props) {
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState<RoomId>("hall");
  const [cam, setCam] = useState("");
  const els = useRef<Partial<Record<RoomId, HTMLButtonElement | null>>>({});
  const touch = useRef(false);
  const armed = useRef<RoomId | null>(null);
  const busy = useRef(false);
  const prev = useRef<HTMLElement | null>(null);
  const cur = roomOf(path);

  const rooms = useMemo(() => {
    const all: { id: RoomId; page: string; name: string; line: string }[] = [
      { id: "rec", page: t.recPage, name: t.recName, line: t.recLine },
      { id: "int", page: t.intPage, name: t.intName, line: t.intLine },
      { id: "booth", page: t.boothPage, name: t.boothName, line: fill(t.boothLine, { name }) },
      { id: "hall", page: t.hallPage, name: t.hallName, line: t.hallLine },
      { id: "wh", page: t.whPage, name: t.whName, line: fill(t.whLine, { n: count }) },
      { id: "dock", page: t.dockPage, name: t.dockName, line: t.dockLine },
    ];
    return all.filter((r) => r.id !== "rec" || resume).map((r) => ({ ...r, ...POS[r.id], ...ROOM_SIZE[r.id], art: roomArt(r.id, count) }));
  }, [t, name, count, resume]);
  const pv = rooms.find((r) => r.id === sel) ?? rooms[0];

  useEffect(() => {
    const show = () => {
      prev.current = document.activeElement as HTMLElement | null;
      setSel(cur ?? "hall");
      setOpen(true);
    };
    addEventListener("rs-map", show);
    const off = ["map", "plant"].map((n) => register(n, { help: "open the floor plan", run: () => (show(), "floor plan") }));
    return () => {
      removeEventListener("rs-map", show);
      off.forEach((f) => f());
    };
  }, [cur]);

  const close = (o: boolean) => {
    setOpen(o);
    if (o) return;
    setCam("");
    busy.current = false;
    armed.current = null;
  };

  const go = (id: RoomId) => {
    if (id === "rec") return void window.open(resume!, "_blank", "noopener");
    if (id === "dock") return void requestAnimationFrame(() => document.getElementById("dock")?.scrollIntoView({ behavior: reduceMotion() ? "instant" : "smooth" }));
    router.push(POS[id].href);
  };

  // the camera move: the room fills the plan, then the page changes
  const move = (id: RoomId) => {
    if (busy.current) return;
    busy.current = true;
    const fin = () => {
      close(false);
      go(id);
    };
    if (reduceMotion()) return fin();
    const r = rooms.find((x) => x.id === id)!;
    const k = Math.min(W / r.w, H / r.h) * 0.92;
    setCam(`translate(${W / 2 - k * (r.x + r.w / 2)}px,${H / 2 - k * (r.y + r.h / 2)}px) scale(${k})`);
    setTimeout(fin, 520);
  };

  // touch: the first tap shows the preview, the second moves
  const click = (id: RoomId) => {
    if (touch.current && armed.current !== id) {
      setSel(id);
      armed.current = id;
    } else move(id);
    touch.current = false;
  };

  return (
    <D.Root open={open} onOpenChange={close}>
      <D.Portal>
        <D.Content
          className={`pl sheetbg${cam ? " pl-moving" : ""}`}
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            els.current[cur ?? "hall"]?.focus({ preventScroll: true });
          }}
          // focus goes back to what opened the map (MAP button, prompt, 404 button)
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            // from the phone menu the opener is gone: focus MENU
            const to = prev.current?.isConnected ? prev.current : document.querySelector<HTMLElement>("#top .ph-only");
            to?.focus({ preventScroll: true });
          }}
        >
          <div className="wrap pl-in">
            <div className="pl-hd">
              <div>
                <p className="lbl">{t.caption}</p>
                <D.Title className="h1">{t.title}</D.Title>
                <p className="pl-sub">{t.sub}</p>
              </div>
              <D.Close className="bt">{t.close}</D.Close>
            </div>
            <div className="pl-body">
              <div className="pl-col">
                <Fit>
                  <div className="pl-plan" style={{ width: W, height: H }}>
                    <div className="pl-cam" style={{ transform: cam || undefined }}>
                      {rooms.map((r) => (
                        <button
                          key={r.id}
                          ref={(el) => void (els.current[r.id] = el)}
                          type="button"
                          className={`pl-rm${r.id === cur ? " pl-on" : ""}${r.id === sel ? " pl-lit" : ""}`}
                          style={box([r.x, r.y, r.w, r.h])}
                          aria-label={`${r.page.toLowerCase()} page, ${r.name.toLowerCase()}`}
                          aria-current={r.id === cur ? "location" : undefined}
                          onPointerDown={(e) => void (touch.current = e.pointerType === "touch")}
                          onPointerEnter={(e) => e.pointerType !== "touch" && setSel(r.id)}
                          onFocus={() => setSel(r.id)}
                          onClick={() => click(r.id)}
                        >
                          <svg className="ft-art pa" viewBox={`0 0 ${r.w} ${r.h}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: r.art }} />
                          <i className="pl-lt" aria-hidden="true" />
                          <span className="pl-rl" aria-hidden="true">
                            <span className="stn">{r.page}</span>
                            <span className="lbl">{r.name}</span>
                          </span>
                          <span className="pl-here" aria-hidden="true">
                            {t.here}
                          </span>
                        </button>
                      ))}
                      {DOORS.map((d, i) => (
                        <i key={i} className="pl-door" style={box(d)} />
                      ))}
                      {STAIRS.map((d, i) => (
                        <i key={i} className="pl-door pl-st" style={box(d)} />
                      ))}
                      <i className="pl-belt" style={box([120, 433, 820, 16])} />
                    </div>
                  </div>
                </Fit>
                <p className="lbl pl-lg">
                  <i className="pl-lt" aria-hidden="true" />
                  {t.legend}
                </p>
              </div>
              <div className="pl-pv pt" aria-live="polite">
                <span className="tape" aria-hidden="true" />
                <h3 className="h2">{pv.page}</h3>
                <p className="lbl">{pv.name}</p>
                <p className="pl-d">{pv.line}</p>
                <svg className="pl-mini ft-art pa" viewBox={`0 0 ${pv.w} ${pv.h}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: pv.art }} />
                <button type="button" className="bt go" onClick={() => move(pv.id)}>
                  {t.go}
                </button>
              </div>
            </div>
            <div className="pl-list" role="group" aria-label={t.rooms}>
              {rooms.map((r) => (
                <button key={r.id} type="button" className="bt sm" aria-pressed={r.id === sel} onClick={() => setSel(r.id)} onFocus={() => setSel(r.id)}>
                  {r.page} · {r.name}
                </button>
              ))}
            </div>
            <p className="lbl pl-hint">{t.hint}</p>
          </div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
