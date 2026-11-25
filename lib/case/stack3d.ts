import * as T from "three";
import { cssVar, type Kit } from "@/lib/gl/kit";
import { clamp, ez, lerp, sg } from "@/lib/machine/math";
import { reduceMotion as reduce } from "@/lib/view";

// The case study object: five plates (idea, design, build, test, ship) that pull apart. Port of the lab's case.js scene.
// Orthographic camera, outlines as thin instanced boxes, token colours, a halftone print sweep on the cover.

T.ColorManagement.enabled = false;
const Wd = 520;
const Dp = 325;
const REST = { sw: 720, sh: 500, yaw: -0.06, pitch: 1.2, x: 0, y: 0 };
const OPEN = { sw: 1080, sh: 960, yaw: -0.62, pitch: 0.46, x: 70, y: -50 };
// the old renderer's lights in today's units
const PI = Math.PI;
const PRINT_S = 0.9;

// print material: left of the edge p (0..1) the cover is printed (halftone), right of it a wireframe
const VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const FS = `uniform sampler2D map; uniform vec4 fit; uniform float p; uniform vec2 size; uniform vec3 paper; uniform vec3 ink; uniform vec3 spot;
varying vec2 vUv;
vec3 img(vec2 uv){ return texture2D(map, uv * fit.xy + fit.zw).rgb; }
float rect(vec2 q, vec2 c, vec2 h){ vec2 d = abs(q - c) - h; float o = max(d.x, d.y); return 1.0 - smoothstep(1.0, 3.0, abs(o)); }
void main(){
  vec2 px = vUv * size; vec2 u = size / vec2(990.0, 615.0); float edge = p * size.x; vec3 col;
  if (px.x > edge) {
    float w = max(max(rect(px, vec2(495.0, 562.0) * u, vec2(455.0, 24.0) * u), rect(px, vec2(330.0, 268.0) * u, vec2(290.0, 218.0) * u)), max(rect(px, vec2(800.0, 380.0) * u, vec2(155.0, 106.0) * u), rect(px, vec2(800.0, 156.0) * u, vec2(155.0, 106.0) * u)));
    col = mix(paper, ink, w * 0.9);
  } else {
    float k = clamp((edge - px.x) / (size.x * 0.28), 0.0, 1.0);
    float cell = 11.0 * u.x; vec2 c = (floor(px / cell) + 0.5) * cell; vec3 sc = img(c / size);
    float r = cell * mix(0.18, 0.76, k); float m = 1.0 - smoothstep(r - 1.0, r + 1.0, length(px - c));
    col = mix(mix(paper, sc, m), img(vUv), smoothstep(0.72, 1.0, k));
  }
  col = mix(col, spot, (1.0 - smoothstep(1.5, 4.0, abs(px.x - edge))) * step(0.001, p) * step(p, 0.999));
  gl_FragColor = vec4(col, 1.0);
}`;

export type StackOpts = {
  stage: HTMLElement;
  labels: HTMLElement[];
  sep: HTMLElement | null;
  cover: string;
  stack: string[];
  sel: number;
  // the canvas asks the page: pick a layer, or set the separation (drag)
  onPick: (n: number) => void;
  onApart: (v: number, dragging: boolean) => void;
  // the cover texture is in and drawn: the static image can go; false = it failed
  onReady: (ok: boolean) => void;
};
export type Stack = ReturnType<typeof createStack>;

export function createStack(kit: Kit, o: StackOpts) {
  const { gl, canvas } = kit;
  const { stage } = o;
  gl.outputColorSpace = T.LinearSRGBColorSpace;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;
  let W = 1;
  let H = 1;
  // the lab sized lines from the viewport (its canvas filled the screen first)
  const LW = clamp(2 / Math.min(innerWidth / 1500, innerHeight / 840), 2, 5);

  const off = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
  const M = {
    fill: new T.MeshLambertMaterial(off),
    bg2: new T.MeshLambertMaterial(off),
    spot: new T.MeshLambertMaterial(off),
    okF: new T.MeshLambertMaterial(off),
    badF: new T.MeshLambertMaterial(off),
    ink: new T.MeshBasicMaterial(),
    dim: new T.MeshBasicMaterial(),
    spotL: new T.MeshBasicMaterial(),
    shade: new T.ShadowMaterial({ opacity: 0.26 }),
  };
  const geos: T.BufferGeometry[] = [];
  const g = <G extends T.BufferGeometry>(x: G) => (geos.push(x), x);
  const UB = g(new T.BoxGeometry(1, 1, 1));
  const box = (w: number, h: number, d: number) => g(new T.BoxGeometry(w, h, d));

  // outline of a shape as thin boxes: a constant line width in an orthographic view
  const edges = (geo: T.BufferGeometry, mat: T.Material, r = LW) => {
    const e = new T.EdgesGeometry(geo, 28);
    const p = e.attributes.position;
    const n = p.count / 2;
    const m = new T.InstancedMesh(UB, mat, n);
    const a = new T.Vector3(), b = new T.Vector3(), mid = new T.Vector3(), d = new T.Vector3(), sc = new T.Vector3();
    const q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), X = new T.Matrix4();
    for (let i = 0; i < n; i++) {
      a.fromBufferAttribute(p, i * 2);
      b.fromBufferAttribute(p, i * 2 + 1);
      mid.addVectors(a, b).multiplyScalar(0.5);
      d.subVectors(b, a);
      const len = d.length();
      if (len < 1e-6) d.set(0, 1, 0);
      else d.multiplyScalar(1 / len);
      q.setFromUnitVectors(up, d);
      sc.set(r, len + r, r);
      X.compose(mid, q, sc);
      m.setMatrixAt(i, X);
    }
    m.instanceMatrix.needsUpdate = true;
    m.frustumCulled = false;
    e.dispose();
    return m;
  };
  // a part = faces (they cast and take shadows) + outline
  const part = (geo: T.BufferGeometry, face: T.Material) => {
    const p = new T.Group();
    const f = new T.Mesh(geo, face);
    f.castShadow = f.receiveShadow = true;
    p.add(f, edges(geo, M.ink));
    return p;
  };
  const put = (parent: T.Object3D, x: T.Object3D, px: number, py: number, pz: number) => (x.position.set(px, py, pz), parent.add(x), x);

  // scene, orthographic camera, ambient + sun, the mat that only shows shadows
  const scene = new T.Scene();
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, -6000, 8000);
  const tgt = new T.Vector3();
  scene.add(new T.AmbientLight(0xffffff, 0.86 * PI));
  const sun = new T.DirectionalLight(0xffffff, 0.32 * PI);
  sun.position.set(500, 1000, 900);
  scene.add(sun, sun.target);
  const sr = OPEN.sh * 0.75;
  Object.assign(sun.shadow.camera, { left: -sr, right: sr, top: sr, bottom: -sr, near: 1, far: 5000 });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0015;
  const floor = new T.Mesh(g(new T.PlaneGeometry(2400, 2400)), M.shade);
  floor.rotation.x = -PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const L: T.Group[] = [];
  const layer = () => {
    const x = new T.Group();
    scene.add(x);
    L.push(x);
    return x;
  };
  // 10 idea: notes on a plate
  let l = layer();
  l.add(part(box(Wd, 8, Dp), M.bg2));
  for (const [z, w] of [[-100, 400], [-60, 440], [-20, 330], [20, 220]]) put(l, new T.Mesh(box(w, 2, 12), M.dim), -Wd / 2 + 36 + w / 2, 5, z);
  // 20 design: a wireframe
  l = layer();
  l.add(part(box(Wd, 8, Dp), M.bg2));
  for (const [w, h, x, z] of [[470, 36, 0, -122], [290, 196, -90, 26], [150, 88, 160, -28], [150, 88, 160, 80]]) {
    const e = edges(g(new T.PlaneGeometry(w, h)), M.ink);
    e.rotation.x = -PI / 2;
    put(l, e, x, 5, z);
  }
  // 30 build: one block for each stack item, the first in the spot colour
  l = layer();
  l.add(part(box(Wd, 8, Dp), M.bg2));
  const k = o.stack.length;
  const bw = k ? (Wd - 60 - (k - 1) * 28) / k : 0;
  o.stack.forEach((_, i) => {
    const x = -Wd / 2 + 30 + bw / 2 + i * (bw + 28);
    put(l, part(box(bw, 26, 90), i ? M.fill : M.spot), x, 17, 0);
    if (i) put(l, new T.Mesh(box(28, 3, 4), M.ink), x - bw / 2 - 14, 17, 0);
  });
  // 40 test: an open frame with three lamps, one red
  l = layer();
  l.add(edges(box(Wd, 8, Dp), M.ink));
  [M.okF, M.okF, M.badF].forEach((m, n) => put(l, part(g(new T.CylinderGeometry(11, 11, 10, 14)), m), Wd / 2 - 34 - n * 36, 4, -Dp / 2 + 30));
  // 50 ship: the printed cover on top
  l = layer();
  l.add(part(box(Wd, 8, Dp), M.bg2));
  const tex = new T.Texture();
  const U = {
    map: { value: tex },
    fit: { value: new T.Vector4(1, 1, 0, 0) },
    p: { value: 0 },
    size: { value: new T.Vector2(990, 615) },
    paper: { value: new T.Color() },
    ink: { value: new T.Color() },
    spot: { value: new T.Color() },
  };
  const pm = new T.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS });
  const cover = new T.Mesh(g(new T.PlaneGeometry(Wd - 10, Dp - 10)), pm);
  cover.rotation.x = -PI / 2;
  put(l, cover, 0, 5, 0);

  // state: e = separation, et = its target, pt = print progress (< 0 = waiting), hx/hy = pointer tilt, hov = layer under the pointer
  const s = { e: 0, et: 0, pt: 1.4, hx: 0, hy: 0, thx: 0, thy: 0, hov: -1, held: -1, sel: o.sel, sw: REST.sw, sh: REST.sh, yaw: REST.yaw, pitch: REST.pitch };
  const hs = [1, 1, 1, 1, 1];
  let ready = false;
  const t0 = performance.now();
  // a 16:10 crop of the cover
  new T.ImageLoader().setCrossOrigin("anonymous").load(
    o.cover,
    (im) => {
      if (dead) return;
      tex.image = im;
      tex.minFilter = T.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      const ai = im.width / im.height;
      const rx = ai > 1.6 ? 1.6 / ai : 1;
      const ry = ai > 1.6 ? 1 : ai / 1.6;
      U.fit.value.set(rx, ry, (1 - rx) / 2, (1 - ry) / 2);
      // the print waits a moment so the zoom morph lands first
      s.pt = reduce() ? 1.4 : (-Math.max(0.25, 0.6 - (performance.now() - t0) / 1000) * 1.4) / PRINT_S;
      ready = true;
    },
    undefined,
    () => !dead && o.onReady(false),
  );

  const paint = () => {
    M.fill.color.set(cssVar("--p-fill"));
    M.bg2.color.set(cssVar("--p-bg2"));
    M.spot.color.set(cssVar("--spot"));
    M.okF.color.set(cssVar("--ok"));
    M.badF.color.set(cssVar("--bad"));
    M.ink.color.set(cssVar("--p-ink"));
    M.dim.color.set(cssVar("--p-dim"));
    M.spotL.color.set(cssVar("--spot"));
    U.paper.value.set(cssVar("--p-bg2"));
    U.ink.value.set(cssVar("--p-ink"));
    U.spot.value.set(cssVar("--spot"));
    const sh = cssVar("--p-shadow") === "1";
    sun.castShadow = sh;
    floor.visible = sh;
  };
  paint();

  const fitCam = () => {
    const z = Math.min(W / s.sw, H / s.sh);
    Object.assign(cam, { left: -W / 2 / z, right: W / 2 / z, top: H / 2 / z, bottom: -H / 2 / z });
    cam.updateProjectionMatrix();
    const cp = Math.cos(s.pitch);
    cam.position.set(tgt.x + 2000 * Math.sin(s.yaw) * cp, tgt.y + 2000 * Math.sin(s.pitch), tgt.z + 2000 * Math.cos(s.yaw) * cp);
    cam.lookAt(tgt);
    cam.updateMatrixWorld();
  };
  // the pose for a separation e (0 = finished object, 1 = layers apart)
  const pose = () => {
    const e = ez(s.e);
    s.sw = lerp(REST.sw, OPEN.sw, e);
    s.sh = lerp(REST.sh, OPEN.sh, e);
    tgt.set(lerp(REST.x, W < 640 ? 210 : OPEN.x, e), lerp(REST.y, OPEN.y, e), 0);
    s.yaw = lerp(REST.yaw, OPEN.yaw, e) + s.hx * 0.22 * e;
    s.pitch = lerp(REST.pitch, OPEN.pitch, e) - s.hy * 0.12 * e;
    fitCam();
    const gap = 14 + 132 * s.e;
    L.forEach((x, n) => {
      x.scale.setScalar(hs[n]);
      x.position.set((n % 2 ? 1 : -1) * 18 * s.e + (n === s.sel ? 46 * s.e : 0), (n - 2) * gap, 0);
    });
    floor.position.y = -2 * gap - 8;
  };
  const v = new T.Vector3();
  const anchor = new T.Vector3(Wd / 2 + 14, 0, Dp / 2);
  const place = () => {
    scene.updateMatrixWorld();
    o.labels.forEach((el, n) => {
      v.copy(anchor);
      L[n].localToWorld(v);
      v.project(cam);
      el.style.transform = `translate(${(((v.x + 1) / 2) * W).toFixed(1)}px,${(((1 - v.y) / 2) * H).toFixed(1)}px)`;
    });
  };

  // the selected or hovered layer gets spot outlines
  const hi = () =>
    L.forEach((x, n) =>
      x.traverse((c) => {
        if (!(c instanceof T.InstancedMesh)) return;
        c.userData.m0 ??= c.material;
        c.material = n === s.sel || n === s.hov ? M.spotL : c.userData.m0;
      }),
    );
  const setHov = (n: number) => {
    if (n === s.hov) return;
    s.hov = n;
    canvas.style.cursor = n >= 0 ? "pointer" : "";
    hi();
  };
  // which layer is under the pointer (only when the layers are apart)
  const ray = new T.Raycaster();
  const v2 = new T.Vector2();
  const pick = (nx: number, ny: number) => {
    if (s.et < 0.5 || s.e < 0.4) return -1;
    v2.set(nx, -ny);
    ray.setFromCamera(v2, cam);
    for (let x: T.Object3D | null = ray.intersectObjects(L, true)[0]?.object ?? null; x; x = x.parent) {
      const n = L.indexOf(x as T.Group);
      if (n >= 0) return n;
    }
    return -1;
  };

  let sepTxt = "";
  const update = (dt: number) => {
    const rd = reduce();
    s.e += (s.et - s.e) * (rd ? 1 : Math.min(1, dt * 4));
    if (s.et < 0.5 && s.hov >= 0 && s.held < 0) setHov(-1);
    hs.forEach((x, n) => (hs[n] = x + ((n === s.hov && !rd ? 1.04 : 1) - x) * Math.min(1, dt * 10)));
    const tx = rd ? 0 : s.thx;
    const ty = rd ? 0 : s.thy;
    s.hx += (tx - s.hx) * (rd ? 1 : Math.min(1, dt * 5));
    s.hy += (ty - s.hy) * (rd ? 1 : Math.min(1, dt * 5));
    pose();
    if (ready && s.pt < 1.4) s.pt = rd ? 1.4 : Math.min(1.4, s.pt + (dt * 1.4) / PRINT_S);
    U.p.value = Math.max(0, s.pt);
    const op = sg(s.e, 0.2, 0.5).toFixed(2);
    const vis = s.e > 0.2 ? "visible" : "hidden";
    for (const el of o.labels) {
      el.style.opacity = op;
      el.style.visibility = vis;
    }
    const t = s.e.toFixed(2);
    if (o.sep && t !== sepTxt) o.sep.textContent = sepTxt = t;
    place();
  };

  // size, loop, input
  const size = () => {
    W = Math.max(1, stage.clientWidth);
    H = Math.max(1, stage.clientHeight);
    gl.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    gl.setSize(W, H, false);
  };
  canvas.className = "cs-gl";
  canvas.style.cssText = "";
  stage.insertBefore(canvas, stage.firstChild);
  size();
  const ro = new ResizeObserver(size);
  ro.observe(stage);
  let onScreen = true;
  const io = new IntersectionObserver(([x]) => (onScreen = x.isIntersecting));
  io.observe(stage);
  let dead = false;
  let raf = 0;
  let last = performance.now();
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    if (document.hidden || !onScreen) return;
    update(dt);
    gl.render(scene, cam);
    if (ready && !shown) {
      shown = true;
      o.onReady(true);
    }
  };
  let shown = false;
  raf = requestAnimationFrame(frame);

  const nxy = (e: PointerEvent): [number, number] => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1];
  };
  let drag: { y: number; touch: boolean; moved: number } | null = null;
  const down = (e: PointerEvent) => {
    drag = { y: e.clientY, touch: e.pointerType === "touch", moved: 0 };
    if (!drag.touch)
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {}
  };
  const move = (e: PointerEvent) => {
    const [nx, ny] = nxy(e);
    if (e.pointerType !== "touch") {
      s.thx = nx;
      s.thy = ny;
      s.held = -1;
      setHov(pick(nx, ny));
    }
    if (!drag) return;
    const dy = e.clientY - drag.y;
    drag.y = e.clientY;
    drag.moved += Math.abs(dy) + Math.abs(e.movementX || 0);
    // mouse and pen pull the layers apart; a touch drag stays the page scroll
    if (!drag.touch) o.onApart(clamp(s.et - dy / 260, 0, 1), true);
  };
  const end = (e: PointerEvent) => {
    if (!drag) return;
    // a drag snaps open or shut (a touch drag was the page scroll); a tap picks
    if (drag.moved >= 6) {
      if (!drag.touch) o.onApart(s.et > 0.4 ? 1 : 0, false);
    } else if (e.type === "pointerup") {
      const n = pick(...nxy(e));
      if (n >= 0) o.onPick(n === s.sel ? -1 : n);
    }
    drag = null;
  };
  const leave = () => s.held < 0 && setHov(-1);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("pointerleave", leave);

  return {
    paint,
    et: () => s.et,
    apart(v: number, instant = false) {
      s.et = v;
      if (instant) s.e = v;
    },
    select(n: number) {
      s.sel = n;
      hi();
    },
    // debug: hold the hover look of one layer
    hold(n: number) {
      s.held = n;
      setHov(n);
      hs[n] = 1.04;
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", end);
      canvas.removeEventListener("pointercancel", end);
      canvas.removeEventListener("pointerleave", leave);
      canvas.style.cursor = "";
      canvas.remove();
      o.labels.forEach((el) => (el.style.cssText = ""));
      gl.shadowMap.enabled = false;
      sun.shadow.dispose();
      scene.traverse((c) => c instanceof T.InstancedMesh && c.dispose());
      geos.forEach((x) => x.dispose());
      Object.values(M).forEach((m) => m.dispose());
      pm.dispose();
      tex.dispose();
    },
  };
}
