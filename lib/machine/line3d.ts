import * as T from "three";
import type { Kit } from "@/lib/gl/kit";
import type { MachineProject } from "./line";
import { c, ch, l, r } from "./line-draw";
import { ARML, BKP, BR, chainLinks, CHH, CHV, crank, DB3, DF3, GS, GTX, GU, LT, PER, PIV, RRA, SLOT, STX, XB0, XB1, XT } from "./line-pose";
import { ez, lerp, R2D, sg, TAU } from "./math";
import type { MachineText } from "./text";

// The 3D view of hero D: the side-view drawing itself, turned in space (the lab's CSS 3D look, drawn with WebGL).
// The static art of the back and middle layers is rasterised once into textures; every moving part is its own textured plane,
// driven by the same poses as the side view. A fragment shader gives the drawing its thickness (a chain of shifted dark copies).
// Space: px of the hero at z = 0 (x right, Y = -y, z toward the viewer); the eye stands PSP px before the floor line, turned by yaw and tilt.

// what the side view hands over each frame (px in the hero, world units, degrees)
export type Cam3 = { W: number; H: number; axe: number; oye: number; se: number; se3: number; cam: number; z: number; yaw: number; pitch: number; psp: number };
export type Pose3 = {
  k: number; f: number; halt: boolean; title: string; idea: string[] | null; xP: string; left: number;
  sheet: [number, number, number, number]; sheetHov: boolean;
  car: [number, number, number]; carR: number; bo: number; cs: number;
  xp: number; beam: number; lit: boolean[]; shown: boolean;
  th: number; ram: number; lid: number;
  bv: number; hv: number; ink: boolean; m: number[][];
  probes: number[]; lamps: boolean[]; needle: number;
  arm: number; head: [number, number, number]; push: number;
  tn: number; lift: number[]; tHov: number; trN: string; ga: number;
  door: (cc: number, j: number) => number; dHov: (cc: number, j: number) => boolean; hl: number;
};

T.ColorManagement.enabled = false;
const NS = "http://www.w3.org/2000/svg";
// depth of the stations, the belt and the gear housings; the thickness of the drawn parts (world units)
const DS = 220;
const DBL = 160;
const GD = 80;
const XT2 = 16;
const XRAY = "#7CF7D4";
const MARGIN = 20;
// the solid faces behind the drawing, per station: [x0, x1, y0, y1, faces] (t = top, e = ends, b = back)
const BOX: [number, number, number, number, string][][] = [
  [[-210, 210, -388, -376, "te"], [-198, 198, -376, -260, "e"], [-216, -202, -376, 100, "e"], [202, 216, -376, 100, "e"]],
  [[-212, 212, -384, -6, "teb"], [-208, -194, -6, 100, "e"], [194, 208, -6, 100, "e"]],
  [[-230, 230, -342, -310, "te"], [-212, -192, -310, 100, "e"], [192, 212, -310, 100, "e"], [272, 328, 68, 100, "te"]],
  [[-236, 236, -346, -320, "te"], [-218, -198, -320, 100, "e"], [198, 218, -320, 100, "e"]],
  [[-236, 236, -334, -306, "te"], [-218, -198, -306, 100, "e"], [198, 218, -306, 100, "e"]],
  [[-228, -188, -354, -324, "te"], [-218, -198, -324, 100, "e"], [-336, -236, -132, -100, "te"]],
  [[-198, 198, -150, 44, "te"], [-206, 206, 44, 78, "te"], [-188, -174, 78, 100, "e"], [174, 188, 78, 100, "e"]],
];
// floor shadow per station: x0, x1, height above the floor
const SHD = [[-216, 216, 492], [-212, 212, 488], [-230, 330, 446], [-236, 236, 450], [-236, 236, 438], [-340, 200, 458], [-206, 206, 254]];
// the x each station spans (the hover light, the quieter neighbours)
const SPAN = [[-230, 230], [-225, 225], [-245, 340], [-250, 250], [-250, 300], [-350, 480], [-215, 215]];
// the mid layer's dynamic parts: hidden in the static raster, each drawn as its own plane
const HIDE = ["xrF", "pf", "gnF", "shF", "trF", "sheet", "car", "stack", "xB", "xG", "xr0", "xr1", "xr2", "xTr", "xP", "fw", "rodO", "rodI", "ram", "pt0", "pt1", "pt2", "pt3", "pt4", "pt5", "lid", "lidE", "gB", "lkV", "gH", "P0", "P1", "P2", "L0", "L1", "L2", "gN", "arm", "armH", "pP", "pR", "t0", "t1", "t2", "t3", "trN", "gq0", "gq1", "gq2", "rl0", "rl1"];
const PX = [-110, 0, 110];
const LX = [-60, 0, 60];
// the moving parts: local box [x0, y0, x1, y1] (world units), art from the live SVG (key) or a string; s = drawn scale; drop = nested parts
type Spec = { b: [number, number, number, number]; s?: number; src?: string; drop?: string[]; ho?: boolean; back?: boolean };
const SPECS: Record<string, Spec> = {
  // the static front art of the stations: drawn over the sheet, under their own moving parts
  xrF: { b: [-214, -386, 214, -4], drop: ["xG", "xB", "xr0", "xr1", "xr2", "xTr", "xP"] },
  pf: { b: [-182, -236, 182, -200], drop: ["lid", "lidE", "tick"] },
  gnF: { b: [214, -68, 262, -52], drop: ["lkV", "gB", "gH"] },
  shF: { b: [166, -28, 474, 80], drop: ["pR", "pP", "arm", "armH"] },
  trF: { b: [-210, 40, 210, 82], drop: ["trN"] },
  car: { b: [-186, -66, 186, 2], drop: ["carR"] },
  carR: { b: [152, -66, 182, -12] },
  rl0: { b: [-16, -16, 16, 16] },
  xB: { b: [-8, -236, 8, -8] },
  fw: { b: [-60, -60, 60, 60] },
  ram: { b: [248, -114, 290, 12] },
  lid: { b: [-180, -2, 180, 220] },
  lidE: { b: [-180, -2, 180, 16], src: r(-178, 0, 356, 14, "vc-r") },
  gB: { b: [-228, -17, 240, 14], drop: ["lkH"] },
  gH: { b: [-23, -33, 23, 31], drop: ["gInk"] },
  gInk: { b: [-4, 23, 4, 31], src: c(0, 27, 3, "vc-spf") },
  lkH: { b: [-5, -5, 5, 5], src: r(-(CHH[2] / CHH[0] / 2 - 0.6), -3.5, CHH[2] / CHH[0] - 1.2, 7, "vc-lk") },
  lkV: { b: [-5, -5, 5, 5], src: r(-(CHV[2] / CHV[0] / 2 - 0.6), -3.5, CHV[2] / CHV[0] - 1.2, 7, "vc-lk") },
  P0: { b: [-5, -296, 5, -230], src: r(-2.5, -294, 5, 54, "vc-r") + `<path d="M-4 -240H4L0 -232Z" class="vc-k"/>` },
  L0: { b: [-10, -10, 10, 10], src: c(0, 0, 8, "vc-lamp") },
  L1: { b: [-10, -10, 10, 10], src: c(0, 0, 8, "vc-lamp on") },
  gN: { b: [-7, -29, 7, 7] },
  arm: { b: [-56, -18, ARML + 8, 18] },
  armH: { b: [-64, -2, 64, 40] },
  pP: { b: [-12, -152, 2, -68] },
  pR: { b: [-2, -2, 62, 10], src: r(0, 0, 60, 8, "vc-r") },
  rod: { b: [-6, -6, 126, 6], src: l(0, 0, 120, 0, "vc-rodO") + l(0, 0, 120, 0, "vc-rodI") },
  row: { b: [-162, -2, 162, 6], src: r(-160, 0, 320, 4, "vc-paper") },
  plate: { b: [-152, -2, 152, 11], src: ch(-150, 0, 300, 9, "vc-r", 2) },
  gq0: { b: [-29, -29, 29, 29], s: GS },
  gq1: { b: [-23, -23, 23, 23], s: GS },
  gq2: { b: [-17, -17, 17, 17], s: GS },
  dF: { b: [-78, 12, 52, 71], s: GS },
  dFh: { b: [-78, 12, 52, 71], s: GS, ho: true },
  dB: { b: [-78, 12, 52, 71], s: GS, back: true },
  dBh: { b: [-78, 12, 52, 71], s: GS, back: true, ho: true },
};

// the part shader: the art, with the chain of dark copies behind it (its side), ink lines lit or quiet by station
const VS = `uniform vec4 uUv; varying vec2 vUv; varying float vX;
void main(){ vUv = uv * uUv.zw + uUv.xy; vec4 p = vec4(position, 1.0);
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
#endif
  p = modelMatrix * p; vX = p.x; gl_Position = projectionMatrix * viewMatrix * p; }`;
const FS = `precision highp float;
uniform sampler2D map; uniform vec2 uStep; uniform float uOpacity; uniform vec3 uShade, uInk, uSpot, uQuiet; uniform vec4 uRange; uniform vec3 uLay;
varying vec2 vUv; varying float vX;
void main(){
  vec4 c = texture2D(map, vUv);
  float sh = 0.0;
  // a coarse look along the chain first: most of the drawing is empty
  if (c.a < 0.999 && texture2D(map, vUv - uStep * 8.0, 5.0).a > 0.0) for (int i = 1; i <= 16; i++) sh = max(sh, texture2D(map, vUv - uStep * float(i)).a);
  float x = (vX - uLay.x) / uLay.y;
  float ink = 1.0 - smoothstep(0.1, 0.3, distance(c.rgb / max(c.a, 1e-4), uInk));
  vec3 tg = (x > uRange.x && x < uRange.y) ? uSpot : (x < uRange.z || x > uRange.w) ? uQuiet : uInk;
  vec3 rgb = mix(c.rgb, tg * c.a, ink);
  gl_FragColor = vec4(rgb + uShade * sh * (1.0 - c.a), c.a + sh * (1.0 - c.a)) * uOpacity;
}`;
// the floor and the wall: a grid in world units (fine every 100, strong every 400)
const GVS = `varying vec3 vP; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
const GFS = `precision highp float;
uniform vec3 uLay, uBase; uniform vec4 uG1, uG2; uniform float uWall, uZ0;
varying vec3 vP;
float ln(float t, float w){ float d = (0.5 - abs(fract(t) - 0.5)) / max(fwidth(t), 1e-6); return 1.0 - smoothstep(w * 0.5 - 0.5, w * 0.5 + 0.5, d); }
void main(){
  float x = (vP.x - uLay.x) / uLay.y;
  float y = uWall > 0.5 ? -(vP.y - uLay.z) / uLay.y - 104.0 : vP.z / uLay.y + uZ0;
  float a1 = max(ln(x / 100.0, 1.0), ln(y / 100.0, 1.0));
  float a2 = max(ln(x / 400.0, 1.5), ln(y / 400.0, 1.5));
  vec3 col = mix(uBase, uG1.rgb, a1 * uG1.a);
  gl_FragColor = vec4(mix(col, uG2.rgb, a2 * uG2.a), 1.0);
}`;

// "#rrggbb", "#rrggbbaa", "rgb(a)(…)" → [colour, alpha]
function rgba(s: string): [T.Color, number] {
  const h = s.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);
  if (h) return [new T.Color(`#${h[1]}`), h[2] ? parseInt(h[2], 16) / 255 : 1];
  const m = s.match(/[\d.]+%?/g)?.map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : +v)) ?? [];
  return m.length >= 3 ? [new T.Color(`rgb(${m[0]},${m[1]},${m[2]})`), m[3] ?? 1] : [new T.Color(s || "#000"), 1];
}
// color-mix(in srgb, a k%, b)
const mix = (a: string, b: string, k: number) => new T.Color(b).lerp(new T.Color(a), k);
// every rule of the page's own stylesheets (a cross-origin sheet throws and is skipped)
function cssRules() {
  const out: [CSSRule, CSSStyleSheet][] = [];
  for (const sh of Array.from(document.styleSheets))
    try {
      for (const rule of Array.from(sh.cssRules)) out.push([rule, sh]);
    } catch {}
  return out;
}
// the font faces the drawing uses, as data URLs (an SVG image cannot load the page's fonts)
let fontCss: Promise<string> | null = null;
function fontFaces(fams: string[]) {
  const jobs: Promise<string>[] = [];
  for (const [rule, sh] of cssRules()) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      const fam = rule.style.getPropertyValue("font-family").replace(/["']/g, "").trim();
      const src = rule.style.getPropertyValue("src").match(/url\(["']?([^"')]+)/);
      const range = rule.style.getPropertyValue("unicode-range");
      if (!fams.includes(fam) || !src || (range && !/U\+0{0,2}(41|20|00-|000-|0-)/i.test(range))) continue;
      const url = new URL(src[1], sh.href ?? location.href).href;
      jobs.push(
        fetch(url)
          .then((rs) => rs.blob())
          .then(
            (b) =>
              new Promise<string>((res) => {
                const fr = new FileReader();
                fr.onload = () => res(rule.cssText.replace(src[1], String(fr.result)));
                fr.onerror = () => res(rule.cssText);
                fr.readAsDataURL(b);
              }),
          )
          .catch(() => rule.cssText),
      );
  }
  return Promise.all(jobs).then((a) => a.join(""));
}
// the line's own style rules with the tokens resolved on the host (so a halt or a view change shows), strokes scale with the art
function rasterCss(host: HTMLElement) {
  const cs = getComputedStyle(host);
  const vars = (s: string) => {
    let p = "";
    while (p !== s) {
      p = s;
      s = s.replace(/var\((--[\w-]+)(?:,([^()]*))?\)/g, (m, n, fb) => cs.getPropertyValue(n).trim() || (fb ?? "").trim() || m);
    }
    return s;
  };
  let out = "";
  for (const [rule] of cssRules()) if (rule instanceof CSSStyleRule && rule.selectorText.includes(".vc-") && !rule.cssText.includes("vector-effect")) out += vars(rule.cssText);
  return out;
}
function svgImage(s: string) {
  const im = new Image();
  const url = URL.createObjectURL(new Blob([s], { type: "image/svg+xml" }));
  im.src = url;
  return im.decode().then(
    () => (URL.revokeObjectURL(url), im),
    () => (URL.revokeObjectURL(url), null),
  );
}

export type Line3d = ReturnType<typeof createLine3d>;

export function createLine3d(kit: Kit, o: { P: MachineProject[]; text: MachineText }) {
  const { gl, canvas } = kit;
  const { P, text: tx } = o;
  gl.outputColorSpace = T.LinearSRGBColorSpace;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera();
  const rig = new T.Group();
  rig.add(camera);
  // lay: the middle layer in hero px (world units × se); layB: the back layer, parallax 0.6, DB3 behind
  const lay = new T.Group();
  const layB = new T.Group();
  scene.add(rig, lay, layB);
  let host: HTMLElement | null = null;
  let fogEl: HTMLDivElement | null = null;

  // shared uniforms: one object each, so every part material follows
  const U = {
    uStepAll: { value: new T.Vector2() },
    uShade: { value: new T.Color() },
    uInk: { value: new T.Color() },
    uSpot: { value: new T.Color() },
    uQuiet: { value: new T.Color() },
    uRange: { value: new T.Vector4(1e9, 1e9, -1e9, 1e9) },
    uLay: { value: new T.Vector3(0, 1, 0) },
  };
  const texOf = (cv: HTMLCanvasElement) => {
    const t = new T.CanvasTexture(cv);
    t.premultiplyAlpha = true;
    t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    return t;
  };
  type PartMat = T.ShaderMaterial & { uniforms: { map: { value: T.Texture | null }; uStep: { value: T.Vector2 }; uUv: { value: T.Vector4 }; uOpacity: { value: number } } };
  const partMat = (map: T.Texture | null) =>
    new T.ShaderMaterial({
      vertexShader: VS,
      fragmentShader: FS,
      uniforms: { map: { value: map }, uStep: { value: new T.Vector2() }, uUv: { value: new T.Vector4(0, 0, 1, 1) }, uOpacity: { value: 1 }, uShade: U.uShade, uInk: U.uInk, uSpot: U.uSpot, uQuiet: U.uQuiet, uRange: U.uRange, uLay: U.uLay },
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
    }) as PartMat;
  // a textured plane for a local box (drawn with a margin for its side); the group is what moves, its origin at the pivot (px, py)
  type Part = { g: T.Group; m: T.Mesh; mat: PartMat; w: number; h: number; rz: number };
  const parts: Part[] = [];
  const plane = (b: [number, number, number, number], s: number, mat: PartMat, px = 0, py = 0, order = 0, mg = MARGIN): Part => {
    const w = (b[2] - b[0] + 2 * mg) * s;
    const h = (b[3] - b[1] + 2 * mg) * s;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.position.set(((b[0] + b[2]) / 2) * s - px, -((b[1] + b[3]) / 2) * s + py, 0);
    m.renderOrder = 20 + order;
    const g = new T.Group();
    g.add(m);
    const p = { g, m, mat, w, h, rz: 0 };
    parts.push(p);
    return p;
  };
  // the textures of the parts, filled in by the raster
  const TEX: Record<string, T.Texture | null> = {};
  const mats: Record<string, PartMat> = {};
  const mat = (key: string) => (mats[key] ??= partMat(TEX[key] ?? null));
  const at = (p: Part, x: number, y: number, rot = 0) => {
    p.g.position.set(x, -y, 0);
    p.g.rotation.z = -rot / R2D;
    p.rz = -rot / R2D;
  };

  // canvas textures: the sheet on the line, the four in the tray, the x-ray screen, the tray count
  const tex = (w: number, h: number) => {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const t = texOf(cv);
    return { c: cv, x: cv.getContext("2d")!, t, key: "" };
  };
  const tS = tex(640, 400);
  const tT = [0, 1, 2, 3].map(() => tex(640, 400));
  const tX = tex(608, 224);
  const tN = tex(320, 32);
  const mS = partMat(tS.t);
  const mT = tT.map((q) => partMat(q.t));
  const mX = partMat(tX.t);
  const mN = partMat(tN.t);
  const imgs = P.map((q) => {
    if (!q.cover) return null;
    const im = new Image();
    im.decoding = "async";
    im.src = q.cover;
    return im;
  });
  const ready = (im: HTMLImageElement | null) => !!im && im.complete && im.naturalWidth > 0;
  // small repeating textures: the belt cleats, the hatch on cut ends, the stripes on the belt top
  // painted in theme()
  const rep = (w: number, h: number) => {
    const q = tex(w, h);
    q.t.wrapS = q.t.wrapT = T.RepeatWrapping;
    return q;
  };
  const tCl = rep(80, 8);
  // the hatch keeps its size on screen (one tile = 10 px): no mipmaps, so the thin lines stay
  const tHat = rep(64, 64);
  tHat.t.generateMipmaps = false;
  tHat.t.minFilter = T.LinearFilter;
  const tStr = rep(24, 8);
  const mCl = [0, 1].map(() => partMat(tCl.t));

  // box faces behind the drawing: one mesh per face kind per copy, outlines as lines (lit on the active station)
  const M = {
    top: new T.MeshBasicMaterial(),
    belt: new T.MeshBasicMaterial({ map: tStr.t }),
    end: new T.MeshBasicMaterial({ map: tHat.t }),
    back: new T.MeshBasicMaterial(),
    shade: new T.MeshBasicMaterial({ depthWrite: false }),
    pool: new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
    edge: new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9 }),
    xg: new T.MeshBasicMaterial({ color: "#06182A", transparent: true, depthWrite: false }),
  };
  const gridMat = (wall: number) => new T.ShaderMaterial({ vertexShader: GVS, fragmentShader: GFS, uniforms: { uLay: U.uLay, uBase: { value: new T.Color() }, uG1: { value: new T.Vector4() }, uG2: { value: new T.Vector4() }, uWall: { value: wall }, uZ0: { value: 0 } } });
  const floorM = gridMat(0);
  const wallM = gridMat(1);
  const floor = new T.Mesh(new T.PlaneGeometry(16000, DB3 + DF3 + 500).rotateX(-Math.PI / 2), floorM);
  floor.renderOrder = 2;
  const wall = new T.Mesh(new T.PlaneGeometry(16000, 1100), wallM);
  wall.position.y = -104 + 550;
  wall.position.z = -4;
  const pool = new T.Mesh(new T.PlaneGeometry(680, 540).rotateX(-Math.PI / 2), M.pool);
  pool.position.set(0, -101, 60);
  pool.renderOrder = 4;
  lay.add(floor, pool);
  layB.add(wall);
  [floor, wall, pool].forEach((q) => (q.frustumCulled = false));

  type Quad = { pos: number[]; uv: number[]; idx: number[]; n: number };
  const quad = (): Quad => ({ pos: [], uv: [], idx: [], n: 0 });
  const face = (q: Quad, a: number[], b: number[], cc: number[], d: number[], uv: number[]) => {
    q.pos.push(...a, ...b, ...cc, ...d);
    q.uv.push(...uv);
    q.idx.push(q.n, q.n + 1, q.n + 2, q.n, q.n + 2, q.n + 3);
    q.n += 4;
  };
  const geo = (q: Quad) => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(q.pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(q.uv, 2));
    g.setIndex(q.idx);
    return g;
  };

  type Copy = {
    x: number; root: T.Group; bx: T.Group; tiles: T.Mesh[]; edgeJ: number[]; edgeC: T.Float32BufferAttribute;
    sheet: Part; sheetG: T.Group; car: Part; carR: Part; cl: T.Mesh[]; rl: Part[]; rows: Part[]; plate: Part; xG: T.Mesh; xB: Part;
    fw: Part; rod: Part; ram: Part; lid: Part; lidE: Part; gB: Part; gH: Part; gInk: Part; lk: T.InstancedMesh[];
    P: Part[]; L: Part[]; gN: Part; arm: Part; armH: Part; pP: Part; pR: Part; tray: Part[]; trN: Part;
    gears: Part[][]; doors: { g: T.Group; f: Part; b: Part }[];
  };
  function build(cx: number): Copy {
    const root = new T.Group();
    root.position.x = cx;
    lay.add(root);
    // the solid faces, their edges, and the floor shadows (depth scaled by the swing)
    const bx = new T.Group();
    root.add(bx);
    const Q = { top: quad(), belt: quad(), end: quad(), back: quad(), shade: quad() };
    const edges: number[] = [];
    const edgeJ: number[] = [];
    const ring = (pts: number[][], j: number) => pts.forEach((a, i) => {
      edges.push(...a, ...pts[(i + 1) % pts.length]);
      edgeJ.push(j);
    });
    // faces of a box from z0 - d to z0: t = top, e = both ends, b = back, f = front
    const fc = (x0: number, x1: number, y0: number, y1: number, d: number, fl: string, j: number, top: "top" | "belt" = "top", z0 = 0) => {
      const Y0 = -y0;
      const Y1 = -y1;
      const zb = z0 - d;
      if (fl.includes("t")) {
        const pts = [[x0, Y0, zb], [x1, Y0, zb], [x1, Y0, z0], [x0, Y0, z0]];
        face(Q[top], pts[0], pts[1], pts[2], pts[3], [x0 / 12, 0, x1 / 12, 0, x1 / 12, 1, x0 / 12, 1]);
        ring(pts, j);
      }
      if (fl.includes("e"))
        for (const x of [x0, x1]) {
          const pts = [[x, Y0, zb], [x, Y0, z0], [x, Y1, z0], [x, Y1, zb]];
          face(Q.end, pts[0], pts[1], pts[2], pts[3], [0, y0 / 10, d / 10, y0 / 10, d / 10, y1 / 10, 0, y1 / 10]);
          ring(pts, j);
        }
      for (const [k, z] of [["b", zb], ["f", z0]] as const)
        if (fl.includes(k)) {
          const pts = [[x0, Y0, z], [x1, Y0, z], [x1, Y1, z], [x0, Y1, z]];
          face(Q.back, pts[0], pts[1], pts[2], pts[3], [0, 0, 1, 0, 1, 1, 0, 1]);
          ring(pts, j);
        }
    };
    // a floor shadow: the footprint swept by the light, to the right and toward the viewer
    const shd = (x0: number, x1: number, d: number, hh: number) => {
      const dx = 0.45 * hh;
      const dz = 0.62 * hh;
      const W = x1 - x0 + dx;
      const H = d + dz;
      const pts = [[0, dz], [dx, 0], [W, 0], [W, H - dz], [x1 - x0, H], [0, H]].map(([x, y]) => new T.Vector2(x0 + x, dz - y));
      const base = Q.shade.n;
      for (const p of pts) {
        Q.shade.pos.push(p.x, -97, p.y);
        Q.shade.uv.push(0, 0);
      }
      for (const t of T.ShapeUtils.triangulateShape(pts, [])) Q.shade.idx.push(base + t[0], base + t[1], base + t[2]);
      Q.shade.n += pts.length;
    };
    shd(XB0 - 44, XB1 + 44, DBL, 104);
    fc(XB0, XB1, 0, 0, DBL, "t", -1, "belt");
    fc(XB0 - 44, XB1 + 44, 48, 66, DBL, "te", -1);
    for (let i = 0; i <= Math.floor(LT / 432); i++) fc(XB0 + 32 + i * 432, XB0 + 48 + i * 432, 66, 100, DBL, "e", -1);
    STX.forEach((sx, j) => {
      const sh = SHD[j];
      shd(sx + sh[0], sx + sh[1], DS, sh[2]);
      if (j && j < 6) shd(sx - 129, sx + 109, GD, 104);
      const boxes = j && j < 6 ? [...BOX[j], [-129, 109, 0, 104, "te"] as const] : BOX[j];
      for (const q of boxes) {
        // a post is a front post and a back post (one deep post would read as a floating wall)
        if (q[4] === "e" && q[1] - q[0] <= 22) {
          fc(sx + q[0], sx + q[1], q[2], q[3], 24, "e", j);
          fc(sx + q[0], sx + q[1], q[2], q[3], 24, "ef", j, "top", -(DS - 24));
        } else fc(sx + q[0], sx + q[1], q[2], q[3], q[1] === 109 ? GD : DS, q[4], j);
      }
    });
    for (const [k, m] of [["top", M.top], ["belt", M.belt], ["end", M.end], ["back", M.back], ["shade", M.shade]] as const) {
      const mesh = new T.Mesh(geo(Q[k]), m);
      // the hatched ends go over the drawing's own shade (the parts write no depth, the box faces do)
      mesh.renderOrder = k === "shade" ? 3 : k === "end" ? 36 : 5;
      bx.add(mesh);
    }
    const eg = new T.BufferGeometry();
    eg.setAttribute("position", new T.Float32BufferAttribute(edges, 3));
    const edgeC = new T.Float32BufferAttribute(new Float32Array(edges.length), 3);
    eg.setAttribute("color", edgeC);
    const el = new T.LineSegments(eg, M.edge);
    el.renderOrder = 6;
    bx.add(el);

    // the moving parts: key, world offset, draw order, pivot (in the part's own units)
    const pt = (key: string, ox: number, oy: number, order: number, px = 0, py = 0) => {
      const s = SPECS[key];
      const k = s.s ?? 1;
      const p = plane(s.b, k, mat(key), px * k, py * k, order);
      p.g.position.set(ox + px * k, -(oy + py * k), 0);
      root.add(p.g);
      return p;
    };
    const rows = Array.from({ length: 6 }, (_, i) => pt("row", 0, -264 - i * 6, 1));
    const plate = pt("plate", 0, -276, 1);
    const fw = pt("fw", 1200 + 275, -300, 2);
    const rod = pt("rod", 1200, 0, 3);
    const ram = pt("ram", 1200, 0, 3);
    // the probes slide into their housings: drawn before the static art
    const P3 = PX.map((x) => pt("P0", 2400 + x, 0, -13));
    const L3 = LX.map((x) => pt("L0", 2400 + x, -354, 4));
    const gN = pt("gN", 2400 + 262, -248, 4);
    const cl = [-4, 2 * BR].map((y, i) => {
      const m = new T.Mesh(new T.PlaneGeometry(LT, 4), mCl[i]);
      m.position.set(XB0 + LT / 2, -(y + 2), 0);
      m.renderOrder = 25;
      root.add(m);
      return m;
    });
    const rl = [XB0, XB1].map((x) => pt("rl0", x, BR, 5));
    const tray = SLOT.map((s, i) => {
      const p = plane([-160, -200, 160, 0], 1, mT[i], 0, 0, 6, 0);
      p.g.position.set(XT + s[0], -72, 0);
      root.add(p.g);
      return p;
    });
    const sheet = plane([-160, -200, 160, 0], 1, mS, 0, 0, 7, 0);
    const sheetG = new T.Group();
    sheetG.add(sheet.g);
    root.add(sheetG);
    const car = pt("car", 0, 0, 8);
    const carR = pt("carR", 0, 0, 8, 180, -14);
    car.g.add(carR.g);
    const xG = new T.Mesh(new T.PlaneGeometry(364, 224), M.xg);
    xG.position.set(600, 234 - 112, 0);
    xG.renderOrder = 29;
    root.add(xG);
    const xB = pt("xB", 600, 0, 9);
    pt("xrF", 600, 0, 10);
    pt("pf", 1200, 0, 11);
    pt("gnF", 1800, 0, 9);
    pt("shF", 3000, 0, 10);
    pt("trF", XT, 0, 9);
    const scr = plane([-152, -368, 152, -256], 1, mX, 0, 0, 11, 0);
    scr.g.position.set(600, 0, 0);
    root.add(scr.g);
    const lid = pt("lid", 1200, -222, 10);
    const lidE = pt("lidE", 1200, -222, 10);
    const lk = [CHV, CHH].map((C, i) => {
      const s = SPECS[i ? "lkH" : "lkV"];
      const m = new T.InstancedMesh(new T.PlaneGeometry(s.b[2] - s.b[0] + 2 * MARGIN, s.b[3] - s.b[1] + 2 * MARGIN), mat(i ? "lkH" : "lkV"), C[0]);
      // the beam chain lies under the beam, the head chain on it (as the side view draws them)
      m.renderOrder = i ? 31.5 : 30.5;
      m.frustumCulled = false;
      root.add(m);
      return m;
    });
    const gB = pt("gB", 1800, 0, 11);
    const gH = pt("gH", 1800, 0, 12);
    const gInk = pt("gInk", 1800, 0, 12);
    const pR = pt("pR", 3000 - 236, -118, 9);
    const pP = pt("pP", 3000, 0, 9);
    const arm = pt("arm", 3000 + PIV[0], PIV[1], 11);
    const armH = pt("armH", 3000, 0, 12);
    const trN = plane([-80, 54, 80, 70], 1, mN, 0, 0, 10, 0);
    trN.g.position.set(XT, 0, 0);
    root.add(trN.g);
    const gears: Part[][] = [];
    const doors: Copy["doors"] = [];
    for (let j = 1; j < 6; j++) {
      gears[j] = GU.map((q, i) => pt(`gq${i}`, STX[j] + GTX + GS * q[0], GS * 27.5, 13));
      // the door swings on its left hinge; its inside face is the same plane turned round
      const g = new T.Group();
      g.position.set(STX[j] + GTX - 76 * GS, 14 * GS, 0);
      const f = plane(SPECS.dF.b, GS, mat("dF"), -76 * GS, 0, 14);
      const b = plane(SPECS.dB.b, GS, mat("dB"), -76 * GS, 0, 14);
      b.m.rotation.y = Math.PI;
      g.add(f.g, b.g);
      root.add(g);
      doors[j] = { g, f, b };
    }
    return { x: cx, root, bx, tiles: [], edgeJ, edgeC, sheet, sheetG, car, carR, cl, rl, rows, plate, xG, xB, fw, rod, ram, lid, lidE, gB, gH, gInk, lk, P: P3, L: L3, gN, arm, armH, pP, pR, tray, trN, gears, doors };
  }
  const copies = [-PER, 0, PER].map(build);
  const backTiles: T.Mesh[][] = [[], [], []];
  const backRoots = [-BKP, 0, BKP].map((x) => {
    const g = new T.Group();
    g.position.x = x;
    layB.add(g);
    return g;
  });

  // sheet faces, drawn in canvas px (2 per world unit; the sheet's top left is at -160, -200)
  const fonts = { mono: "monospace", stn: "monospace" };
  const C = { bg: "", fill: "", bg2: "", ink: "", dim: "", spot: "", ok: "", bad: "" };
  const X = (x: number) => (x + 160) * 2;
  const Yc = (y: number) => (y + 200) * 2;
  function image(cx: CanvasRenderingContext2D, im: HTMLImageElement) {
    const [x, y, w, h] = [X(-154), Yc(-194), 616, 376];
    const s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
    const sw = w / s;
    const sh = h / s;
    cx.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
  }
  function stamp(cx: CanvasRenderingContext2D) {
    cx.save();
    cx.translate(X(78), Yc(-46));
    cx.rotate(-8 / R2D);
    cx.fillStyle = C.bg2;
    cx.strokeStyle = C.spot;
    cx.lineWidth = 6;
    cx.fillRect(-116, -32, 232, 64);
    cx.strokeRect(-116, -32, 232, 64);
    cx.fillStyle = C.spot;
    cx.font = `400 46px ${fonts.stn}`;
    cx.textAlign = "center";
    cx.fillText(tx.stamp, 0, 16);
    cx.restore();
  }
  function paper(cx: CanvasRenderingContext2D, hov: boolean) {
    cx.fillStyle = C.bg2;
    cx.fillRect(0, 0, 640, 400);
    cx.strokeStyle = hov ? C.spot : C.ink;
    cx.lineWidth = hov ? 6 : 4;
    cx.strokeRect(2, 2, 636, 396);
  }
  function paintSheet(p: Pose3) {
    const cx = tS.x;
    const f = p.f;
    const im = imgs[p.k];
    const key = [p.k, p.title, p.idea?.join("|"), f < 0.13 ? 0 : f < 0.356 ? 1 : f < 0.505 ? 2 : 3, p.lit.join(), f >= 0.8525, ready(im), JSON.stringify(p.m), C.ink, C.spot, p.sheetHov].join("/");
    if (key === tS.key) return;
    tS.key = key;
    paper(cx, p.sheetHov);
    cx.strokeStyle = C.ink;
    cx.lineWidth = 2;
    cx.beginPath();
    for (const [x, y, dx, dy] of [[-152, -184, 0, -8], [152, -184, 0, -8], [152, -16, 0, 8], [-152, -16, 0, 8]]) {
      cx.moveTo(X(x), Yc(y));
      cx.lineTo(X(x + dx), Yc(y + dy));
      cx.lineTo(X(x + (x < 0 ? 8 : -8)), Yc(y + dy));
    }
    cx.stroke();
    cx.fillStyle = C.ink;
    cx.font = `600 20px ${fonts.mono}`;
    cx.textAlign = "left";
    cx.fillText(p.title, X(-138), Yc(-178));
    if (f < 0.356) {
      if (p.idea) {
        cx.font = `600 30px ${fonts.mono}`;
        p.idea.forEach((ln, i) => cx.fillText(ln, X(-138), Yc(-146 + i * 21)));
      } else {
        cx.strokeStyle = C.dim;
        cx.lineWidth = 1.5;
        cx.beginPath();
        for (const [y, x1] of [[-110, 60], [-96, 20], [-82, 80]]) {
          cx.moveTo(X(-138), Yc(y));
          cx.lineTo(X(x1), Yc(y));
        }
        cx.stroke();
      }
    }
    if (f >= 0.13 && f < 0.505)
      tx.xray.forEach((s, i) => {
        if (!p.lit[i]) return;
        const y = -150 + i * 22;
        cx.strokeStyle = C.spot;
        cx.lineWidth = 3;
        cx.beginPath();
        cx.arc(X(-138), Yc(y - 4), 14, 0, TAU);
        cx.stroke();
        cx.fillStyle = C.ink;
        cx.font = `600 20px ${fonts.mono}`;
        cx.fillText(s, X(-124), Yc(y));
      });
    if (f >= 0.356) {
      cx.strokeStyle = C.ink;
      cx.lineWidth = 2;
      const R = (x: number, y: number, w: number, h: number) => cx.strokeRect(X(x), Yc(y), w * 2, h * 2);
      R(-148, -186, 296, 14);
      R(-148, -164, 176, 92);
      cx.beginPath();
      cx.moveTo(X(-148), Yc(-164));
      cx.lineTo(X(28), Yc(-72));
      cx.moveTo(X(28), Yc(-164));
      cx.lineTo(X(-148), Yc(-72));
      cx.stroke();
      for (let i = 0; i < 4; i++) R(40, -160 + i * 14, 108 - i * 18, 6);
      R(40, -96, 56, 18);
      for (let i = 0; i < 3; i++) R(-148 + i * 102, -62, 92, 46);
    }
    // the printed rows of the cover; the halftone edge as two lighter strips
    if (im && ready(im))
      p.m.forEach((rw, j) => {
        if (rw[2] <= 0 || rw[3] <= 0) return;
        cx.save();
        cx.globalAlpha = j < 2 ? 1 : j === 2 ? 0.55 : 0.25;
        cx.beginPath();
        cx.rect(X(rw[0]), Yc(rw[1]), rw[2] * 2, rw[3] * 2);
        cx.clip();
        image(cx, im);
        cx.restore();
      });
    if (f >= 0.8525) stamp(cx);
    tS.t.needsUpdate = true;
  }
  function paintTray(hov: number) {
    tT.forEach((q, i) => {
      const im = imgs[i] ?? null;
      const key = [ready(im), C.bg2, C.ink, C.spot, hov === i].join("/");
      if (key === q.key) return;
      q.key = key;
      paper(q.x, hov === i);
      if (im && ready(im)) image(q.x, im);
      stamp(q.x);
      q.t.needsUpdate = true;
    });
  }
  function paintXray(p: Pose3) {
    const key = [Math.round(p.xp * 50), p.shown, p.lit.join(), p.xP].join("/");
    if (key === tX.key) return;
    tX.key = key;
    const cx = tX.x;
    const Xx = (x: number) => (x + 152) * 2;
    const Yx = (y: number) => (y + 368) * 2;
    cx.fillStyle = "#06182A";
    cx.fillRect(0, 0, 608, 224);
    cx.fillStyle = XRAY;
    cx.font = `600 18px ${fonts.mono}`;
    cx.globalAlpha = 0.7;
    cx.textAlign = "left";
    cx.fillText(tx.stations[1].plate, Xx(-138), Yx(-346));
    cx.textAlign = "right";
    cx.fillText(p.xP, Xx(138), Yx(-346));
    cx.globalAlpha = 1;
    cx.font = `600 22px ${fonts.mono}`;
    tx.xray.forEach((s, i) => {
      const y = -320 + i * 22;
      const on = p.shown && p.lit[i];
      cx.globalAlpha = on ? 1 : 0.32;
      cx.textAlign = "left";
      cx.fillText(s, Xx(-138), Yx(y));
      cx.textAlign = "right";
      cx.fillText(on ? tx.parts.found : p.shown && p.xp > i / 3 ? tx.parts.reading : "· · ·", Xx(138), Yx(y));
      cx.globalAlpha *= 0.2;
      cx.fillRect(Xx(-138), Yx(y + 6), 552, 4);
      cx.globalAlpha = on ? 1 : 0.32;
      cx.fillRect(Xx(-138), Yx(y + 6), 552 * (p.shown ? sg(p.xp, i * 0.31, i * 0.31 + 0.3) : 0), 4);
    });
    cx.globalAlpha = 1;
    tX.t.needsUpdate = true;
  }
  function paintCount(s: string) {
    const key = [s, C.ink].join("/");
    if (key === tN.key) return;
    tN.key = key;
    const cx = tN.x;
    cx.clearRect(0, 0, 320, 32);
    cx.fillStyle = C.ink;
    cx.font = `700 20px ${fonts.mono}`;
    cx.textAlign = "center";
    cx.fillText(s, 160, 22);
    tN.t.needsUpdate = true;
  }

  // the raster: one period of the back and middle layers in tiles, and every moving part, from the live SVG
  let R = 0;
  let rasterN = 0;
  // the tiles of the middle layer (they get the chain of shade too)
  type Tile = { m: T.Mesh; mat: PartMat; w: number; h: number; rz: number };
  let tiles: Tile[] = [];
  const v = (n: string) => getComputedStyle(host ?? document.documentElement).getPropertyValue(n).trim();
  function tileSvg(h: HTMLElement, svg: SVGSVGElement, edit: (root: SVGSVGElement) => void, x0: number, y0: number, w: number, hh: number, scale: number, css: string) {
    const root = svg.cloneNode(true) as SVGSVGElement;
    edit(root);
    root.setAttribute("class", `vc-svg ${h.className}`);
    root.setAttribute("width", String(Math.ceil(w * scale)));
    root.setAttribute("height", String(Math.ceil(hh * scale)));
    root.setAttribute("viewBox", `${x0} ${y0} ${w} ${hh}`);
    root.removeAttribute("style");
    const st = document.createElementNS(NS, "style");
    st.textContent = css;
    root.insertBefore(st, root.firstChild);
    return new XMLSerializer().serializeToString(root);
  }
  function cut(im: HTMLImageElement, x0: number, y0: number, w: number, hh: number, scale: number, tw: number, pad: number, order: number) {
    const out: Tile[] = [];
    for (let x = x0; x < x0 + w - 1; x += tw) {
      const cw = Math.min(tw, x0 + w - x);
      const a = Math.max(x0, x - pad);
      const b = Math.min(x0 + w, x + cw + pad);
      const cv = document.createElement("canvas");
      cv.width = Math.ceil((b - a) * scale);
      cv.height = Math.ceil(hh * scale);
      cv.getContext("2d")!.drawImage(im, (a - x0) * scale, 0, (b - a) * scale, hh * scale, 0, 0, cv.width, cv.height);
      const t = texOf(cv);
      const g = new T.PlaneGeometry(cw, hh);
      const uv = g.attributes.uv as T.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setX(i, lerp((x - a) / (b - a), (x + cw - a) / (b - a), uv.getX(i)));
      const mt = partMat(t);
      const m = new T.Mesh(g, mt);
      m.position.set(x + cw / 2, -(y0 + hh / 2), 0);
      m.renderOrder = 10 + order;
      out.push({ m, mat: mt, w: b - a, h: hh, rz: 0 });
    }
    return out;
  }
  const partSvg = (h: HTMLElement, key: string, defs: string, css: string, scale: number) => {
    const s = SPECS[key];
    let inner = s.src ?? "";
    if (!inner) {
      const dp = key.startsWith("d") ? (h.querySelector('[data-k="dpool"]')!.children[0].firstElementChild!.children[s.back ? 1 : 0] as Element) : h.querySelector(`[data-k="${key}"]`)!;
      const n = dp.cloneNode(true) as Element;
      n.removeAttribute("transform");
      n.removeAttribute("style");
      s.drop?.forEach((d) => n.querySelector(`[data-k="${d}"]`)?.remove());
      if (s.ho) n.querySelectorAll(".vc-door").forEach((e) => e.classList.add("vc-ho"));
      inner = new XMLSerializer().serializeToString(n);
    }
    const k = s.s ?? 1;
    const b = s.b;
    const w = (b[2] - b[0] + 2 * MARGIN) * k;
    const hh = (b[3] - b[1] + 2 * MARGIN) * k;
    return `<svg xmlns="${NS}" class="vc-svg ${h.className}" width="${Math.ceil(w * scale)}" height="${Math.ceil(hh * scale)}" viewBox="0 0 ${w} ${hh}"><style>${css}</style>${defs}<g transform="scale(${k}) translate(${MARGIN - b[0]},${MARGIN - b[1]})">${inner}</g></svg>`;
  };
  async function raster() {
    if (!host) return;
    const h = host;
    const n = ++rasterN;
    const fams = [v("--f-mono"), v("--f-stn")].flatMap((s) => s.split(",")).map((s) => s.replace(/["']/g, "").trim());
    fontCss ??= fontFaces(fams);
    const css = rasterCss(h) + (await fontCss);
    if (n !== rasterN) return;
    const sM = h.querySelector<SVGSVGElement>(".vc-lay .vc-svg:nth-child(2)")!;
    const sB = h.querySelector<SVGSVGElement>(".vc-lay .vc-svg:nth-child(1)")!;
    const defs = new XMLSerializer().serializeToString(sM.querySelector("defs")!);
    const midS = tileSvg(h, sM, (root) => {
      root.querySelectorAll(".vc-cp, .vc-cl").forEach((e) => e.remove());
      HIDE.forEach((k) => root.querySelectorAll(`[data-k="${k}"]`).forEach((e) => e.setAttribute("display", "none")));
      root.querySelector("[data-k=dpool]")?.setAttribute("display", "none");
      ["gnd", "mid"].forEach((k) => root.querySelector(`[data-k="${k}"]`)?.removeAttribute("transform"));
      ["pb", "pf"].forEach((k) => root.querySelector(`[data-k="${k}"]`)?.setAttribute("transform", "translate(1200,0)"));
      const use = document.createElementNS(NS, "use");
      use.setAttribute("href", `#${root.querySelector("[data-k=mid] > defs > g")!.id}`);
      root.querySelector("[data-k=mid]")!.insertBefore(use, root.querySelector("[data-k=mid] > defs"));
    }, XB0 - 60, -396, PER, 504, R, css);
    const backS = tileSvg(h, sB, (root) => root.querySelector("[data-k=bk]")?.removeAttribute("transform"), -1760, -450, BKP, 560, R * 0.7, css);
    const keys = Object.keys(SPECS);
    const ims = await Promise.all([svgImage(midS), svgImage(backS), ...keys.map((k) => svgImage(partSvg(h, k, defs, css, R)))]);
    if (n !== rasterN) return;
    const [mid, back] = ims;
    const gone = [...copies.flatMap((q) => q.tiles), ...backTiles.flat()];
    gone.forEach((m) => {
      m.removeFromParent();
      m.geometry.dispose();
      (m.material as PartMat).uniforms.map.value?.dispose();
      (m.material as T.Material).dispose();
    });
    tiles = [];
    if (mid) {
      const ts = cut(mid, XB0 - 60, -396, PER, 504, R, 550, 24, 0);
      copies.forEach((q, i) => {
        q.tiles = ts.map((t) => (i ? t.m.clone() : t.m));
        q.tiles.forEach((m) => q.root.add(m));
      });
      tiles = ts;
    }
    if (back) {
      const ts = cut(back, -1760, -450, BKP, 560, R * 0.7, 660, 24, -5);
      backRoots.forEach((g, i) => {
        backTiles[i] = ts.map((t) => (i ? t.m.clone() : t.m));
        backTiles[i].forEach((m) => g.add(m));
      });
    }
    keys.forEach((k, i) => {
      const im = ims[i + 2];
      TEX[k]?.dispose();
      if (!im) return;
      const cv = document.createElement("canvas");
      cv.width = im.naturalWidth;
      cv.height = im.naturalHeight;
      cv.getContext("2d")!.drawImage(im, 0, 0);
      TEX[k] = texOf(cv);
      if (mats[k]) mats[k].uniforms.map.value = TEX[k];
    });
  }

  let halt = false;
  let vw = "";
  function theme() {
    Object.assign(C, { bg: v("--bg"), fill: v("--p-fill"), bg2: v("--p-bg2"), ink: v("--p-ink"), dim: v("--p-dim"), spot: v("--p-spot"), ok: v("--p-ok"), bad: v("--bad") });
    fonts.mono = v("--f-mono") || "monospace";
    fonts.stn = v("--f-stn") || "monospace";
    vw = document.documentElement.dataset.view ?? "bp";
    const pp = vw === "pp";
    const mt = vw === "mt";
    // the side tone of the parts: a shade of the part colour, darker than the front face
    U.uShade.value.copy(mt ? mix(C.ink, C.fill, 0.32) : pp ? mix(C.ink, C.fill, 0.18) : mix(C.fill, C.bg, 0.45));
    U.uInk.value.set(C.ink);
    U.uSpot.value.set(C.spot);
    U.uQuiet.value.copy(mix(C.dim, C.ink, 0.55));
    M.top.color.set(pp ? C.fill : C.bg2);
    M.back.color.set(pp ? C.bg2 : C.fill);
    M.shade.color.copy(pp ? mix(v("--ink"), C.bg, 0.1) : new T.Color(C.bg));
    M.pool.color.set(pp ? v("--bg2") : v("--ink"));
    M.pool.opacity = pp ? 1 : 0.12;
    const [g1, a1] = rgba(v("--grid"));
    const [g2, a2] = rgba(v("--grid2"));
    for (const gm of [floorM, wallM]) {
      gm.uniforms.uG1.value.set(g1.r, g1.g, g1.b, a1);
      gm.uniforms.uG2.value.set(g2.r, g2.g, g2.b, a2);
    }
    floorM.uniforms.uBase.value.set(pp ? v("--bg") : v("--bg2"));
    wallM.uniforms.uBase.value.set(pp ? v("--bg2") : v("--bg"));
    const rp = (q: ReturnType<typeof rep>, draw: (x: CanvasRenderingContext2D) => void) => {
      q.x.clearRect(0, 0, q.c.width, q.c.height);
      draw(q.x);
      q.t.needsUpdate = true;
    };
    rp(tCl, (x) => {
      x.fillStyle = C.ink;
      x.fillRect(0, 0, 14, 8);
    });
    rp(tHat, (x) => {
      x.fillStyle = pp ? C.bg2 : C.fill;
      x.fillRect(0, 0, 64, 64);
      x.strokeStyle = C.dim;
      x.lineWidth = 8;
      x.beginPath();
      for (const d of [-64, 0, 64]) {
        x.moveTo(d, 64);
        x.lineTo(d + 64, 0);
      }
      x.stroke();
    });
    rp(tStr, (x) => {
      x.fillStyle = pp ? C.fill : C.bg2;
      x.fillRect(0, 0, 24, 8);
      x.fillStyle = C.dim;
      x.fillRect(0, 0, 4, 8);
    });
    litJ = -2;
    tS.key = tX.key = tN.key = "";
    tT.forEach((q) => (q.key = ""));
    if (R) void raster();
  }
  // the box edges: dim, ink on the active station (its top in the spot colour)
  let litJ = -2;
  const cDim = new T.Color();
  const cInk = new T.Color();
  const cSpot = new T.Color();
  function light(lx: number) {
    const cc = Math.round(lx / PER);
    const j = STX.findIndex((x) => Math.abs(cc * PER + x - lx) < 1);
    const key = cc * 8 + j;
    if (key === litJ) return;
    litJ = key;
    cDim.set(C.dim);
    cInk.set(C.ink);
    cSpot.set(C.spot);
    copies.forEach((q) => {
      const on = Math.round(q.x / PER) === cc;
      const a = q.edgeC;
      q.edgeJ.forEach((ej, i) => {
        const col = on && ej === j ? cInk : cDim;
        a.setXYZ(i * 2, col.r, col.g, col.b);
        a.setXYZ(i * 2 + 1, col.r, col.g, col.b);
      });
      a.needsUpdate = true;
    });
  }

  let W = 0;
  let H = 0;
  let zv = -1;
  const v3 = new T.Vector3();
  const shift = new T.Vector2();
  function view(cm: Cam3) {
    if (cm.W !== W || cm.H !== H) {
      W = cm.W;
      H = cm.H;
      gl.setSize(W, H, false);
    }
    // the raster resolution follows the 3D framing (never more than 2.2 px per world unit)
    const want = Math.min(2.2, Math.max(1, cm.se3 * Math.min(2, devicePixelRatio || 1)));
    if (!R || Math.abs(Math.log(want / R)) > 0.3) {
      R = want;
      void raster();
    }
    const z = cm.z;
    const { axe, oye, se } = cm;
    const fy = oye + 104 * se;
    const ox = W / 2;
    // the eye: PSP px before the floor line at the middle of the view, turned by the tilt and the yaw (the lab's CSS perspective)
    const rx = (-cm.pitch * z) / R2D;
    const ry = (-cm.yaw * z) / R2D;
    rig.position.set(ox, -fy, 0);
    rig.rotation.set(rx, -ry, 0, "YXZ");
    const n = 20;
    const psp = cm.psp;
    camera.position.z = psp;
    camera.projectionMatrix.makePerspective((-ox * n) / psp, ((W - ox) * n) / psp, (fy * n) / psp, ((fy - H) * n) / psp, n, 40000);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    lay.position.set(axe - cm.cam * se, -oye, 0);
    lay.scale.setScalar(se);
    layB.position.set(axe - cm.cam * se * 0.6, -oye, -DB3 * se * z);
    layB.scale.setScalar(se);
    U.uLay.value.set(lay.position.x, se, lay.position.y);
    // the hatch on the cut ends: one tile per 10 px on screen, as the lab's gradient
    tHat.t.repeat.setScalar(se);
    // depth comes with the swing: the box faces, the floor and the back layer are flat at z = 0
    copies.forEach((q) => (q.bx.scale.z = Math.max(1e-3, z)));
    floor.position.set(cm.cam, -104, (-DB3 + (DB3 + DF3 + 500) / 2) * z);
    floor.scale.z = Math.max(1e-3, z);
    floorM.uniforms.uZ0.value = DB3 * z;
    wall.position.x = cm.cam * 0.6;
    wall.position.z = -4 * z;
    pool.position.z = 60 * z;
    pool.scale.z = Math.max(1e-3, z);
    // thickness: the chain of dark copies shifts toward the side the eye sees (in the drawing's own plane)
    shift.set(-XT2 * z * Math.tan(ry), XT2 * z * Math.tan(rx));
    scene.updateMatrixWorld();
    const zs = sg(z, 0, 0.3).toFixed(3);
    if (zs !== String(zv)) {
      zv = +zs;
      canvas.style.opacity = zs;
      if (fogEl) fogEl.style.opacity = z.toFixed(3);
    }
  }
  // a world point of the side view (y down) → px in the hero
  function project(wx: number, wy: number, wz = 0) {
    v3.set(wx, -wy, wz);
    lay.localToWorld(v3).project(camera);
    return [((v3.x + 1) / 2) * W, ((1 - v3.y) / 2) * H];
  }
  // the chain step of a part: the shift turned into its own frame, in texture units
  const step = (p: { mat: PartMat; w: number; h: number; rz: number }, k = 1) => {
    // the part turned by rz (Y up) sees the shift (x right, y down) turned back by -rz
    const cs = Math.cos(p.rz);
    const sn = Math.sin(p.rz);
    const dx = shift.x * cs - shift.y * sn;
    const dy = shift.x * sn + shift.y * cs;
    p.mat.uniforms.uStep.value.set((dx * k) / p.w / 16, (-dy * k) / p.h / 16);
  };

  let poolX: number | null = null;
  const im4 = new T.Matrix4();
  function render(p: Pose3, dt: number, activeX: number) {
    // nothing to draw while the canvas is still invisible (the first instant of the swing)
    if (zv <= 0) return;
    if (p.halt !== halt) {
      halt = p.halt;
      theme();
    }
    paintSheet(p);
    paintTray(p.tHov);
    paintXray(p);
    paintCount(p.trN);
    poolX = poolX == null || !dt || Math.abs(activeX - poolX) > 3000 ? activeX : poolX + (activeX - poolX) * Math.min(1, dt * 3);
    pool.position.x = poolX;
    light(activeX);
    // the hover light and the quiet neighbours, in unwrapped world x
    const aj = STX.findIndex((x) => Math.abs(activeX - x - PER * Math.round((activeX - x) / PER)) < 1);
    const hx = p.hl >= 0 ? STX[p.hl] + PER * Math.round((activeX - STX[p.hl]) / PER) : null;
    U.uRange.value.set(hx == null ? 1e9 : hx + SPAN[p.hl][0], hx == null ? 1e9 : hx + SPAN[p.hl][1], aj < 0 ? -1e9 : activeX + SPAN[aj][0], aj < 0 ? 1e9 : activeX + SPAN[aj][1]);
    const [sx, sy, sr, ssy] = p.sheet;
    const cr = crank(p.th);
    const lidC = Math.sqrt(Math.max(0, 1 - p.lid * p.lid));
    const rodA = Math.atan2(cr.ram - cr.py, 275 - cr.px) * R2D;
    const links = [chainLinks(252, 0, 0, 1, -1, 0, CHV, -60, p.bv), chainLinks(0, -10, 1, 0, 0, -1, CHH, 193, p.hv)];
    for (const q of copies) {
      const cc = Math.round(q.x / PER);
      q.sheetG.position.set(sx, -sy, 0);
      q.sheetG.rotation.z = -sr / R2D;
      q.sheet.rz = -sr / R2D;
      q.sheet.g.scale.y = Math.max(0.02, ssy);
      at(q.car, p.car[0], p.car[1], p.car[2]);
      q.carR.g.rotation.z = -p.carR / R2D;
      q.carR.rz = q.car.rz + q.carR.g.rotation.z;
      q.rl.forEach((m) => {
        m.g.rotation.z = -p.cs * RRA;
        m.rz = m.g.rotation.z;
      });
      q.rows.forEach((m, i) => (m.g.visible = i < p.left));
      q.plate.g.visible = p.left > 0;
      q.plate.g.position.y = 276 + (p.left - 1) * 6;
      q.xB.g.position.x = 600 + lerp(-172, 172, ez(p.xp));
      q.xB.mat.uniforms.uOpacity.value = p.beam;
      (q.xG.material as T.MeshBasicMaterial).opacity = 0.14 + 0.34 * p.beam;
      q.fw.g.rotation.z = -p.th;
      q.fw.rz = -p.th;
      at(q.rod, 1200 + cr.px, cr.py, rodA);
      q.ram.g.position.y = -cr.ram;
      q.lid.g.scale.y = Math.max(0.001, p.lid);
      q.lidE.g.position.y = 222 - 218 * p.lid;
      q.lidE.g.scale.y = Math.max(0.001, lidC);
      q.gB.g.position.y = -p.bv;
      q.gH.g.position.set(1800 + p.hv, -p.bv, 0);
      q.gInk.g.position.copy(q.gH.g.position);
      q.gInk.g.visible = p.ink;
      q.lk.forEach((m, i) => {
        links[i].forEach(([lx, ly, tx2, ty], j) => {
          im4.makeRotationZ(-Math.atan2(ty, tx2));
          im4.setPosition(1800 + lx, -(ly + (i ? p.bv : 0)), 0);
          m.setMatrixAt(j, im4);
        });
        m.instanceMatrix.needsUpdate = true;
      });
      q.P.forEach((m, i) => (m.g.position.y = -p.probes[i]));
      q.L.forEach((m, i) => (m.mat = m.m.material = mat(p.lamps[i] ? "L1" : "L0")));
      q.gN.g.rotation.z = -p.needle / R2D;
      q.gN.rz = q.gN.g.rotation.z;
      q.arm.g.rotation.z = -p.arm / R2D;
      q.arm.rz = q.arm.g.rotation.z;
      at(q.armH, 3000 + p.head[0], p.head[1], p.head[2]);
      q.pP.g.position.x = 3000 + p.push;
      q.pR.g.scale.x = Math.max(0.001, (p.push - 10 + 236) / 60);
      q.tray.forEach((t, i) => {
        t.g.visible = i < p.tn;
        t.g.position.y = -72 + p.lift[i];
        t.g.rotation.z = -SLOT[i][1] / R2D;
        t.rz = t.g.rotation.z;
      });
      for (let j = 1; j < 6; j++) {
        const [g0, g1, g2] = q.gears[j];
        g0.g.rotation.z = -p.ga / R2D;
        g1.g.rotation.z = -(15 - (p.ga * 4) / 3) / R2D;
        g2.g.rotation.z = -(p.ga * 2) / R2D;
        q.gears[j].forEach((g) => (g.rz = g.g.rotation.z));
        const d = q.doors[j];
        const a = p.door(cc, j);
        const ho = p.dHov(cc, j);
        d.g.rotation.y = -a / R2D;
        d.f.mat = d.f.m.material = mat(ho ? "dFh" : "dF");
        d.b.mat = d.b.m.material = mat(ho ? "dBh" : "dB");
        // an open door turns out of the drawing's plane: its side fades with the angle
        d.g.userData.k = Math.max(0, Math.cos(a / R2D));
      }
    }
    // the belt cleats scroll in texture space (one cleat every 40 units)
    mCl[0].uniforms.uUv.value.set(-p.bo / 40, 0, LT / 40, 1);
    mCl[1].uniforms.uUv.value.set(p.bo / 40, 0, LT / 40, 1);
    for (const p2 of parts) step(p2, p2.g.parent?.userData.k ?? 1);
    for (const t of tiles) step(t);
    for (const q of copies) for (const m of q.lk) step({ mat: m.material as PartMat, w: (m.geometry as T.PlaneGeometry).parameters.width, h: (m.geometry as T.PlaneGeometry).parameters.height, rz: 0 });
    gl.render(scene, camera);
  }

  return {
    view,
    project,
    render,
    theme,
    mount(h: HTMLElement, before: Element) {
      host = h;
      canvas.className = "vc-3d";
      fogEl = document.createElement("div");
      fogEl.className = "vc-fog";
      h.insertBefore(canvas, before);
      h.insertBefore(fogEl, before);
      theme();
    },
    destroy() {
      rasterN++;
      canvas.remove();
      fogEl?.remove();
      scene.traverse((n) => {
        const m = n as T.Mesh;
        m.geometry?.dispose();
      });
      [...Object.values(M), ...Object.values(mats), ...mCl, mS, mX, mN, ...mT, floorM, wallM].forEach((m) => m.dispose());
      [tS, tX, tN, tCl, tHat, tStr, ...tT].forEach((q) => q.t.dispose());
      Object.values(TEX).forEach((t) => t?.dispose());
      [...copies.flatMap((q) => q.tiles), ...backTiles.flat()].forEach((m) => (m.material as PartMat).uniforms.map.value?.dispose());
    },
  };
}
