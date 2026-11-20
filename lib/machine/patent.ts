import { IDEA_NUM } from "./clock";
import { fill, type MachineText } from "./text";

// The patent sheet of a fed idea: the figure (316 × 200 units) and the PNG to download. Loaded on the first feed.

type Col = { ink: string; dim: string; spot: string; onspot: string; bg: string };
const font = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "monospace";
// station positions on the rail, 10 → 60
const RAIL = [0, 0.143, 0.341, 0.538, 0.758, 0.923, 1];

export function drawFig(c: CanvasRenderingContext2D, k: number, col: Col, tx: MachineText) {
  const fm = font("--f-mono");
  const mono = (px: number, w = 600) => (c.font = `${w} ${px}px ${fm}`);
  c.save();
  c.scale(k, k);
  c.lineJoin = "miter";
  c.textBaseline = "middle";
  c.strokeStyle = col.ink;
  c.lineWidth = 1.5;
  c.strokeRect(16, 14, 190, 118);
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(16, 28);
  c.lineTo(206, 28);
  c.stroke();
  c.fillStyle = col.ink;
  [24, 31, 38].forEach((x) => {
    c.beginPath();
    c.arc(x, 21, 1.8, 0, 7);
    c.fill();
  });
  c.strokeRect(26, 37, 70, 48);
  c.beginPath();
  c.moveTo(26, 37);
  c.lineTo(96, 85);
  c.moveTo(96, 37);
  c.lineTo(26, 85);
  c.stroke();
  c.fillRect(106, 41, 88, 7);
  c.fillStyle = col.dim;
  c.fillRect(106, 54, 70, 4);
  c.fillRect(106, 62, 80, 4);
  c.fillStyle = col.spot;
  c.fillRect(106, 73, 38, 11);
  c.strokeStyle = col.ink;
  [26, 84, 142].forEach((x) => {
    c.strokeRect(x, 95, 54, 28);
    c.fillStyle = col.dim;
    c.fillRect(x + 6, 102, 28, 3);
    c.fillRect(x + 6, 109, 40, 3);
  });
  // the three findings of research
  (
    [
      [34, 61, 61],
      [66, 150, 44],
      [98, 169, 109],
    ] as const
  ).forEach((q, i) => {
    c.strokeStyle = col.spot;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(222, q[0]);
    c.lineTo(q[1], q[2]);
    c.stroke();
    c.fillStyle = col.spot;
    c.beginPath();
    c.arc(q[1], q[2], 2.2, 0, 7);
    c.fill();
    c.beginPath();
    c.arc(229, q[0], 7.5, 0, 7);
    c.fill();
    c.fillStyle = col.onspot;
    mono(9, 700);
    c.textAlign = "center";
    c.fillText(String(i + 1), 229, q[0] + 0.5);
    c.fillStyle = col.ink;
    mono(8.2);
    c.textAlign = "left";
    c.fillText(tx.xray[i], 241, q[0] + 0.5);
  });
  // the rail: seven stations, done up to 0.47
  const X = (v: number) => 16 + 284 * v;
  const ry = 166;
  c.strokeStyle = col.dim;
  c.lineWidth = 1;
  c.setLineDash([3, 3]);
  c.beginPath();
  c.moveTo(X(IDEA_NUM), ry);
  c.lineTo(X(1), ry);
  c.stroke();
  c.setLineDash([]);
  c.strokeStyle = col.spot;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(X(0), ry);
  c.lineTo(X(IDEA_NUM), ry);
  c.stroke();
  RAIL.forEach((v, i) => {
    const done = v < IDEA_NUM;
    c.fillStyle = done ? col.spot : col.bg;
    c.strokeStyle = done ? col.spot : col.dim;
    c.lineWidth = 1;
    c.beginPath();
    c.arc(X(v), ry, 3.4, 0, 7);
    c.fill();
    c.stroke();
    c.fillStyle = done ? col.ink : col.dim;
    mono(7.6);
    c.textAlign = "center";
    c.fillText(tx.stations[i].no, X(v), ry + 13);
  });
  c.fillStyle = col.spot;
  c.beginPath();
  c.moveTo(X(IDEA_NUM), ry - 5);
  c.lineTo(X(IDEA_NUM) - 4.5, ry - 13);
  c.lineTo(X(IDEA_NUM) + 4.5, ry - 13);
  c.fill();
  mono(8.2, 700);
  c.textAlign = "center";
  c.fillText(`${tx.patent.stoppedAt} · ${tx.readout.needsRey}`, X(IDEA_NUM), ry - 21);
  c.restore();
}

// the figure on a canvas, in the part colours of the current view
export function paintFig(cv: HTMLCanvasElement, tx: MachineText) {
  const cs = getComputedStyle(cv);
  const v = (n: string) => cs.getPropertyValue(`--p-${n}`).trim();
  const col = { ink: v("ink"), dim: v("dim"), spot: v("spot"), onspot: v("onspot"), bg: v("bg2") };
  const c = cv.getContext("2d");
  if (!c) return;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = col.bg;
  c.fillRect(0, 0, cv.width, cv.height);
  drawFig(c, cv.width / 316, col, tx);
}

// the file to share: the whole sheet, always on paper. 1600 × 1130
function sheet(idea: string, tx: MachineText) {
  const W = 1600;
  const H = 1130;
  const cv = document.createElement("canvas");
  const c = cv.getContext("2d")!;
  const col = { ink: "#15161A", dim: "#5B5F6B", spot: "#2B4BFF", onspot: "#FFFFFF", bg: "#FFFFFF" };
  const fm = font("--f-mono");
  const stn = font("--f-stn");
  const mono = (px: number, w = 600) => (c.font = `${w} ${px}px ${fm}`);
  const [head] = tx.patent.title.split(" · ");
  const [figNo] = fill(tx.patent.fig, { idea: "" }).split(" — ");
  cv.width = W;
  cv.height = H;
  c.fillStyle = "#F3EFE6";
  c.fillRect(0, 0, W, H);
  c.strokeStyle = col.ink;
  c.lineWidth = 4;
  c.strokeRect(26, 26, W - 52, H - 52);
  c.lineWidth = 1.5;
  c.strokeRect(38, 38, W - 76, H - 76);
  c.textBaseline = "alphabetic";
  c.fillStyle = col.spot;
  c.font = `400 40px ${stn}`;
  c.fillText(head, 70, 104);
  c.fillStyle = col.dim;
  mono(18);
  c.textAlign = "right";
  c.fillText(`${figNo} · ${location.host.toUpperCase()}`, W - 70, 100);
  c.textAlign = "left";
  c.strokeStyle = col.ink;
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(70, 126);
  c.lineTo(W - 70, 126);
  c.stroke();
  // the title: the visitor's words, wrapped, at most three lines
  c.fillStyle = col.ink;
  c.font = `800 62px ${font("--f-any")}`;
  const lines = [""];
  fill(tx.patent.fig, { idea })
    .split(" ")
    .forEach((w) => {
      const l = lines[lines.length - 1];
      const t = l ? `${l} ${w}` : w;
      if (c.measureText(t).width <= 1010 || !l) lines[lines.length - 1] = t;
      else lines.push(w);
    });
  lines.slice(0, 3).forEach((l, i) => c.fillText(i === 2 && lines.length > 3 ? `${l} …` : l, 70, 204 + i * 68));
  c.fillStyle = col.bg;
  c.fillRect(70, 400, 1010, 640);
  c.strokeStyle = col.ink;
  c.lineWidth = 3;
  c.strokeRect(70, 400, 1010, 640);
  c.save();
  c.translate(70, 400);
  drawFig(c, 1010 / 316, col, tx);
  c.restore();
  // the title block: the caption's pairs, then status, stop and date
  const pairs = tx.patent.caption.split(" · ").map((s) => s.split(": ") as [string, string]);
  const rows = [...pairs, [tx.patent.statusLabel, tx.patent.status], [tx.patent.stoppedLabel, tx.patent.stoppedAt], [tx.patent.dateLabel, new Date().toISOString().slice(0, 10)]];
  const bx = 1120;
  const by = 400;
  const bw = W - 70 - bx;
  c.lineWidth = 2;
  c.strokeStyle = col.ink;
  c.strokeRect(bx, by, bw, rows.length * 84);
  rows.forEach((r, i) => {
    const y = by + i * 84;
    if (i) {
      c.beginPath();
      c.moveTo(bx, y);
      c.lineTo(bx + bw, y);
      c.stroke();
    }
    c.fillStyle = col.dim;
    mono(15);
    c.fillText(r[0] ?? "", bx + 18, y + 30);
    c.fillStyle = col.ink;
    mono(22, 700);
    c.fillText(r[1] ?? "", bx + 18, y + 64);
  });
  c.fillStyle = col.ink;
  c.font = `500 26px ${font("--f-body")}`;
  c.fillText(tx.patent.noteA, bx, by + rows.length * 84 + 60);
  c.fillText(tx.patent.noteB, bx, by + rows.length * 84 + 96);
  c.save();
  c.translate(bx + 200, 1004);
  c.rotate(-0.07);
  c.strokeStyle = col.spot;
  c.lineWidth = 5;
  c.strokeRect(-170, -44, 340, 88);
  c.fillStyle = col.spot;
  c.font = `400 46px ${stn}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(tx.patent.stamp, 0, 3);
  c.restore();
  return cv;
}

// builds the PNG and downloads it; resolves with the file name
export async function downloadPatent(idea: string, tx: MachineText) {
  await document.fonts?.ready;
  const name = `patent-pending-${idea.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "idea"}.png`;
  const blob = await new Promise<Blob | null>((ok) => sheet(idea, tx).toBlob(ok, "image/png"));
  if (!blob) throw new Error("no blob");
  const u = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = u;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 5000);
  return name;
}
