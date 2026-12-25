// The Serum 2 course banner: a wavetable drawn the way Serum shows one in 3D, frames stepping back and to the right,
// morphing from a sine at the front to a bright saw at the back, with the WT position frame lit. Decorative only.
// Same colours and classes as the SHRUB banner (shrub-theme.css .sc-hero).
const W = 1000, H = 300, N = 18, PTS = 120, LIT = 6;

function frame(i) {
  const t = i / (N - 1);
  const x0 = 110 + i * 18, y0 = 236 - i * 10, w = 540, amp = 62;
  let d = "";
  for (let k = 0; k <= PTS; k++) {
    const u = k / PTS, ph = u * 2 * Math.PI;
    let saw = 0;
    for (let h = 1; h <= 9; h++) saw += Math.sin(h * ph) / h;
    const v = (1 - t) * Math.sin(ph) + t * saw * 0.58;
    d += (k ? "L" : "M") + (x0 + w * u).toFixed(1) + " " + (y0 - amp * v).toFixed(1);
  }
  return d;
}
const FRAMES = Array.from({ length: N }, (_, i) => frame(i));

export default function SerumHero() {
  return (
    <div className="sc-hero" aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="srg" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#4fe3c6" />
            <stop offset="1" stopColor="#b8f25c" />
          </linearGradient>
        </defs>
        <line x1="120" y1="244" x2="880" y2="244" stroke="#23402c" strokeWidth="2" />
        {FRAMES.map((d, i) => (i === LIT ? null :
          <path key={i} d={d} className="sc-hero-wave" stroke="url(#srg)" strokeWidth={i === 0 ? 3.4 : 1.8} opacity={0.95 - (i / N) * 0.65} />
        ))}
        <path d={FRAMES[LIT]} className="sc-hero-wave" stroke="#ffb86b" strokeWidth="4" />
        <text x="122" y="40" fill="#4fe3c6" fontFamily="ui-monospace, Menlo, monospace" fontSize="22" letterSpacing="3">OSC A · WT POS {LIT + 1}</text>
      </svg>
    </div>
  );
}
