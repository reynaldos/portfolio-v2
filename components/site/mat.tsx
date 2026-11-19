// Cutting mat decals: rulers on the top and left, corner angle lines with a protractor, the 45° pair, paper-size marks.
// CSS shows it only in the mat view. 1 cm = 24 px.
const rad = (deg: number) => (deg * Math.PI) / 180;
const TOP = Array.from({ length: 34 }, (_, k) => k);
const SIDE = Array.from({ length: 19 }, (_, k) => k + 1);
const ANGLES = [15, 30, 45, 60, 75];
const R = 258; // protractor label radius
const LABELS = [10, 20, 30, 40, 50, 60, 70, 80].map((a) => ({ a, left: Math.round(R * Math.cos(rad(a))) - 10, top: Math.round(-R * Math.sin(rad(a))) - 5 }));
// where each corner line meets the 45° line from the other corner: a small arc and the angle between the two
const CROSS = ANGLES.map((a) => {
  const t = Math.tan(rad(a));
  const mid = rad((a + 135) / 2);
  return { a, span: 135 - a, left: `${(100 / (1 + t)).toFixed(2)}cqw`, bottom: `${((100 * t) / (1 + t)).toFixed(2)}cqw`, lx: Math.round(36 * Math.cos(mid)) - 10, ly: Math.round(-36 * Math.sin(mid)) - 5 };
});
// landscape paper sizes from the corner, in cm
const PAPER: [string, number, number][] = [["A3", 42, 29.7], ["A4", 29.7, 21], ["A5", 21, 14.8], ["A6", 14.8, 10.5], ["A7", 10.5, 7.4]];

export function Mat() {
  return (
    <div id="mat" aria-hidden="true">
      <i className="mat-rx" />
      <i className="mat-ry ph-hide" />
      {TOP.map((k) => (
        <b key={`x${k}`} className="mat-n" style={{ left: k * 120 + 3, top: "calc(var(--top) + 1px)" }}>{k * 5}</b>
      ))}
      {SIDE.map((k) => (
        <b key={`y${k}`} className="mat-n ph-hide" style={{ left: 1, top: k * 120 + 2 }}>{k * 5}</b>
      ))}
      <div className="mat-f">
        <span className="mat-fan">
          <u />
          <s />
          {ANGLES.map((a) => (
            <i key={a} style={{ transform: `rotate(${-a}deg)` }} />
          ))}
          {LABELS.map(({ a, left, top }) => (
            <b key={a} style={{ left, top }}>{a}°</b>
          ))}
        </span>
        <span className="mat-x">
          <i />
          <i />
        </span>
        <i className="mat-arc" />
        {CROSS.map(({ a, span, left, bottom, lx, ly }) => (
          <span key={a} className="mat-c" style={{ left, bottom }}>
            <i style={{ mask: `conic-gradient(from -45deg,#000 ${span}deg,transparent 0)` }} />
            <b style={{ left: lx, top: ly }}>{span}°</b>
          </span>
        ))}
        {PAPER.map(([name, w, h]) => (
          <span key={name} className="mat-a ph-hide" style={{ left: w * 24, bottom: h * 24 }}>
            <i />
            <b>{name}</b>
          </span>
        ))}
      </div>
      <span className="mat-lab ph-hide">
        CUTTING MAT · A1
        <br />
        900 × 600 mm · SELF-HEALING
        <br />1 SQUARE = 1 cm · KEEP FLAT
      </span>
    </div>
  );
}
