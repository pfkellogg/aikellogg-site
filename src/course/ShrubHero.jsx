// The SHRUB course banner: a stack of wavetable frames (sine at the front, morphing to saw at the back),
// each narrower than the one below, so the stack grows into the shape of a shrub. Decorative only.
const W = 1000, H = 300, N = 16, PTS = 140;

function frame(i) {
  const t = i / (N - 1);
  const half = 450 * (1 - 0.62 * t);
  const y0 = 262 - i * 13.5;
  const amp = 30 * (1 - 0.35 * t);
  const cycles = 3 + Math.round(t * 2);
  let d = "";
  for (let k = 0; k <= PTS; k++) {
    const u = k / PTS;
    const ph = u * cycles * 2 * Math.PI;
    let saw = 0;
    for (let h = 1; h <= 7; h++) saw += Math.sin(h * ph) / h;
    const v = (1 - t) * Math.sin(ph) + t * saw * 0.62;
    const win = Math.sin(Math.PI * u) ** 1.4; // ends taper to the ground
    const x = W / 2 - half + 2 * half * u;
    const y = y0 - amp * v * win;
    d += (k ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
  }
  return d;
}

const FRAMES = Array.from({ length: N }, (_, i) => frame(i));

export default function ShrubHero() {
  return (
    <div className="sc-hero" aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="scg" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#b8f25c" />
            <stop offset="1" stopColor="#4fe3c6" />
          </linearGradient>
          <linearGradient id="scscan" x1="0" x2="1">
            <stop offset="0" stopColor="#ffb86b" stopOpacity="0" />
            <stop offset=".5" stopColor="#ffb86b" stopOpacity=".35" />
            <stop offset="1" stopColor="#ffb86b" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1="40" y1="272" x2="960" y2="272" stroke="#23402c" strokeWidth="2" />
        {FRAMES.map((d, i) => (
          <path key={i} d={d} className="sc-hero-wave" stroke="url(#scg)"
            strokeWidth={i === 0 ? 4 : 2.4} opacity={1 - (i / N) * 0.7} />
        ))}
        <rect className="sc-hero-scan" x="60" y="252" width="880" height="16" rx="8" fill="url(#scscan)" />
      </svg>
    </div>
  );
}
