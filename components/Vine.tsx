/**
 * Rama de parra dibujada en SVG (decoración de La Brasa).
 * Hojas de vid de cinco lóbulos generadas por código, con nervios y tallo.
 */

// Hoja centrada en (0,0) con el peciolo hacia abajo; radio máximo ≈ 1.
function leafPath(): string {
  const lobes = [
    { a: -90, amp: 1.0, w: 0.5 },
    { a: -35, amp: 0.86, w: 0.46 },
    { a: -145, amp: 0.86, w: 0.46 },
    { a: 25, amp: 0.6, w: 0.42 },
    { a: 155, amp: 0.6, w: 0.42 },
  ];
  const pts: string[] = [];
  const N = 260;
  for (let i = 0; i <= N; i++) {
    const deg = -270 + (360 * i) / N; // empieza abajo (90° en coordenadas SVG)
    const rad = (deg * Math.PI) / 180;
    let r = 0.36;
    for (const l of lobes) {
      let d = Math.abs(deg - l.a) % 360;
      if (d > 180) d = 360 - d;
      const x = (d * Math.PI) / 180 / l.w;
      r += l.amp * Math.exp(-x * x) * 0.66;
    }
    // Hendidura del peciolo
    let dp = Math.abs(deg - 90) % 360;
    if (dp > 180) dp = 360 - dp;
    r *= 1 - 0.75 * Math.exp(-((dp / 18) ** 2));
    // Dientes del borde
    const t = ((i * 46) / N) % 1;
    r *= 1 + 0.08 * (t < 0.5 ? t : 1 - t) * 2 - 0.035;
    pts.push(`${(Math.cos(rad) * r).toFixed(3)},${(Math.sin(rad) * r).toFixed(3)}`);
  }
  return 'M' + pts.join('L') + 'Z';
}
const LEAF = leafPath();
const VEINS = [-90, -35, -145, 25, 155]
  .map((a) => {
    const r = (a * Math.PI) / 180;
    const L = a === -90 ? 0.85 : a === 25 || a === 155 ? 0.5 : 0.72;
    return `M0,0.12L${(Math.cos(r) * L).toFixed(3)},${(Math.sin(r) * L).toFixed(3)}`;
  })
  .join('');

const GREENS = [
  ['#8fd14f', '#5aa531'],
  ['#a6dc63', '#6cb43c'],
  ['#78c043', '#4b8f2a'],
  ['#b5e27a', '#79bb47'],
  ['#6fb83d', '#3f7f24'],
];

type L = [number, number, number, number, number?]; // x, y, tamaño, giro, tono

function Leaf({ x, y, s, rot, tone = 0, id }: { x: number; y: number; s: number; rot: number; tone?: number; id: string }) {
  const g = GREENS[tone % GREENS.length];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <defs>
        <radialGradient id={id} cx="0.5" cy="0.62" r="0.65">
          <stop offset="0" stopColor={g[0]} />
          <stop offset="1" stopColor={g[1]} />
        </radialGradient>
      </defs>
      <path d={LEAF} fill={`url(#${id})`} stroke={g[1]} strokeWidth={0.02} />
      <path d={VEINS} fill="none" stroke="#e9f6d6" strokeOpacity={0.75} strokeWidth={0.025} strokeLinecap="round" />
      <path d="M0,0.12L0,0.55" stroke="#5b7f2e" strokeWidth={0.04} strokeLinecap="round" />
    </g>
  );
}

// Esquina inferior izquierda de la hoja A4 (794×1123)
const A4_LEAVES: L[] = [
  [70, 705, 42, -20, 0], [120, 660, 30, 15, 3], [40, 790, 50, 10, 2], [105, 770, 36, -40, 1],
  [150, 735, 28, 30, 3], [60, 880, 55, -10, 0], [135, 860, 44, 25, 4], [30, 960, 48, 35, 1],
  [110, 955, 58, -15, 2], [200, 945, 40, 40, 3], [70, 1050, 62, 5, 0], [180, 1040, 56, -25, 1],
  [290, 1050, 50, 20, 2], [250, 980, 36, -45, 4], [390, 1070, 54, -10, 0], [470, 1015, 40, 35, 3],
  [520, 1085, 50, 15, 1], [620, 1050, 46, -30, 2], [700, 1090, 44, 20, 0], [760, 1040, 34, -50, 3],
  [330, 1110, 40, 0, 4], [580, 1115, 38, 10, 4],
];
const A4_STEM = 'M-10,1123 C40,1000 60,860 95,640 M40,1110 C200,1040 420,1100 600,1060 S760,1050 800,1035';

export function VineA4() {
  return (
    <svg className="vine" viewBox="0 0 794 1123" width="100%" height="100%" aria-hidden="true" preserveAspectRatio="none">
      <path d={A4_STEM} fill="none" stroke="#6b8f3a" strokeWidth={3} strokeLinecap="round" opacity={0.8} />
      <path d="M95,640 c10,-20 30,-25 28,-45 M600,1060 c15,-25 40,-30 45,-55" fill="none" stroke="#7da347" strokeWidth={1.6} opacity={0.8} />
      {A4_LEAVES.map(([x, y, s, r, t], i) => <Leaf key={i} id={`va${i}`} x={x} y={y} s={s} rot={r} tone={t} />)}
    </svg>
  );
}

// Historia 1080×1920: esquina inferior izquierda y un toque arriba a la derecha
const ST_LEAVES: L[] = [
  [60, 1500, 70, -15, 0], [40, 1650, 90, 20, 2], [150, 1700, 70, -35, 1], [70, 1820, 100, 5, 4],
  [220, 1830, 80, 30, 3], [360, 1880, 70, -20, 0], [520, 1900, 60, 15, 2], [130, 1580, 50, 40, 3],
  [1040, 120, 90, 160, 2], [960, 60, 70, -150, 0], [1050, 270, 60, 120, 3],
];

export function VineStory() {
  return (
    <svg className="vine" viewBox="0 0 1080 1920" width="100%" height="100%" aria-hidden="true">
      <path d="M-10,1920 C60,1760 70,1600 90,1440 M30,1900 C250,1840 420,1900 560,1880" fill="none" stroke="#9cc35a" strokeWidth={5} opacity={0.6} />
      {ST_LEAVES.map(([x, y, s, r, t], i) => <Leaf key={i} id={`vs${i}`} x={x} y={y} s={s} rot={r} tone={t} />)}
    </svg>
  );
}
