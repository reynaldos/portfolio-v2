// Cutting mat decals: rulers with numbers, the angle fan, the mat label. CSS shows it only in the mat view.
const TOP = Array.from({ length: 34 }, (_, k) => k);
const SIDE = Array.from({ length: 19 }, (_, k) => k + 1);
const FAN = Array.from({ length: 7 }, (_, k) => {
  const an = k * 15;
  const ar = (an * Math.PI) / 180;
  return { an, left: Math.round(128 * Math.cos(ar)), top: Math.round(-128 * Math.sin(ar) - 4) };
});

export function Mat() {
  return (
    <div id="mat" aria-hidden="true">
      <i className="mat-rx" />
      <i className="mat-ry ph-hide" />
      <i className="mat-cross" />
      {TOP.map((k) => (
        <span key={`x${k}`} className="mat-n" style={{ left: k * 120 + 3, top: "calc(var(--top) + 1px)" }}>
          {k * 5}
        </span>
      ))}
      {SIDE.map((k) => (
        <span key={`y${k}`} className="mat-n ph-hide" style={{ left: 1, top: k * 120 + 2 }}>
          {k * 5}
        </span>
      ))}
      <span className="mat-fan ph-hide">
        <u />
        {FAN.flatMap(({ an, left, top }) => [
          <i key={`l${an}`} style={{ transform: `rotate(${-an}deg)` }} />,
          <b key={`t${an}`} style={{ left, top }}>
            {an}°
          </b>,
        ])}
      </span>
      <span className="mat-lab ph-hide">
        CUTTING MAT · A1
        <br />
        900 × 600 mm · SELF-HEALING
        <br />1 SQUARE = 1 cm · KEEP FLAT
      </span>
    </div>
  );
}
