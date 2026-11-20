import type { MachineText } from "./text";
import { TAU } from "./math";
import { ARML, BKP, BR, FRP, GS, GTX, GU, LT, NTG, PER, PIV, SLOT, STX, tagX, WT, XB0, XB1, XT } from "./line-pose";

// SVG string builders for the line, in world units (x = 0 is the sheet centre at that station). Built once per mount.

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const K = (n: string) => ` data-k="${n}"`;
const D = (n: number) => ` data-d="${n}"`;
const HAT = ' fill="url(#vc-hat)"';
export const r = (x: number, y: number, w: number, h: number, c: string, e = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${c}"${e}/>`;
export function ch(x: number, y: number, w: number, h: number, c: string, k = 4, e = "") {
  return `<path d="M${x + k} ${y}H${x + w - k}L${x + w} ${y + k}V${y + h - k}L${x + w - k} ${y + h}H${x + k}L${x} ${y + h - k}V${y + k}Z" class="${c}"${e}/>`;
}
export const c = (x: number, y: number, rr: number, cl: string, e = "") => `<circle cx="${x}" cy="${y}" r="${rr}" class="${cl}"${e}/>`;
export const l = (x1: number | string, y1: number | string, x2: number | string, y2: number | string, cl: string, e = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cl}"${e}/>`;
export const p = (d: string, cl: string, e = "") => `<path d="${d}" class="${cl}"${e}/>`;
export const t = (x: number | string, y: number, s: string, cl: string, e = "") => `<text x="${x}" y="${y}" class="vc-tx ${cl}"${e}>${esc(s)}</text>`;
export const g = (tr: string, s: string, e = "") => `<g${tr ? ` transform="${tr}"` : ""}${e}>${s}</g>`;
const bolts = (pts: number[][]) => pts.map((q) => c(q[0], q[1], 2.6, "vc-bolt")).join("");
export const rep = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join("");
// a post that stands on the floor, with a foot plate
const post = (x: number, top: number, w: number) => r(x, top, w, 100 - top, "vc-o") + l(x + w / 2, top + 8, x + w / 2, 92, "vc-d") + ch(x - 7, 98, w + 14, 6, "vc-r", 2);
const spokes = (rr: number, n: number, cl: string) => rep(n, (i) => l(0, 0, (rr * Math.sin((i * TAU) / n)).toFixed(1), (-rr * Math.cos((i * TAU) / n)).toFixed(1), cl));
const plate = (x: number, y: number, s: string, cl: string, e = "") => (s ? t(x, y, s, cl, e) : "");

// gears: n teeth, module 1.5
function gearP(n: number) {
  const w = TAU / n;
  const pr = 1.5 * n;
  let d = "";
  for (let j = 0; j < n; j++)
    [
      [-0.3, -2.6],
      [-0.13, 2.2],
      [0.13, 2.2],
      [0.3, -2.6],
    ].forEach((q, i) => {
      const a = (j + q[0]) * w;
      const rr = pr + q[1];
      d += `${j || i ? "L" : "M"}${(rr * Math.cos(a)).toFixed(1)} ${(rr * Math.sin(a)).toFixed(1)}`;
    });
  return p(`${d}Z`, "vc-gr") + c(0, 0, pr * 0.42, "vc-r") + l(pr * 0.2, 0, pr * 0.62, 0, "vc-i") + c(0, 0, 2.4, "vc-k");
}
// the drive unit: a housing with a hinge and three gears; each housing's door is drawn on its own, so one can react alone
const DP = "M-72 14H46L50 18V65L46 69H-72L-76 65V18Z";
const SLOT2 = "M-52 18H-28V27H-52Z";
function gearUnit() {
  return (
    ch(-76, 14, 126, 55, "vc-o", 4) +
    r(-70, 19, 114, 45, "vc-c", HAT) +
    GU.map((q, i) => g(`translate(${q[0]},41.5)`, g("", gearP(q[1]), K(`gq${i}`)))).join("") +
    [20, 53].map((y) => r(-81, y, 6, 12, "vc-r") + l(-78, y - 2, -78, y + 14, "vc-i")).join("")
  );
}
// a door with a handle, a latch and a slot that shows the big gear turning; the inside face shows past 90°
export function doorG(tx: MachineText) {
  const front = g(
    "",
    p(DP + SLOT2, "vc-r vc-door", ' fill-rule="evenodd"') +
      p(SLOT2, "vc-i") +
      rep(4, (i) => l(-60 + i * 10, 34, -60 + i * 10, 54, "vc-i")) +
      t(-18, 62, tx.parts.drive, "vc-td vc-sm") +
      ch(34, 27, 9, 26, "vc-o", 2) +
      r(40, 37, 8, 6, "vc-r") +
      bolts([
        [-68, 20],
        [-68, 63],
        [26, 20],
        [26, 63],
      ]),
  );
  return g("", g("", front + g("", p(DP, "vc-c vc-door", HAT), ' style="display:none"')), ' style="display:none"');
}

type Part = { back: string; front: string; sheets?: string };

function hopper(tx: MachineText): Part {
  const back =
    post(-216, -384, 14) +
    post(202, -384, 14) +
    p("M-184 -378H184V-292L170 -260H-170L-184 -292Z", "vc-o") +
    p("M-198 -378H-184V-292L-170 -260H-184L-198 -294Z", "vc-c", HAT) +
    p("M198 -378H184V-292L170 -260H184L198 -294Z", "vc-c", HAT) +
    ch(-210, -388, 420, 12, "vc-r", 3) +
    bolts([
      [-196, -382],
      [-60, -382],
      [60, -382],
      [196, -382],
    ]) +
    plate(-170, -350, tx.stations[0].plate, "vc-td vc-sm") +
    g("", "", K("stack")) +
    [-128, 128].map((x, i) => g(`translate(${x},-251)`, g("", c(0, 0, 7, "vc-r") + l(0, 0, 0, -6, "vc-i"), K(`fr${i}`)))).join("");
  return { back, front: "" };
}

function xrayPart(tx: MachineText): Part {
  const back = post(-208, -10, 14) + post(194, -10, 14) + ch(-200, -372, 400, 362, "vc-o", 6) + rep(14, (i) => l(-180 + i * 26, -228, -180 + i * 26, -12, "vc-d")) + rep(8, (i) => l(-190, -220 + i * 28, 190, -220 + i * 28, "vc-d"));
  const rows = tx.xray
    .map((s, i) => {
      const y = -320 + i * 22;
      return g("", t(-138, y, s, "vc-xt") + t(138, y, "· · ·", "vc-xt", ` text-anchor="end"${K(`xs${i}`)}`) + r(-138, y + 6, 276, 2, "vc-xtr") + r(-138, y + 6, 0, 2, "vc-xb", K(`xb${i}`)), K(`xr${i}`));
    })
    .join("");
  const front =
    p("M-212 -384H212V-6H-212Z M-182 -234V-10H182V-234Z", "vc-o", ' fill-rule="evenodd"') +
    r(-212, -234, 30, 224, "vc-c", HAT) +
    r(182, -234, 30, 224, "vc-c", HAT) +
    r(-182, -234, 364, 224, "vc-xr", `${K("xG")} opacity=".14"`) +
    g("", r(-7, -234, 14, 224, "vc-xbm") + l(0, -234, 0, -10, "vc-xbl"), K("xB")) +
    r(-182, -234, 364, 224, "vc-w") +
    ch(-162, -376, 324, 128, "vc-r", 5) +
    r(-152, -368, 304, 112, "vc-xr") +
    plate(-138, -346, tx.stations[1].plate, "vc-xt vc-xh") +
    t(138, -346, "", "vc-xt vc-xh", ` text-anchor="end"${K("xP")}`) +
    rows +
    `<polyline class="vc-xl"${K("xTr")}/>` +
    rep(11, (i) => {
      const y = -370 + i * 10;
      return l(-206, y, -170, y, "vc-i") + l(170, y, 206, y, "vc-i");
    }) +
    bolts([
      [-202, -244],
      [202, -244],
      [-202, -16],
      [202, -16],
      [-202, -122],
      [202, -122],
    ]);
  return { back, front };
}

function press(tx: MachineText): Part {
  const back =
    l(291, 84, 264, -300, "vc-vb", K("vb0")) +
    l(309, 84, 286, -300, "vc-vb", K("vb1")) +
    ch(272, 68, 56, 32, "vc-o", 5) +
    rep(5, (i) => l(280 + i * 10, 72, 280 + i * 10, 96, "vc-d")) +
    c(300, 84, 9, "vc-r") +
    ch(268, 98, 64, 6, "vc-r", 2) +
    post(-212, -312, 20) +
    post(192, -312, 20) +
    ch(-230, -342, 460, 32, "vc-r", 6) +
    bolts([
      [-216, -326],
      [-120, -326],
      [120, -326],
      [216, -326],
    ]) +
    plate(0, -322, tx.stations[2].plate, "vc-tt vc-sm") +
    ch(212, -322, 86, 40, "vc-o", 5) +
    ch(-220, -238, 38, 32, "vc-r", 4) +
    ch(182, -238, 38, 32, "vc-r", 4) +
    bolts([
      [-212, -230],
      [-190, -214],
      [190, -230],
      [212, -214],
    ]) +
    l(-200, -222, 240, -222, "vc-sh") +
    l(258, -238, 258, -110, "vc-i") +
    l(292, -238, 292, -110, "vc-i") +
    g("", ch(238, -240, 16, 36, "vc-r", 3) + rep(6, (i) => l(240, 0, 252, 0, "vc-i", K(`pt${i}`))), K("pin")) +
    g("translate(0,0)", r(256, -112, 8, 106, "vc-r") + rep(13, (i) => l(250, -106 + i * 8, 256, -106 + i * 8, "vc-i")) + ch(262, -10, 26, 20, "vc-o", 3) + c(275, 0, 3, "vc-k"), K("ram")) +
    g("translate(275,-300)", g("", c(0, 0, 58, "vc-o") + c(0, 0, 47, "vc-i") + spokes(47, 6, "vc-sp6") + c(0, 0, 13, "vc-r") + c(0, -38, 6, "vc-r") + c(0, 0, 3, "vc-k"), K("fw"))) +
    l(0, 0, 0, 0, "vc-rodO", K("rodO")) +
    l(0, 0, 0, 0, "vc-rodI", K("rodI"));
  const lid =
    ch(-178, 0, 356, 218, "vc-o", 6) +
    r(-170, 8, 340, 202, "vc-i") +
    [-96, 96].map((x) => r(x - 6, 8, 12, 202, "vc-r")).join("") +
    r(-170, 104, 340, 10, "vc-r") +
    ch(-44, 78, 88, 40, "vc-r", 4) +
    t(0, 103, tx.parts.die, "vc-tt") +
    ch(-34, 196, 68, 14, "vc-o", 4) +
    bolts([
      [-166, 14],
      [166, 14],
      [-166, 204],
      [166, 204],
      [-96, 109],
      [96, 109],
    ]);
  const ticks = [-1, 1]
    .map((sx) =>
      rep(3, (i) => {
        const a = ((-40 + i * 40) * Math.PI) / 180;
        const x = sx * 190;
        const y = -12;
        return l(x + sx * 6 * Math.cos(a), y + 6 * Math.sin(a), x + sx * 18 * Math.cos(a), y + 18 * Math.sin(a), "vc-tk");
      }),
    )
    .join("");
  const front =
    g("translate(0,-222)", g("", lid, K("lid")) + r(-178, 0, 356, 0, "vc-r", K("lidE"))) +
    [-150, -50, 50, 150].map((x) => c(x, -222, 9, "vc-r") + c(x, -222, 2.5, "vc-k")).join("") +
    g("", ticks, `${K("tick")} opacity="0"`);
  return { back, front };
}

function gantry(tx: MachineText): Part {
  const back =
    post(-218, -320, 20) +
    post(198, -320, 20) +
    l(-208, -300, -208, -20, "vc-i") +
    l(208, -300, 208, -20, "vc-i") +
    ch(-236, -346, 472, 26, "vc-r", 6) +
    bolts([
      [-222, -333],
      [-110, -333],
      [110, -333],
      [222, -333],
    ]) +
    plate(0, -329, tx.stations[3].plate, "vc-tt vc-sm");
  // the beam chain: fixed on a bracket of the right post, its moving run ends at the beam
  const front =
    ch(216, -66, 44, 12, "vc-r", 3) +
    c(250, -60, 2.6, "vc-bolt") +
    p("", "vc-lk", K("lkV")) +
    g(
      "",
      ch(-210, -6, 420, 12, "vc-r", 3) +
        r(-226, -12, 22, 24, "vc-o") +
        r(204, -12, 22, 24, "vc-o") +
        r(226, -4, 12, 8, "vc-r") +
        bolts([
          [-215, 0],
          [215, 0],
        ]) +
        ch(184, -15, 18, 9, "vc-r", 2) +
        p("", "vc-lk", K("lkH")),
      K("gB"),
    ) +
    g("", r(-5, -31, 10, 15, "vc-r") + ch(-21, -17, 42, 32, "vc-o", 4) + l(-13, -9, 13, -9, "vc-i") + l(-13, -3, 13, -3, "vc-i") + p("M-7 15H7L2 25H-2Z", "vc-k") + c(0, 27, 3, "vc-spf", K("gInk")), K("gH"));
  return { back, front };
}

function gate(tx: MachineText): Part {
  const ticks = rep(9, (i) => {
    const a = ((-130 + i * 32.5) * Math.PI) / 180;
    return l((24 * Math.sin(a)).toFixed(1), (-24 * Math.cos(a)).toFixed(1), (30 * Math.sin(a)).toFixed(1), (-30 * Math.cos(a)).toFixed(1), "vc-i");
  });
  const back =
    post(-218, -308, 20) +
    post(198, -308, 20) +
    ch(-236, -334, 472, 28, "vc-r", 6) +
    bolts([
      [-222, -320],
      [-196, -320],
      [196, -320],
      [222, -320],
    ]) +
    plate(0, -316, tx.stations[4].plate, "vc-tt vc-sm") +
    [-60, 0, 60].map((x, i) => r(x - 13, -346, 26, 12, "vc-o") + c(x, -354, 8, "vc-lamp", K(`L${i}`)) + p(`M${x - 10} -354A10 10 0 0 1 ${x + 10} -354`, "vc-i")).join("") +
    ch(208, -272, 30, 46, "vc-o", 4) +
    g("translate(262,-248)", c(0, 0, 34, "vc-r") + c(0, 0, 4, "vc-k") + ticks + p("M17.7 -18.7A26 26 0 0 1 25.9 -2.3", "vc-ok") + t(0, 20, tx.parts.gauge, "vc-tt") + g("", p("M-2.5 4L0 -27L2.5 4Z", "vc-k") + c(0, 0, 5, "vc-o"), K("gN"))) +
    [-110, 0, 110]
      .map((x, i) => g("", r(x - 2.5, -294, 5, 54, "vc-r") + p(`M${x - 4} -240H${x + 4}L${x} -232Z`, "vc-k"), K(`P${i}`)) + ch(x - 10, -306, 20, 42, "vc-o", 3) + rep(4, (j) => l(x - 7, -298 + j * 8, x + 7, -294 + j * 8, "vc-i")))
      .join("");
  return { back, front: "" };
}

function ship(tx: MachineText): Part {
  const back =
    post(-218, -350, 20) +
    ch(-228, -354, 40, 30, "vc-r", 4) +
    ch(-336, -132, 100, 32, "vc-o", 6) +
    r(-342, -127, 6, 22, "vc-r") +
    r(-236, -124, 18, 16, "vc-o") +
    rep(4, (i) => l(-326 + i * 22, -128, -326 + i * 22, -104, "vc-d")) +
    p("M-322 -100C-322 -40 -300 30 -300 98", "vc-i") +
    plate(-330, -140, tx.stations[5].plate, "vc-td vc-sm") +
    post(294, 24, 12) +
    post(434, 60, 12);
  const front =
    r(-236, -118, 60, 8, "vc-r", K("pR")) +
    g(
      "",
      ch(-10, -150, 10, 80, "vc-r", 2) +
        bolts([
          [-5, -140],
          [-5, -80],
        ]),
      K("pP"),
    ) +
    p("M168 -14L470 64L470 76L168 -2Z", "vc-c", HAT) +
    p("M168 -14L470 64", "vc-ln") +
    p("M168 -24L470 54L470 64L168 -14Z", "vc-r") +
    g(
      `translate(${PIV[0]},${PIV[1]})`,
      g("", ch(-54, -16, 46, 32, "vc-o", 4) + r(-48, -10, 34, 20, "vc-c", HAT) + ch(-8, -8, ARML + 8, 16, "vc-r", 4) + [90, 170, 250].map((x) => ch(x - 22, -4, 44, 8, "vc-i", 3)).join("") + c(0, 0, 10, "vc-o") + c(0, 0, 3, "vc-k") + c(ARML, 0, 5, "vc-o"), K("arm")),
    ) +
    g("", l(0, 0, 0, 6, "vc-i") + ch(-62, 4, 124, 28, "vc-o", 4) + r(-54, 10, 108, 16, "vc-c", HAT) + r(-58, 32, 116, 6, "vc-spf"), K("armH"));
  return { back, front };
}

const stampG = (tx: MachineText, e = "") => g("translate(78,-46) rotate(-8)", r(-58, -16, 116, 32, "vc-stp") + t(0, 8, tx.stamp, "vc-stt"), e);

function tray(tx: MachineText): Part {
  const back =
    post(-188, 60, 14) +
    post(174, 60, 14) +
    ch(-198, -150, 396, 226, "vc-o", 6) +
    r(-198, -150, 396, 10, "vc-c", HAT) +
    plate(-182, -124, tx.stations[6].plate, "vc-td vc-sm") +
    rep(5, (i) => l(-180, -100 + i * 30, 180, -100 + i * 30, "vc-d"));
  const sheets = SLOT.map((s, j) =>
    g(`translate(${s[0]},72) rotate(${s[1]})`, r(-160, -200, 320, 200, "vc-paper") + `<image class="vc-im" x="-154" y="-194" width="308" height="188" preserveAspectRatio="xMidYMid slice"${K(`ti${j}`)}/>` + stampG(tx), K(`t${j}`)),
  ).join("");
  const front =
    ch(-206, 44, 412, 34, "vc-r", 6) +
    bolts([
      [-194, 54],
      [194, 54],
      [-194, 68],
      [194, 68],
    ]) +
    t(0, 65, "", "vc-tt", K("trN"));
  return { back, sheets, front };
}

// the conveyor: a belt loop with cleats, end rollers, idlers, a frame and a chain drive
function conveyor(tx: MachineText) {
  const mx = XB0 + 170;
  const ri = BR - 5;
  return (
    ch(XB0 - 44, 48, LT + 88, 18, "vc-o", 4) +
    rep(Math.floor(LT / 288), (i) => ch(XB0 + 40 + i * 288, 53, 120, 8, "vc-d", 3)) +
    rep(Math.floor(LT / 432) + 1, (i) => {
      const x = XB0 + 40 + i * 432;
      return r(x - 8, 66, 16, 34, "vc-o") + ch(x - 16, 98, 32, 6, "vc-r", 2) + (i ? l(x - 424, 70, x - 8, 96, "vc-d") : "");
    }) +
    p(`M${XB0} 0H${XB1}A${BR} ${BR} 0 0 1 ${XB1} ${2 * BR}H${XB0}A${BR} ${BR} 0 0 1 ${XB0} 0Z`, "vc-belt") +
    l(XB0, 5, XB1, 5, "vc-d") +
    l(XB0, 2 * BR - 5, XB1, 2 * BR - 5, "vc-d") +
    r(XB0, -4, LT, 4, "vc-cl", ' fill="url(#vc-cl)"') +
    r(XB0, 2 * BR, LT, 4, "vc-cl", ' fill="url(#vc-cl2)"') +
    rep(Math.floor(LT / 240), (i) => g(`translate(${XB0 + 120 + i * 240},11)`, g("", c(0, 0, 6, "vc-r") + l(0, 0, 0, -6, "vc-i"), ' class="vc-idl"'))) +
    [XB0, XB1].map((x, i) => g(`translate(${x},${BR})`, g("", c(0, 0, ri, "vc-o") + spokes(ri, 4, "vc-i") + c(0, 0, 3, "vc-k"), K(`rl${i}`)))).join("") +
    p(`M${XB0} ${BR - 14}L${mx} ${82 - 10}A10 10 0 0 1 ${mx} 92L${XB0} ${BR + 14}A14 14 0 0 1 ${XB0} ${BR - 14}`, "vc-chn", K("chn")) +
    ch(mx - 34, 66, 68, 34, "vc-o", 6) +
    rep(6, (i) => l(mx - 26 + i * 10, 70, mx - 26 + i * 10, 96, "vc-d")) +
    ch(mx - 40, 98, 80, 6, "vc-r", 2) +
    g(`translate(${mx},82)`, g("", c(0, 0, 10, "vc-r") + spokes(10, 3, "vc-i"), K("fan"))) +
    t(mx + 44, 92, tx.parts.motor, "vc-td vc-sm")
  );
}

function carrier() {
  return g(
    "",
    ch(-184, -14, 368, 14, "vc-o", 4) +
      r(-170, -10, 340, 6, "vc-c", HAT) +
      bolts([
        [-176, -7],
        [176, -7],
      ]) +
      r(-180, -62, 12, 48, "vc-r") +
      ch(-180, -64, 26, 8, "vc-o", 2) +
      g("", r(168, -62, 12, 48, "vc-r") + ch(154, -64, 26, 8, "vc-o", 2), K("carR")),
    K("car"),
  );
}

function sheet(tx: MachineText) {
  const wire =
    r(-148, -186, 296, 14, "vc-wf") +
    r(-148, -164, 176, 92, "vc-wf") +
    l(-148, -164, 28, -72, "vc-wf") +
    l(28, -164, -148, -72, "vc-wf") +
    rep(4, (i) => r(40, -160 + i * 14, 108 - i * 18, 6, "vc-wf")) +
    r(40, -96, 56, 18, "vc-wf") +
    rep(3, (i) => r(-148 + i * 102, -62, 92, 46, "vc-wf"));
  const notes = tx.xray
    .map((s, i) => {
      const y = -150 + i * 22;
      return g("", c(-138, y - 4, 7, "vc-nc") + t(-124, y, s, "vc-nt"), K(`sN${i}`));
    })
    .join("");
  return g(
    "",
    g(
      "",
      r(-160, -200, 320, 200, "vc-paper") +
        p("M-152 -184V-192H-144M144 -192H152V-184M152 -16V-8H144M-144 -8H-152V-16", "vc-i") +
        t(-138, -178, "", "vc-nt vc-sm", K("sT")) +
        t(-138, -146, "", "vc-it", K("sIt")) +
        g("", l(-138, -110, 60, -110, "vc-d") + l(-138, -96, 20, -96, "vc-d") + l(-138, -82, 80, -82, "vc-d"), K("sI")) +
        g("", notes, K("sNs")) +
        g("", wire, K("sW")) +
        `<image class="vc-im" x="-154" y="-194" width="308" height="188" preserveAspectRatio="xMidYMid slice" mask="url(#vc-pm)"${K("sImg")}/>` +
        stampG(tx, K("sS")),
      K("sIn"),
    ),
    K("sheet"),
  );
}

// every spacing divides the layer period, so the wrap shows the same picture
function backLayer(tx: MachineText) {
  return (
    rep(25, (i) => {
      const x = -1760 + (i * BKP) / 6;
      return l(x - 12, WT - 60, x - 12, 104, "") + l(x + 12, WT - 60, x + 12, 104, "") + rep(12, (j) => l(x - 12, WT - 40 + j * 40, x + 12, WT - 40 + j * 40 + 40, ""));
    }) +
    l(-2000, -150, 9000, -150, "") +
    l(-2000, -136, 9000, -136, "") +
    rep(32, (i) => r(-1650 + (i * BKP) / 8, -156, 7, 26, "")) +
    l(-2000, -300, 9000, -300, "") +
    l(-2000, -292, 9000, -292, "") +
    rep(15, (i) => t(-1740 + (i * BKP) / 4, -196, tx.signs[(i + 2) % tx.signs.length], "vc-st"))
  );
}
function frontLayer(tx: MachineText) {
  return (
    rep(12, (i) =>
      g(
        `translate(${-1875 + (i * FRP) / 4},0)`,
        r(0, 76, 300, 40, "vc-c", HAT) +
          r(0, 76, 300, 40, "vc-i") +
          r(0, 72, 300, 6, "vc-r") +
          [-8, 300].map((q) => ch(q - 1, 62, 10, 56, "vc-o", 2) + ch(q - 4, 58, 16, 6, "vc-r", 2)).join(""),
      ),
    ) +
    rep(NTG, (i) => {
      const x = tagX(i);
      return g("", l(x, WT - 80, x, -322, "vc-cb") + ch(x - 14, -322, 28, 40, "vc-r", 3) + c(x, -314, 3, "vc-i") + t(x, -296, tx.tags[i % tx.tags.length], "vc-tg") + l(x - 8, -290, x + 8, -290, "vc-d"), K(`tg${i}`));
    })
  );
}

// the gear unit under each station
const GU_USE = `<use href="#vc-gu" transform="translate(${GTX},0) scale(${GS}) translate(0,-14)"/>`;

// The three layers and the overlay. uid makes every id of this instance its own.
export function buildScene(tx: MachineText, uid: string) {
  const U = (h: string) => h.replace(/(#|id=")vc-(hat|gnd|cl2|cl|h1|h2|pm|shf|m0|gu)\b/g, `$1${uid}-$2`);
  const at = (x: number, s: string, e = "") => g(`translate(${x},0)`, s, e);
  const hp = hopper(tx);
  const xr = xrayPart(tx);
  const pr = press(tx);
  const gn = gantry(tx);
  const gt = gate(tx);
  const sh = ship(tx);
  const tr = tray(tx);
  const back = U(g("", backLayer(tx), ` class="vc-bk"${K("bk")}${D(0)}`));
  const front = U(g("", frontLayer(tx), ` class="vc-fr"${K("fr")}${D(7)}`));
  const defs =
    "<defs>" +
    '<pattern id="vc-hat" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" class="vc-hl"/></pattern>' +
    '<pattern id="vc-gnd" width="11" height="11" patternUnits="userSpaceOnUse"><path d="M-1 1L1 -1M0 11L11 0M10 12L12 10" class="vc-gl"/></pattern>' +
    `<pattern id="vc-cl" width="40" height="4" patternUnits="userSpaceOnUse"${K("cl")}><rect x="0" y="0" width="7" height="4" class="vc-k"/></pattern>` +
    `<pattern id="vc-cl2" width="40" height="4" patternUnits="userSpaceOnUse"${K("cl2")}><rect x="0" y="0" width="7" height="4" class="vc-k"/></pattern>` +
    '<pattern id="vc-h1" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.9" fill="white"/></pattern>' +
    '<pattern id="vc-h2" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1" fill="white"/></pattern>' +
    '<mask id="vc-pm" maskUnits="userSpaceOnUse" x="-170" y="-210" width="340" height="220">' +
    r(0, 0, 0, 0, "", ` fill="white"${K("m0")}`) +
    r(0, 0, 0, 0, "", ` fill="white"${K("m1")}`) +
    r(0, 0, 0, 0, "", ` fill="url(#vc-h1)"${K("m2")}`) +
    r(0, 0, 0, 0, "", ` fill="url(#vc-h2)"${K("m3")}`) +
    "</mask>" +
    g("", gearUnit(), ' id="vc-gu"') +
    '<filter id="vc-shf" x="-2%" y="-5%" width="104%" height="110%"><feDropShadow dx="4" dy="5" stdDeviation="0" flood-color="black" flood-opacity=".3"/></filter></defs>';
  // the machine once in <defs>, then four live copies one period apart, all <use>, so they render the same
  const machine =
    at(0, hp.back, D(1)) +
    at(600, xr.back, D(2)) +
    at(1200, pr.back, K("pb") + D(3)) +
    at(1800, gn.back, D(4)) +
    at(2400, gt.back, D(5)) +
    at(3000, sh.back, D(6)) +
    at(XT, tr.back, D(7)) +
    g("", conveyor(tx), D(0)) +
    at(XT, tr.sheets ?? "", D(7)) +
    g("", sheet(tx), D(1)) +
    g("", carrier(), D(0)) +
    at(600, xr.front, K("xrF") + D(2)) +
    at(1200, pr.front, K("pf") + D(3)) +
    at(1800, gn.front, K("gnF") + D(4)) +
    at(3000, sh.front, K("shF") + D(6)) +
    at(XT, tr.front, K("trF") + D(7)) +
    STX.map((x, j) => at(x, j && j < 6 ? GU_USE : "", D(j + 1))).join("");
  const mid = U(
    defs +
      g("", l(-4800, 104, 11000, 104, "vc-fl") + r(-4800, 104, 15800, 14, "", ' fill="url(#vc-gnd)"'), K("gnd") + D(0)) +
      g("", [-PER, 0, PER, 2 * PER].map((x) => `<use href="#vc-m0" x="${x}" class="vc-cp"/>`).join("") + "<defs>" + g("", machine, ' id="vc-m0"') + "</defs>" + g("", rep(6, () => doorG(tx)), K("dpool")), ` class="vc-mid"${K("mid")}`),
  );
  // balloons: number + name per station, and the mini-map group
  const ovl =
    g(
      "",
      tx.stations.map((q, i) => g("", l(0, 15, 0, 40, "vc-bll", K(`bll${i}`)) + c(0, 0, 13, "") + t(0, 4, q.no, "n") + t(21, 4, q.label, "nm vc-sm", K(`nm${i}`)), ` class="vc-bal"${K(`bl${i}`)}`)).join(""),
      K("bals"),
    ) + g("", "", ` class="vc-mm"${K("mm")}`);
  return { back, mid, front, ovl };
}

// the hopper stack: the sheets left for this round
export const stack = (left: number) => rep(left, (i) => r(-160, -264 - i * 6, 320, 4, "vc-paper")) + ch(-150, -276 - (left - 1) * 6, 300, 9, "vc-r", 2);

// mini-map: the whole line as small icons on a stretched track
const MM_IC = [
  r(-184, -384, 368, 124, "") + r(-216, -384, 14, 484, "") + r(202, -384, 14, 484, ""),
  r(-212, -384, 424, 378, "") + r(-152, -368, 304, 112, ""),
  r(-230, -342, 460, 32, "") + r(-212, -310, 20, 410, "") + r(192, -310, 20, 410, "") + c(275, -300, 58, "") + r(-178, -222, 356, 40, ""),
  r(-236, -346, 472, 26, "") + r(-218, -320, 20, 420, "") + r(198, -320, 20, 420, "") + r(-210, -230, 420, 12, ""),
  r(-236, -334, 472, 28, "") + r(-218, -308, 20, 408, "") + r(198, -308, 20, 408, "") + c(262, -248, 34, ""),
  r(-218, -350, 20, 450, "") + r(-208, -346, 384, 16, "") + p("M168 -14L470 64", ""),
  r(-198, -80, 396, 156, ""),
];
export function miniMap(tx: MachineText, M: { x: number; y: number; w: number }, mapX: (wx: number) => number) {
  const ms = 26 / (104 - WT);
  const by = M.y + 30;
  return (
    l(M.x, M.y, M.x + M.w, M.y, "vc-mmd") +
    l(mapX(XB0), by, mapX(XB1), by, "vc-mmb") +
    STX.map((x, i) => g(`translate(${mapX(x).toFixed(1)},${by}) scale(${ms.toFixed(4)})`, MM_IC[i], ` class="vc-mmi"${K(`mi${i}`)}`) + t(mapX(x).toFixed(1), M.y + 44, tx.stations[i].no, "vc-mmn", K(`mn${i}`))).join("") +
    r(0, M.y + 3, 0, 33, "vc-mmc", K("mmC")) +
    r(0, by - 9, 6, 6, "vc-mms", K("mmS"))
  );
}

