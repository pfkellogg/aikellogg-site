// A painted night sky behind the free test, after Vincent van Gogh's "The Starry Night" (1889, public domain):
// our own drawing, made of brushstrokes that follow a swirling flow (the big spiral, the rolling wind), glowing
// stars with halos, a crescent moon, the flame of the cypress and the sleeping village. It moves slowly; with
// "reduce motion" on it is painted once and stays still. Purely decorative: hidden from screen readers.
import { useEffect, useRef } from "react";

// --- a small, fixed noise (no randomness between visits: the same painting every time)
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const R = rng(1889);
const PERM = Array.from({ length: 512 }, () => R());
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const h = (a, b) => PERM[((a * 57 + b * 131) & 511 + 512) & 511];
  const s = (t) => t * t * (3 - 2 * t);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * s(xf) + (c - a) * s(yf) + (a - b - c + d) * s(xf) * s(yf);
}

// where things are, as fractions of the canvas
const STARS = [[0.07, 0.13, 1], [0.2, 0.25, 0.8], [0.31, 0.09, 0.9], [0.5, 0.15, 0.7], [0.63, 0.27, 1.1],
  [0.72, 0.1, 0.8], [0.45, 0.4, 0.6], [0.82, 0.33, 0.7], [0.15, 0.4, 0.6], [0.93, 0.44, 0.6], [0.38, 0.28, 0.5]];
const MOON = [0.88, 0.13];
const SPIRALS = [[0.44, 0.3, 0.17, 1.0], [0.6, 0.36, 0.09, -0.8]];
const SKY = ["#0b1d4f", "#14307a", "#1f4fa3", "#3a6fc0", "#6f9ad6", "#a9c4e8", "#e8e3b0"];
const GLOW = ["#fff6b0", "#ffe066", "#f5c542", "#e8a92b"];

function flow(x, y, t) {
  // the rolling wind, left to right, with waves
  let a = Math.sin(x * 5 + y * 3 + t * 0.15) * 0.5 + (vnoise(x * 4 + t * 0.05, y * 4) - 0.5) * 1.6;
  let vx = Math.cos(a), vy = Math.sin(a) * 0.6;
  for (const [cx, cy, r, dir] of SPIRALS) {           // and the spirals, turning around their centres
    const dx = x - cx, dy = (y - cy) * 1.6, d = Math.hypot(dx, dy) + 1e-4;
    const w = Math.exp(-((d / r) ** 2)) * 3;
    vx += (-dy / d) * w * dir; vy += (dx / d) * w * dir * 0.7;
  }
  for (const [sx, sy, k] of STARS) {                   // each star pulls the strokes round it
    const dx = x - sx, dy = y - sy, d = Math.hypot(dx, dy) + 1e-4;
    const w = Math.exp(-((d / (0.045 * k)) ** 2)) * 2.2;
    vx += (-dy / d) * w; vy += (dx / d) * w;
  }
  const n = Math.hypot(vx, vy) + 1e-6;
  return [vx / n, vy / n];
}

const HORIZON = 0.7;
function cypress(x, y) {
  // a flame from the bottom left up past the horizon
  const top = 0.12, base = 1.0;
  if (y < top || y > base) return false;
  const f = (y - top) / (base - top);
  const cx = 0.16 + Math.sin(y * 18) * 0.008, half = 0.012 + f * 0.07 + Math.sin(y * 40) * 0.006;
  return Math.abs(x - cx) < half;
}

function paint(ctx, W, H, t, strokes) {
  // the ground of the sky
  const g = ctx.createLinearGradient(0, 0, 0, H * HORIZON);
  g.addColorStop(0, "#07143a"); g.addColorStop(1, "#1b3f8a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.lineCap = "round";
  // the strokes of the sky
  for (const s of strokes) {
    let x = s.x, y = s.y;
    if (y > HORIZON + 0.02) continue;
    ctx.strokeStyle = s.c; ctx.lineWidth = s.w * W / 1400 + 1;
    ctx.beginPath(); ctx.moveTo(x * W, y * H);
    for (let i = 0; i < s.n; i++) {
      const [vx, vy] = flow(x, y, t + s.p);
      x += vx * 0.006; y += vy * 0.006 * (W / H);
      ctx.lineTo(x * W, y * H);
    }
    ctx.stroke();
  }
  // stars: halos of rings, then the bright heart
  for (const [sx, sy, k] of STARS) {
    const tw = 1 + Math.sin(t * 0.9 + sx * 20) * 0.08;
    const X = sx * W, Y = sy * H, r = Math.min(W, H) * 0.03 * k * tw;
    for (let i = 5; i >= 1; i--) {
      ctx.strokeStyle = i % 2 ? "rgba(255,236,140,0.55)" : "rgba(190,220,255,0.35)";
      ctx.lineWidth = r * 0.16;
      ctx.beginPath(); ctx.arc(X, Y, r * (0.4 + i * 0.32), 0, Math.PI * 2); ctx.stroke();
    }
    const rg = ctx.createRadialGradient(X, Y, 0, X, Y, r * 0.7);
    rg.addColorStop(0, "#fffbe0"); rg.addColorStop(1, "rgba(255,214,60,0.9)");
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(X, Y, r * 0.6, 0, Math.PI * 2); ctx.fill();
  }
  // the moon: a glowing disc, the crescent cut by a darker one
  {
    const X = MOON[0] * W, Y = MOON[1] * H, r = Math.min(W, H) * 0.06;
    for (let i = 6; i >= 1; i--) {
      ctx.strokeStyle = `rgba(255,${200 + i * 8},90,${0.18 + 0.05 * (6 - i)})`; ctx.lineWidth = r * 0.18;
      ctx.beginPath(); ctx.arc(X, Y, r * (1 + i * 0.28), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = "#ffd23a"; ctx.beginPath(); ctx.arc(X, Y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e88a1a"; ctx.beginPath(); ctx.arc(X + r * 0.42, Y - r * 0.18, r * 0.82, 0, Math.PI * 2); ctx.fill();
  }
  // hills and the village
  const hy = HORIZON * H;
  ctx.fillStyle = "#16295c";
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += W / 60) ctx.lineTo(x, hy - Math.sin(x / W * 6 + 1) * H * 0.03 - Math.sin(x / W * 17) * H * 0.01);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#0e1c40"; ctx.fillRect(0, hy + H * 0.06, W, H);
  const RV = rng(7);
  for (let i = 0; i < 26; i++) {                      // houses: little blocks with roofs and lit windows
    const x = (0.3 + RV() * 0.66) * W, y = hy + H * (0.06 + RV() * 0.14), w = W * (0.018 + RV() * 0.02), h = w * 0.7;
    ctx.fillStyle = "#1d2f5e"; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#243a70"; ctx.beginPath(); ctx.moveTo(x - 2, y); ctx.lineTo(x + w / 2, y - h * 0.6); ctx.lineTo(x + w + 2, y); ctx.fill();
    if (RV() < 0.7) { ctx.fillStyle = "#ffd84a"; ctx.fillRect(x + w * 0.3, y + h * 0.3, w * 0.22, h * 0.3); }
  }
  {                                                   // the church and its spire
    const x = 0.55 * W, y = hy + H * 0.05, w = W * 0.03;
    ctx.fillStyle = "#1a2b58"; ctx.fillRect(x, y, w, w * 0.9);
    ctx.beginPath(); ctx.moveTo(x + w * 0.35, y); ctx.lineTo(x + w * 0.5, y - H * 0.13); ctx.lineTo(x + w * 0.65, y); ctx.fill();
  }
  // the cypress, in dark strokes of green and brown, swaying a little
  {                                                   // its dark body first: a flame, swaying at the top
    const sw = Math.sin(t * 0.4) * 0.004;
    ctx.fillStyle = "#0a1810";
    ctx.beginPath();
    for (let k = 0; k <= 40; k++) {                    // up the right side
      const y = 1.0 - k / 40 * 0.88, f = (y - 0.12) / 0.88;
      ctx.lineTo((0.16 + Math.sin(y * 18) * 0.008 + (0.012 + f * 0.07 + Math.sin(y * 40) * 0.006) + sw * (1 - y)) * W, y * H);
    }
    for (let k = 40; k >= 0; k--) {                    // and down the left
      const y = 1.0 - k / 40 * 0.88, f = (y - 0.12) / 0.88;
      ctx.lineTo((0.16 + Math.sin(y * 18) * 0.008 - (0.012 + f * 0.07 + Math.sin(y * 40) * 0.006) + sw * (1 - y)) * W, y * H);
    }
    ctx.closePath(); ctx.fill();
  }
  const RC = rng(42);
  for (let i = 0; i < 1600; i++) {
    const y = 0.12 + RC() * 0.88, x = 0.08 + RC() * 0.18;
    if (!cypress(x, y)) continue;
    const sway = Math.sin(t * 0.4 + y * 6) * 0.004 * (1 - y);
    ctx.strokeStyle = ["#0b1a12", "#142a1a", "#1d3a22", "#2a2a18", "#0f2216"][i % 5];
    ctx.lineWidth = W / 300 + 1;
    ctx.beginPath(); ctx.moveTo((x + sway) * W, y * H);
    ctx.quadraticCurveTo((x + sway + 0.01) * W, (y - 0.02) * H, (x + sway + (RC() - 0.5) * 0.01) * W, (y - 0.045) * H);
    ctx.stroke();
  }
}

export default function StarryNight() {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext("2d");
    const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let strokes = [], raf = 0, last = 0, W = 0, H = 0;
    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = cv.width = Math.round(window.innerWidth * dpr); H = cv.height = Math.round(window.innerHeight * dpr);
      const many = Math.round(Math.min(1600, (window.innerWidth * window.innerHeight) / 700));
      const RS = rng(3);
      strokes = Array.from({ length: many }, () => {
        const y = RS() * (HORIZON + 0.02);
        const band = Math.min(SKY.length - 1, Math.floor((1 - y / HORIZON) * 3 + RS() * 4));
        return { x: RS(), y, n: 6 + Math.floor(RS() * 8), w: 3 + RS() * 5, p: RS() * 3,
                 c: RS() < 0.07 ? GLOW[Math.floor(RS() * GLOW.length)] : SKY[band] };
      });
      paint(ctx, W, H, 0, strokes);
    }
    size();
    window.addEventListener("resize", size);
    if (!still) {
      const tick = (ms) => {
        raf = requestAnimationFrame(tick);
        if (ms - last < 66) return;                   // about 15 frames a second: calm, and light on the computer
        last = ms; paint(ctx, W, H, ms / 1000, strokes);
      };
      raf = requestAnimationFrame(tick);
    }
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", size); };
  }, []);
  return <canvas ref={ref} className="starry-bg" aria-hidden="true" />;
}
