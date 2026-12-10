import { c, ch, g, l, p, r, rep } from "@/lib/machine/line-draw";

// Room sketches for the floor-plan map: inner SVG markup in room pixels. One main object for each room; classes only, so each view repaints them.
export type RoomId = "hall" | "wh" | "booth" | "int" | "dock" | "rec";
export const ROOM_SIZE: Record<RoomId, { w: number; h: number }> = {
  rec: { w: 220, h: 130 },
  int: { w: 220, h: 300 },
  booth: { w: 300, h: 140 },
  hall: { w: 450, h: 250 },
  wh: { w: 280, h: 330 },
  dock: { w: 280, h: 200 },
};

const tx = (x: number, y: number, s: string) => `<text x="${x}" y="${y}" class="pa-t" text-anchor="middle">${s}</text>`;
const RX = (n: number) => ` rx="${n}"`;
// the plan belt, drawn in the room too: the map puts its own belt on top, the preview has only this one
const belt = (x: number, y: number, w: number) => r(x, y, w, 14, "fb", RX(7)) + l(x + 8, y + 7, x + w - 8, y + 7, "sl");
// the dashed box that is open for the visitor
const yours = (x: number, y: number, w: number, h: number) => r(x, y, w, h, "pa-sp ds") + p(`M${x + w / 2 - 6} ${y + h / 2}h12m-6 -6v12`, "pa-sp");

// ---- HOME: the seven stations as silhouettes; each is drawn from the belt top (0, 0) of its place
const PORTAL = "M-30 0V-60H30V0H24V-52H-24V0Z";
const STATIONS: [string, string][] = [
  ["HOPPER", p("M-25 -38V0M25 -38V0", "ln") + p("M-30 -60H30V-44L12 -26H-12L-30 -44Z", "fl")],
  ["X-RAY", ch(-30, -60, 60, 60, "fl", 4) + r(-18, -24, 36, 24, "fb")],
  ["PRESS", p(PORTAL, "fl") + l(0, -52, 0, -36, "ln") + ch(-17, -36, 34, 16, "fl", 3)],
  ["ARM", p(PORTAL, "fl") + r(-24, -34, 48, 5, "fl") + p("M-5 -29h10l-5 11Z", "fi")],
  ["GATE", p(PORTAL, "fl") + [-12, 0, 12].map((x, i) => c(x, -38, 4, i < 2 ? "pa-ok" : "lm")).join("")],
  ["SHIP", p(PORTAL, "fl") + r(-14, -20, 28, 20, "fb") + l(-14, -13, 14, -13, "l1") + r(-11, -36, 22, 7, "fl") + l(0, -29, 0, -22, "ln")],
  ["TRAY", [-9, 8].map((a) => r(-18, -46, 36, 40, "fb th", ` transform="rotate(${a} 0 -6)"`)).join("") + ch(-30, -24, 60, 24, "fl", 3)],
];
const hall = () => STATIONS.map((s, i) => g(`translate(${30 + i * 65},194)`, s[1]) + tx(30 + i * 65, 124, s[0])).join("") + belt(-10, 195, 470);

// ---- WORK: the rack; one numbered crate for each project, then the bay that is open for the visitor
function wh(n: number) {
  const k = Math.max(0, Math.min(n, 8));
  const bays = rep(k + 1, (i) => {
    const x = 31 + 79 * (i % 3);
    const y = 82 + 74 * Math.floor(i / 3);
    return i < k ? r(x, y, 60, 40, "fl") + l(x, y + 9, x + 60, y + 9, "l1") + tx(x + 30, y + 28, `0${i + 1}`) : yours(x, y, 60, 40);
  });
  return [14, 263].map((x) => r(x, 54, 3, 230, "fi")).join("") + [122, 196, 270].map((y) => r(14, y, 252, 3, "fi")).join("") + l(8, 284, 272, 284, "l1") + bays;
}

// ---- ABOUT: the portrait and three gauges
function booth() {
  const face = r(16, 54, 58, 74, "fb") + c(45, 82, 9, "fl") + p("M27 128V112Q27 97 45 97Q63 97 63 112V128", "fl");
  const gauge = (a: number, i: number) => g(`translate(${120 + i * 58},90)`, c(0, 0, 22, "fl") + rep(5, (j) => p("M0 -19V-15", "l1", ` transform="rotate(${-90 + j * 45})"`)) + p("M0 0V-14", "ln", ` transform="rotate(${a})"`) + c(0, 0, 3, "fs th"));
  return face + [-50, 15, 65].map(gauge).join("");
}

// ---- CONTACT: the work order and the glass tube with one capsule
function intake() {
  const order = r(14, 58, 104, 132, "fl") + l(24, 72, 66, 72, "pa-sp") + r(24, 84, 84, 12, "gl") + r(24, 104, 84, 12, "gl") + r(24, 124, 84, 30, "gl") + r(24, 164, 44, 14, "fs");
  const tube = p("M150 190V110A34 34 0 0 1 184 76H230V90H184A20 20 0 0 0 164 110V190Z", "gl") + r(146, 146, 22, 5, "fl th") + r(194, 72, 5, 22, "fl th") + r(145, 190, 24, 4, "fi") + r(153, 118, 8, 18, "fs th", RX(4));
  return order + tube + belt(100, 245, 140);
}

// ---- FOOTER: a chute from the plan belt down to two crates; the box truck has its rear to them
function dock() {
  const chute = r(0, -4, 120, 8, "fl", `${RX(4)} transform="translate(136,40) rotate(35)"`);
  const truck = r(66, 98, 130, 56, "fl") + l(188, 102, 188, 150, "l1") + p("M66 154H20V134L36 129L44 112H66Z", "fl") + p("M47 117H60V129H41Z", "gl") + [40, 150, 174].map((x) => c(x, 160, 9, "fb") + c(x, 160, 2.5, "fi")).join("");
  return chute + belt(-20, 33, 160) + truck + r(214, 140, 44, 30, "fl") + r(227, 149, 18, 10, "l1") + yours(214, 110, 44, 30) + l(8, 170, 272, 170, "l1");
}

// ---- RESUME: a cabinet and the folder with the one file
const rec = () => r(14, 50, 84, 74, "fl") + rep(3, (i) => r(18, 54 + i * 23, 76, 20, "l1") + l(46, 64 + i * 23, 66, 64 + i * 23, "ln")) + p("M120 100V56l3 -5h24l3 5H204V100Z", "fl") + p("M118 100L122 68H210L206 100Z", "fl") + tx(164, 88, "RESUME.PDF");

const ART: Record<RoomId, (n: number) => string> = { hall, wh, booth, int: intake, dock, rec };
// n = the number of published projects (the rack shows 8 at most)
export const roomArt = (id: RoomId, n: number) => ART[id](n);
