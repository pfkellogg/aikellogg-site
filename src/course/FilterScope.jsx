// FilterScope.jsx: the free Filter lesson's live picture. As the learner turns CUTOFF (CC 74), RES (CC 71) and DRIVE
// (CC 70) on the FM-1 and holds notes, a low-pass curve moves with their hands, and each held note's harmonics are drawn
// as lines: bright where the filter lets them through, faint where it cuts them. Fed by Fm1Panel (what SHRUB sends with
// GLOBAL > MIDI OUT: CC ON); nothing is sent to the FM-1.
import { useEffect, useState } from "react";

const W = 720, Hh = 300, PAD = 36;
const F0 = 20, F1 = 20000;
const xOf = (f) => PAD + ((Math.log(f) - Math.log(F0)) / (Math.log(F1) - Math.log(F0))) * (W - 2 * PAD);
const dbY = (db) => PAD + ((12 - db) / 60) * (Hh - 2 * PAD);    // +12 dB at the top, -48 dB at the bottom
const cutHz = (v) => F0 * Math.pow(F1 / F0, 0.08 + (v / 127) * 0.9);
const qOf = (v) => 0.6 + Math.pow(v / 127, 2) * 14;
const gainDb = (f, fc, q) => {                                     // a 2-pole low-pass, the shape SHRUB's filter starts from
  const r = f / fc;
  return -10 * Math.log10((1 - r * r) ** 2 + (r / q) ** 2);
};
const noteHz = (n) => 440 * Math.pow(2, (n - 69) / 12);
const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const pct = (v) => `${Math.round((v / 127) * 100)}%`;

/** live: a ref Fm1Panel keeps up to date: {cc: {74: v, ...}, held: [note numbers], at} */
export default function FilterScope({ live }) {
  const [, tick] = useState(0);
  const [spoken, setSpoken] = useState("");
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 80); return () => clearInterval(t); }, []);
  const L = live.current;
  const heard = L.at > 0;
  const cut = L.cc[74] ?? 90, res = L.cc[71] ?? 20, drive = L.cc[70] ?? 0;
  const fc = cutHz(cut), q = qOf(res);
  const pts = [];
  for (let i = 0; i <= 160; i++) {
    const f = F0 * Math.pow(F1 / F0, i / 160);
    pts.push(`${xOf(f).toFixed(1)},${Math.min(Hh - PAD, Math.max(PAD, dbY(gainDb(f, fc, q)))).toFixed(1)}`);
  }
  const lines = [];
  for (const n of L.held.slice(-3)) {
    for (let h = 1; h <= 24; h++) {
      const f = noteHz(n) * h;
      if (f > F1) break;
      const g = gainDb(f, fc, q);
      const through = Math.max(0, Math.min(1, (g + 36) / 36));
      lines.push(<line key={`${n}-${h}`} x1={xOf(f)} x2={xOf(f)} y1={Hh - PAD} y2={Math.max(PAD, dbY(Math.min(12, g)) )}
        stroke={through > 0.5 ? "#ffd21f" : "#7a6a2a"} strokeOpacity={0.25 + 0.75 * through} strokeWidth={h === 1 ? 4 : 2.5} />);
    }
  }
  const held = L.held.map((n) => `${NAMES[n % 12]}${Math.floor(n / 12) - 1}`).join(", ");
  const words = `Cutoff ${pct(cut)}, about ${fc < 1000 ? `${Math.round(fc)} Hz` : `${(fc / 1000).toFixed(1)} kHz`}. Resonance ${pct(res)}. Drive ${pct(drive)}.${held ? ` Holding ${held}.` : ""}`;
  // a screen reader hears the values once they settle (every 2 s at most), not 12 times a second
  useEffect(() => { const t = setTimeout(() => { if (heard && words !== spoken) setSpoken(words); }, 2000); return () => clearTimeout(t); });
  return (
    <figure className="fscope">
      <figcaption><b>Your filter, live.</b> Turn CUTOFF (HOME KNOB 1) and RES (HOME KNOB 2) on your FM-1 and hold a key: the curve follows your hands. Yellow lines are your note's harmonics: bright ones get through, dim ones are cut.</figcaption>
      <svg viewBox={`0 0 ${W} ${Hh}`} role="img" aria-label={heard ? words : "Waiting for your FM-1: turn CUTOFF or RES."}>
        <rect x="0" y="0" width={W} height={Hh} rx="14" fill="#0b0f17" />
        {[100, 1000, 10000].map((f) => <g key={f}><line x1={xOf(f)} x2={xOf(f)} y1={PAD} y2={Hh - PAD} stroke="#263042" />
          <text x={xOf(f)} y={Hh - 10} fill="#9aa6b8" fontSize="18" textAnchor="middle">{f < 1000 ? `${f} Hz` : `${f / 1000} kHz`}</text></g>)}
        <line x1={PAD} x2={W - PAD} y1={dbY(0)} y2={dbY(0)} stroke="#334" strokeDasharray="6 6" />
        {lines}
        <polyline points={pts.join(" ")} fill="none" stroke="#5fd3ff" strokeWidth="5" strokeLinejoin="round" />
        <circle cx={xOf(fc)} cy={Math.max(PAD, dbY(gainDb(fc, fc, q)))} r="9" fill="#5fd3ff" />
        <text x={PAD + 6} y={PAD + 22} fill="#fff" fontSize="24" fontWeight="700">CUTOFF {pct(cut)}</text>
        <text x={PAD + 6} y={PAD + 52} fill="#cfd6e2" fontSize="22">RES {pct(res)} · DRIVE {pct(drive)}</text>
        {!heard && <text x={W / 2} y={Hh / 2 + 10} fill="#ffd21f" fontSize="24" textAnchor="middle">Turn CUTOFF or RES on your FM-1…</text>}
      </svg>
      <p className="sr-only" aria-live="polite">{spoken}</p>
    </figure>
  );
}
