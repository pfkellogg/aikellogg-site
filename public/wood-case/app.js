// FM-1 Big Screen in wood: a folding hardwood case. The lid is a 10-inch tablet that fills the whole top and runs
// FM-1 Big Screen; the bottom is a wooden tray holding a real FM-1 (Joakim Eriksson's 3D model, MIT licence), its
// knobs in brass. The simple / full button changes the big screen: full shows the whole Big Screen app, simple shows
// only the FM-1's screen, as big as the lid allows.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const T = window.T || {}, tt = s => T[s] || s;   // page language (es/, fr/, zh/ set window.T)

{
const $ = id => document.getElementById(id);
const canvas = $('c'), stage = $('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(35, 1, 0.005, 6);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.minDistance = 0.18; controls.maxDistance = 1.0;
controls.target.set(0, 0.065, -0.025); controls.maxPolarAngle = Math.PI * 0.49;

const sun = new THREE.DirectionalLight(0xfff1dc, 2.2); sun.position.set(0.3, 0.8, 0.5); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -0.3, right: 0.3, top: 0.3, bottom: -0.3, near: 0.1, far: 2 });
sun.shadow.bias = -0.0003; scene.add(sun, new THREE.HemisphereLight(0xfff4e6, 0x3a2a1c, 0.35));
const floor = new THREE.Mesh(new THREE.CircleGeometry(0.9, 64), new THREE.ShadowMaterial({ opacity: 0.28 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

// ---- wood: grain painted on a canvas
function woodTex(base, dark, seed, w = 1024, h = 512) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const y0 = rnd() * h, amp = 4 + rnd() * 18, f = 0.002 + rnd() * 0.006, ph = rnd() * 6;
    g.strokeStyle = `rgba(${dark},${0.06 + rnd() * 0.2})`; g.lineWidth = 0.6 + rnd() * 2.4; g.beginPath();
    for (let x = 0; x <= w; x += 8) { const y = y0 + Math.sin(x * f + ph) * amp + Math.sin(x * f * 3.1) * amp * 0.25; x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${dark},${0.08 + rnd() * 0.15})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 0.8); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const nogal = new THREE.MeshPhysicalMaterial({ map: woodTex('#5e3519', '28,12,4', 7), roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.45, sheen: 0.2 });
const brass = new THREE.MeshPhysicalMaterial({ color: 0xd2a447, metalness: 1, roughness: 0.27, clearcoat: 0.25 });
const brassDull = new THREE.MeshPhysicalMaterial({ color: 0xb38b3a, metalness: 1, roughness: 0.42 });
const leather = new THREE.MeshStandardMaterial({ color: 0x1d1612, roughness: 0.9 });
const glassBlack = new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.15, clearcoat: 1 });

const mesh = (geo, mat, x = 0, y = 0, z = 0, parent = scene) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
};
const rbox = (w, h, d, r = 0.0015) => new RoundedBoxGeometry(w, h, d, 3, r);

// ---- sizes (metres): built around the FM-1 (181 × 127 × 24 mm) and a 10-inch tablet (about 240 × 160 mm)
const W = 0.266, D = 0.186, T = 0.012, SL = 0.006, H = 0.034, LT = 0.016;
const root = new THREE.Group(); scene.add(root); root.position.y = 0.003;

// base: a tray of four walls on a bottom panel, lined with leather
mesh(rbox(W, SL, D, 0.002), nogal, 0, SL / 2, 0, root);
mesh(rbox(W, H, T), nogal, 0, H / 2, D / 2 - T / 2, root);
mesh(rbox(W, H, T), nogal, 0, H / 2, -D / 2 + T / 2, root);
mesh(rbox(T, H, D - 2 * T + 0.001), nogal, -W / 2 + T / 2, H / 2, 0, root);
mesh(rbox(T, H, D - 2 * T + 0.001), nogal, W / 2 - T / 2, H / 2, 0, root);
mesh(new THREE.BoxGeometry(W - 2 * T, 0.0015, D - 2 * T), leather, 0, SL + 0.0008, 0, root);
for (const sx of [-1, 1]) for (const sz of [-1, 1]) {                       // brass corner caps
  mesh(rbox(0.016, 0.012, 0.016, 0.002), brass, sx * (W / 2 - 0.0075), H - 0.0055, sz * (D / 2 - 0.0075), root);
  mesh(rbox(0.016, 0.012, 0.016, 0.002), brass, sx * (W / 2 - 0.0075), 0.006, sz * (D / 2 - 0.0075), root);
}
for (const x of [-0.07, 0.07]) {                                            // two brass latches on the front
  mesh(rbox(0.022, 0.016, 0.004, 0.0012), brass, x, H - 0.009, D / 2 + 0.002, root);
  mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.02, 16), brassDull, x, H - 0.003, D / 2 + 0.0045, root).rotation.z = Math.PI / 2;
}
label('FM-1 BIG SCREEN', root, 0, H / 2, D / 2 + 0.0004, 0.06, '#e7c77a');

function label(txt, parent, x, y, z, w = 0.04, col = '#d9b46a') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 72; const g = c.getContext('2d');
  g.fillStyle = col; g.font = '600 44px "Cormorant Garamond", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 38);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 72 / 512), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
  m.position.set(x, y, z); parent.add(m); return m;
}

// ---- lid: hinged at the back on a brass piano hinge; a 10-inch tablet fills it, behind a thin wood rim
const lidPivot = new THREE.Group(); lidPivot.position.set(0, H, -D / 2); root.add(lidPivot);
mesh(new THREE.CylinderGeometry(0.003, 0.003, W - 0.03, 24), brass, 0, 0, 0, lidPivot).rotation.z = Math.PI / 2;
const lid = new THREE.Group(); lidPivot.add(lid);
mesh(rbox(W, 0.005, D, 0.002), nogal, 0, LT - 0.0025, D / 2, lid);                  // back panel
mesh(rbox(W, LT, T), nogal, 0, LT / 2, T / 2, lid);
mesh(rbox(W, LT, T), nogal, 0, LT / 2, D - T / 2, lid);
mesh(rbox(T, LT, D - 2 * T + 0.001), nogal, -W / 2 + T / 2, LT / 2, D / 2, lid);
mesh(rbox(T, LT, D - 2 * T + 0.001), nogal, W / 2 - T / 2, LT / 2, D / 2, lid);
for (const sx of [-1, 1]) for (const sz of [0, 1]) mesh(rbox(0.016, 0.012, 0.016, 0.002), brass, sx * (W / 2 - 0.0075), LT - 0.0055, sz ? D - 0.0075 : 0.0075, lid);
mesh(rbox(W - 2 * T + 0.0004, 0.007, D - 2 * T + 0.0004, 0.004), glassBlack, 0, 0.0045, D / 2, lid);   // the tablet
const SW = W - 2 * T - 0.008, SH = SW / 1.6;                                        // its screen, 16:10
const scr = document.createElement('canvas'); scr.width = 1600; scr.height = 1000;
const scrTex = new THREE.CanvasTexture(scr); scrTex.colorSpace = THREE.SRGBColorSpace; scrTex.anisotropy = 8;
const glass = mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false }), 0, 0.0008, D / 2, lid);
glass.rotation.x = Math.PI / 2; glass.receiveShadow = false;
label('FM-1 BIG SCREEN', lid, 0, LT + 0.0004, D / 2, 0.08, '#e7c77a').rotation.x = -Math.PI / 2;

// ---- the screens: the FM-1's own (SLOOP, 64 BPM, the four tracks) and the Big Screen app around it
const SETS = [                                               // what each FM-1 in a grid is playing (the first is yours)
  ['64', [['AIK GRAND', 'SAMPLE'], ['SYNC LEAD', 'TRIO'], ['TAJ MAHAL', 'SAMPLE'], ['808 DRUMS', '']]],
  ['92', [['SOUL ORGAN', 'WHEEL'], ['SYNC LEAD', 'TRIO'], ['AIK GRAND', 'SAMPLE'], ['808 DRUMS', '']]],
  ['120', [['SYNC LEAD', 'TRIO'], ['SOUL ORGAN', 'WHEEL'], ['TAJ MAHAL', 'SAMPLE'], ['808 DRUMS', '']]],
  ['76', [['TAJ MAHAL', 'SAMPLE'], ['AIK GRAND', 'SAMPLE'], ['SOUL ORGAN', 'WHEEL'], ['808 DRUMS', '']]],
];
function sloop(g, x, y, s, v = 0) {                           // draws an FM-1 screen (SLOOP) in a square s wide
  g.save(); g.translate(x, y); g.scale(s / 640, s / 640);
  g.fillStyle = '#000'; g.fillRect(0, 0, 640, 640);
  g.fillStyle = '#fff'; const [bpm, tr] = SETS[v]; g.font = '700 74px monospace'; g.fillText(bpm, 30, 80); g.font = '600 30px monospace'; g.fillText('BPM', 30 + bpm.length * 45 + 15, 80);
  g.fillStyle = '#9aa0a6'; g.fillText('■ LOOP   ▣ TRACKS', 270, 64);
  ['#1e6fd9', '#14874a', '#b8901c', '#c4461d'].map((col, i) => [String(i + 1), tr[i][0], tr[i][1], col]).forEach(([n, a, b, col], i) => {
    const yy = 130 + i * 100; g.fillStyle = col; g.fillRect(24, yy, 64, 72); g.fillStyle = '#fff'; g.font = '700 46px monospace'; g.fillText(n, 42, yy + 52);
    g.font = '600 40px monospace'; g.fillText(a, 110, yy + 40); g.fillStyle = '#5ea2ff'; g.fillText(b, Math.max(350, 110 + g.measureText(a).width + 20), yy + 40);
    g.fillStyle = '#2a2d33'; for (let k = 0; k < 16; k++) g.fillRect(110 + k * 22, yy + 56, 16, 12);
    g.fillStyle = i === 0 ? '#2f7cf6' : '#666'; g.fillRect(520, yy + 26, i === 0 ? 90 : 50, 10);
  });
  const kc = ['#3b82f6', '#22c55e', '#eab308', '#f97316'], kv = ['0', '100', '1', '-1'];
  ['SWING', 'LEVEL', 'STEPS', 'PAN'].forEach((t, i) => {
    const cx = 85 + i * 157; g.strokeStyle = kc[i]; g.lineWidth = 9; g.beginPath(); g.arc(cx, 548, 26, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
    g.fillStyle = '#e6e6e6'; g.font = '600 26px monospace'; g.textAlign = 'center'; g.fillText(t, cx, 600); g.font = '700 26px monospace'; g.fillText(kv[i], cx, 630); g.textAlign = 'left';
  });
  g.restore();
}
const lcd = document.createElement('canvas'); lcd.width = lcd.height = 480;
const lcdTex = new THREE.CanvasTexture(lcd); lcdTex.colorSpace = THREE.SRGBColorSpace; lcdTex.flipY = false;   // glTF UVs

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function minilab(g, x, y, h, v, name) {                       // a MiniLab-style fader: black slot, rubber cap, white line
  g.fillStyle = '#1b1c20'; rr(g, x - 46, y - 16, 92, h + 32, 12); g.fill();
  g.fillStyle = '#000'; rr(g, x - 6, y, 12, h, 6); g.fill();
  for (let i = 0; i <= 10; i++) { g.fillStyle = '#3a3c42'; g.fillRect(x - 34, y + i * h / 10, 14, 2); g.fillRect(x + 20, y + i * h / 10, 14, 2); }
  const cy = y + (1 - v) * h; g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 14; g.shadowOffsetY = 6;
  const gr = g.createLinearGradient(0, cy - 22, 0, cy + 22); gr.addColorStop(0, '#4a4b50'); gr.addColorStop(0.5, '#26272b'); gr.addColorStop(1, '#141518');
  g.fillStyle = gr; rr(g, x - 38, cy - 22, 76, 44, 8); g.fill(); g.restore();
  g.fillStyle = '#f2f2ee'; g.fillRect(x - 38, cy - 2, 76, 4);
  g.fillStyle = '#c9ced9'; g.font = '600 26px Karla, sans-serif'; g.textAlign = 'center'; g.fillText(name, x, y + h + 52); g.textAlign = 'left';
}
function pill(g, x, y, w, h, t, on, size = 24) {
  g.fillStyle = on ? '#f5d76e' : '#2a2c31'; rr(g, x, y, w, h, 10); g.fill();
  g.fillStyle = on ? '#1a1a1a' : '#d6d9e0'; g.font = `600 ${size}px Karla, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + w / 2, y + h / 2 + 1);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}
function side(g, x, title, vals, btns, play) {               // one side column of the app: three faders, buttons, Ready
  pill(g, x + 40, 20, 370, 42, title, false, 22);
  ['Volume', 'Pitch', 'Mod'].forEach((n, i) => minilab(g, x + 95 + i * 130, 92, 220, vals[i], n));
  btns.forEach((b, i) => pill(g, x + 22 + i * 104, 392, 92, 44, b, play && i === 1, 24));
  g.strokeStyle = '#555'; g.lineWidth = 3; rr(g, x + 22, 450, 404, 52, 12); g.stroke();
  g.fillStyle = '#f5d76e'; g.font = '600 28px Karla, sans-serif'; g.textAlign = 'center'; g.fillText('Ready', x + 224, 486); g.textAlign = 'left';
}
function btn(g, x, y, w, h, t, on) {                         // one control button: dark, or lit teal with a green dot
  const drop = t.endsWith(' ▾'), label = drop ? t.slice(0, -2) : t;
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 6; g.shadowOffsetY = 2;
  const gr = g.createLinearGradient(0, y, 0, y + h);
  if (on) { gr.addColorStop(0, '#2a8fb0'); gr.addColorStop(1, '#1b6580'); } else { gr.addColorStop(0, '#30333a'); gr.addColorStop(1, '#23252a'); }
  g.fillStyle = gr; rr(g, x, y, w, h, 12); g.fill(); g.restore();
  g.strokeStyle = on ? '#5cc3e0' : '#41444c'; g.lineWidth = 1.5; rr(g, x + 0.75, y + 0.75, w - 1.5, h - 1.5, 12); g.stroke();
  let left = x + 16;
  if (on) { g.fillStyle = '#4ade80'; g.shadowColor = '#4ade80'; g.shadowBlur = 10; g.beginPath(); g.arc(x + 20, y + h / 2, 6, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0; left = x + 36; }
  const room = x + w - (drop ? 34 : 14) - left; let fs = 22;
  do { g.font = `600 ${fs}px Karla, sans-serif`; } while (g.measureText(label).width > room && --fs > 13);
  g.fillStyle = on ? '#ffffff' : '#dfe2e8'; g.textBaseline = 'middle'; g.textAlign = 'center';
  g.fillText(label, left + room / 2, y + h / 2 + 1);
  if (drop) { g.fillStyle = '#9aa0aa'; g.font = '600 18px Karla, sans-serif'; g.fillText('▾', x + w - 20, y + h / 2 + 1); }
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}
function panel(g, y) {                                        // the app's controls, sorted into four labelled groups
  const groups = [
    ['SCREEN', [['Smooth', 1], ['Spyglass', 1], ['Float', 1], ['Color ▾'], ['Hide mirror'], ['Full screen']]],
    ['SOUND', [['Sound: FM-1 only ▾', 0, 1], ['Studio Effects'], ['Sampler'], ['Sweeten Voice'], ['A = 440 Hz'], ['Tuning: Adaptive ▾', 0, 1]]],
    ['FM-1', [['Knobs', 1], ['Lights', lightsOn], ['Macros', 0, 1], ['Volume clamping: OFF ▾', 0, 1]], 'SLOOP 2.8.5'],
    ['LANGUAGE AND HELP', [['English ▾'], ['Keys: FM-1 ▾'], ['Voice'], ['Speak'], ['Learn']]],
  ];
  const gap = 20, cw = (1600 - 80 - gap * 3) / 4, ch = 1000 - y - 12;
  groups.forEach(([title, items, status], i) => {
    const x = 40 + i * (cw + gap);
    g.fillStyle = '#17181c'; rr(g, x, y, cw, ch, 16); g.fill(); g.strokeStyle = '#2c2e34'; g.lineWidth = 1.5; rr(g, x, y, cw, ch, 16); g.stroke();
    g.fillStyle = '#d9b46a'; g.font = '700 17px Karla, sans-serif'; g.letterSpacing = '2px'; g.fillText(title, x + 18, y + 30); g.letterSpacing = '0px';
    if (status) { g.textAlign = 'right'; g.fillStyle = '#c9ced9'; g.font = '600 17px Karla, sans-serif'; g.fillText(status, x + cw - 18, y + 30);
      const tw = g.measureText(status).width; g.fillStyle = '#4ade80'; g.beginPath(); g.arc(x + cw - 30 - tw, y + 24, 6, 0, Math.PI * 2); g.fill(); g.textAlign = 'left'; }
    const bw = (cw - 18 * 2 - 12) / 2, bh = 36; let col = 0, rowN = 0;
    for (const [t, on, wide] of items) {                       // two columns; a long one takes the whole row
      if (wide && col) { col = 0; rowN++; }
      btn(g, x + 18 + col * (bw + 12), y + 42 + rowN * (bh + 6), wide ? bw * 2 + 12 : bw, bh, t, on);
      if (wide || col) { col = 0; rowN++; } else col = 1;
    }
  });
}
function knob(g, cx, cy, r, a, name, sub, ring) {
  const gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.1, cx, cy, r); gr.addColorStop(0, '#5a5c62'); gr.addColorStop(1, '#16171a');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  if (ring) { g.strokeStyle = '#f5d76e'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, r + 9, 0, Math.PI * 2); g.stroke(); }
  g.strokeStyle = '#f5b83d'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + Math.sin(a) * r * 0.35, cy - Math.cos(a) * r * 0.35); g.lineTo(cx + Math.sin(a) * r * 0.85, cy - Math.cos(a) * r * 0.85); g.stroke();
  g.fillStyle = '#c9ced9'; g.font = '600 22px Karla, sans-serif'; g.textAlign = 'center'; g.fillText(name, cx, cy + r + 34);
  if (sub) { g.fillStyle = '#f5b83d'; g.fillText(sub, cx, cy + r + 60); } g.textAlign = 'left';
}
function keys(g, x, y, w, h) {                                // the FM-1's 27 keys (F3 .. G5), as in the app: 16 white, 11 black
  const ww = w / 16; let wi = 0; const blacks = [];
  for (let k = 0; k < 27; k++) {
    const pc = (5 + k) % 12;
    if ([1, 3, 6, 8, 10].includes(pc)) { blacks.push(wi); continue; }
    g.fillStyle = '#c8c8c8'; rr(g, x + wi * ww + 1.5, y, ww - 3, h, 4); g.fill(); wi++;
  }
  g.fillStyle = '#111214';
  for (const i of blacks) { rr(g, x + i * ww - ww * 0.32, y, ww * 0.64, h * 0.6, 3); g.fill(); }
}
const ease = t => t * t * (3 - 2 * t);
// The big screen's layout moves smoothly between three kinds: the whole app (one FM-1, full view), only the FM-1's
// screen (one FM-1, simple view), and a grid of screens (2 or 4 FM-1s: each shows only its screen, never the app).
let fmCount = 1; try { fmCount = +localStorage.getItem('bsw-fm1s') || 1; } catch (e) {}
if (![1, 2, 4].includes(fmCount)) fmCount = 1;
const lightsOn = true;
const units = [0, 1, 2, 3].map(() => ({ x: 560, y: 20, s: 480, a: 0 })); let chrome = 0, tags = 0, dirty = true;
function layout() {                                           // where each screen should be now
  const T = [];
  if (fmCount === 1) T.push(simple ? { x: 340, y: 40, s: 920 } : { x: 560, y: 20, s: 480 });
  else if (fmCount === 2) for (let i = 0; i < 2; i++) T.push({ x: 40 + i * 780, y: 170, s: 740 });
  else for (let i = 0; i < 4; i++) T.push({ x: 355 + (i % 2) * 460, y: 60 + (i >> 1) * 482, s: 430 });
  return { T: units.map((u, i) => i < fmCount ? { ...T[i], a: 1 } : { ...T[0], a: 0 }), chrome: fmCount === 1 && !simple ? 1 : 0, tags: fmCount > 1 ? 1 : 0 };
}
function settle(k) {                                          // moves everything a step toward the layout; true while moving
  const L = layout(); let moving = false;
  const step = (cur, to, eps) => { const d = to - cur; if (Math.abs(d) > eps) moving = true; return Math.abs(d) <= eps ? to : cur + d * k; };
  units.forEach((u, i) => { const t = L.T[i]; u.x = step(u.x, t.x, 0.3); u.y = step(u.y, t.y, 0.3); u.s = step(u.s, t.s, 0.3); u.a = step(u.a, t.a, 0.003); });
  chrome = step(chrome, L.chrome, 0.003); tags = step(tags, L.tags, 0.003); return moving;
}
function drawScreen() {
  const g = scr.getContext('2d');
  g.globalAlpha = 1; g.fillStyle = '#0b0c0f'; g.fillRect(0, 0, 1600, 1000);
  if (chrome > 0.01) {
    g.globalAlpha = chrome;
    side(g, 40, 'Keys: FM-1', [0.55, 0.5, 0.15], ['1', '2', '3', 'Dr'], false);
    side(g, 1110, 'Plays: FM-1 track 1', [0.85, 0.5, 0.15], ['Stop', 'Play', 'Rec'], true);
    ['OCT-', 'OCT+', 'HOME', 'EDIT', 'SEL', 'ENV', 'LFO', 'FX', 'GLO', 'ARP', 'SEQ', 'SAVE', 'REC', 'PLAY'].forEach((t, i) => pill(g, 40 + i * 109, 520, 100, 40, t, i === 2, 20));
    [['SELECT'], ['ALGORITHM'], ['KNOB 1', 'SWING 0', 1], ['KNOB 2', 'LEVEL 100'], ['KNOB 3', 'STEPS 1'], ['KNOB 4', 'PAN -1'], ['PRESETS'], ['MASTER']]
      .forEach(([n, s, ring], i) => knob(g, 135 + i * 190, 676, 30, -0.4 + i * 0.13, n, s, ring));
    keys(g, 40, 568, 1520, 76);
    panel(g, 776);
  }
  for (let i = units.length - 1; i >= 0; i--) {
    const u = units[i]; if (u.a < 0.01) continue; g.globalAlpha = u.a;
    g.fillStyle = '#000'; g.fillRect(u.x - 6, u.y - 6, u.s + 12, u.s + 12); sloop(g, u.x, u.y, u.s, i);
    if (tags > 0.01) { g.globalAlpha = u.a * tags; pill(g, u.x - 6, u.y - 50, 120, 40, 'FM-1 ' + (i + 1), i === 0, 22); }
  }
  g.globalAlpha = 1; scrTex.needsUpdate = true;
}
function setCount(n) {
  fmCount = n; document.querySelectorAll('[data-fm]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.fm === n)));
  try { localStorage.setItem('bsw-fm1s', String(n)); } catch (e) {}
}
document.querySelectorAll('[data-fm]').forEach(b => b.addEventListener('click', () => setCount(+b.dataset.fm)));
function drawLcd() { sloop(lcd.getContext('2d'), 0, 0, 480); lcdTex.needsUpdate = true; }
drawLcd();

// ---- the FM-1 in the tray, brass knobs, its own screen showing SLOOP
const fmParts = [], leds = {}; let fm = null;
// Lights: the FM-1's key lights follow track 1, an arpeggio on C, E, G and the C above (white keys 0, 2, 4, 7)
const ARP = ['key_lower_00', 'key_lower_02', 'key_lower_04', 'key_lower_07', 'key_lower_04', 'key_lower_02'];
function lights(t) { if (!lightsOn) return; const on = ARP[Math.floor(t * 4) % ARP.length], f = 1 - (t * 4 % 1); for (const k in leds) leds[k].emissiveIntensity += ((k === on ? 2.2 * f : 0) - leds[k].emissiveIntensity) * 0.35; }
new GLTFLoader().load(new URL('fm1.glb', import.meta.url).href, gl => {
  fm = gl.scene; fm.rotation.x = -Math.PI / 2; fm.position.set(0, SL + 0.0016 + 0.017, 0.004); root.add(fm);
  fm.traverse(o => {
    if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; fmParts.push(o);
    const n = o.material && o.material.name;
    if (n === 'anodized knob') o.material = brass; else if (n === 'knob bevel') o.material = brassDull;
  });
  fm.traverse(o => { if (o.isMesh && /^key_(lower|upper)_\d\d_led$/.test(o.material?.name || '')) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(0x3b82f6); o.material.emissiveIntensity = 0; leds[o.material.name.replace('_led', '')] = o.material; } });
  const l = fm.getObjectByName('lcd'); if (l) { l.material = new THREE.MeshBasicMaterial({ map: lcdTex, toneMapped: false }); l.castShadow = false; }
  $('loading')?.remove();
}, undefined, () => { const el = $('loading'); if (el) el.textContent = tt('The FM-1 model could not load.'); });

// ---- the lid angle (0 shut, 110 open)
const lidIn = $('lid'); let lidTarget = +lidIn.value, lidNow = lidTarget;
lidIn.addEventListener('input', () => { if (inside) { stepOut(); lidIn.value = lidTarget; return; } lidTarget = +lidIn.value; });

// ---- simple / full: the icon morphs between bare bones and a fat guy, and the big screen follows; remembered
const viewBtn = $('view'); let simple = false;
try { simple = localStorage.getItem('bsw-view') === 'simple'; } catch (e) {}
let morph = simple ? 0 : 1, morphTo = morph, drawn = -1;
function setView(s) {
  simple = s; morphTo = s ? 0 : 1; viewBtn.setAttribute('aria-pressed', String(s));
  $('viewLabel').textContent = s ? tt('Simple view') : tt('Full view');
  try { localStorage.setItem('bsw-view', s ? 'simple' : 'full'); } catch (e) {}
}
viewBtn.addEventListener('click', () => setView(!simple)); setView(simple); setCount(fmCount); settle(1);
function drawIcon(p) {
  const q = ease(p);
  $('mBody').setAttribute('rx', 3 + q * 10); $('mBody').setAttribute('ry', 10 + q * 3);
  $('mHead').setAttribute('r', 5 + q * 1.5); $('mRibs').setAttribute('opacity', 1 - q);
  $('mLimbs').setAttribute('stroke-width', 2 + q * 5);
  $('mArmL').setAttribute('d', `M${21 - q * 6} 18 L${12 - q * 4} 28`); $('mArmR').setAttribute('d', `M${27 + q * 6} 18 L${36 + q * 4} 28`);
  $('mLegL').setAttribute('d', `M${22 - q * 3} 34 L${18 - q * 2} 46`); $('mLegR').setAttribute('d', `M${26 + q * 3} 34 L${30 + q * 2} 46`);
}

// ---- camera presets
const cams = { player: [0, 0.29, 0.46], front: [0, 0.11, 0.5], top: [0, 0.56, 0.03], side: [0.5, 0.16, 0.1] };
let camTo = null, tgtTo = null, inside = false, back = null;
const homeTarget = controls.target.clone();
const camBtns = document.querySelectorAll('[data-cam]');
const markCam = n => camBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cam === n)));
controls.addEventListener('start', () => markCam(''));
markCam('player');
camBtns.forEach(b => b.addEventListener('click', () => { markCam(b.dataset.cam); stepOut(false); tgtTo = homeTarget.clone(); camTo = new THREE.Vector3(...cams[b.dataset.cam]); }));

// ---- click the big screen: the whole view grows to fill the window, the case grows, the lid swings upright and the
// camera pans to the screen until it and its wood frame fill the view, like a painting on a gallery wall;
// click again (or press Escape) to step back
const BIG = 1.45; let caseScale = 1, caseTo = 1, lidBefore = null;
const ph = document.createElement('div');                     // keeps the page's place while the stage is lifted out
function expand(on) {
  const ease = 'left .7s cubic-bezier(.4,0,.2,1), top .7s cubic-bezier(.4,0,.2,1), width .7s cubic-bezier(.4,0,.2,1), height .7s cubic-bezier(.4,0,.2,1)';
  if (on) {
    const r = stage.getBoundingClientRect(); ph.style.height = r.height + 'px'; stage.after(ph);
    Object.assign(stage.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', zIndex: 50, transition: 'none' });
    stage.offsetWidth; stage.style.transition = reduce ? 'none' : ease;
    Object.assign(stage.style, { left: '0px', top: '0px', width: '100vw', height: '100vh' }); document.documentElement.style.overflow = 'hidden';
  } else {
    const r = ph.getBoundingClientRect(); stage.style.transition = reduce ? 'none' : ease;
    Object.assign(stage.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    setTimeout(() => { if (!inside) { stage.removeAttribute('style'); ph.remove(); document.documentElement.style.overflow = ''; } }, reduce ? 0 : 720);
  }
}
function aimAtScreen() {                                      // where the camera should be, from where the screen is now
  const c = glass.getWorldPosition(new THREE.Vector3()), n = new THREE.Vector3(0, 0, 1).applyQuaternion(glass.getWorldQuaternion(new THREE.Quaternion()));
  const v = THREE.MathUtils.degToRad(camera.fov) / 2, h = Math.atan(Math.tan(v) * camera.aspect);
  const dist = Math.max((W * caseScale * 1.1 / 2) / Math.tan(h), (D * caseScale * 1.25 / 2) / Math.tan(v));
  const down = new THREE.Vector3(0, -0.01 * caseScale, 0);
  tgtTo = c.clone().add(down); camTo = c.clone().addScaledVector(n, dist).add(down);
}
function stepIn() {
  back = { pos: camera.position.clone(), tgt: controls.target.clone() }; inside = true;
  lidBefore = lidTarget; lidTarget = 95; lidIn.value = 95; caseTo = BIG; expand(true);
  try { localStorage.setItem('bsw-inside', '1'); } catch (e) {}
  hint.textContent = tt('Click the screen again to step back');
}
function stepOut(restoreCam = true) {
  if (!inside) return; inside = false; caseTo = 1;
  if (lidBefore !== null) { lidTarget = lidBefore; lidIn.value = lidBefore; }
  if (restoreCam && back) { camTo = back.pos; tgtTo = back.tgt; }
  expand(false); hint.textContent = tt('Click the big screen to step into it');
  try { localStorage.removeItem('bsw-inside'); } catch (e) {}
}
const hint = document.createElement('div'); hint.id = 'stepHint'; hint.textContent = tt('Click the big screen to step into it');
Object.assign(hint.style, { position: 'absolute', top: '12px', left: '50%', transform: 'translateX(-50%)', padding: '6px 14px', borderRadius: '999px',
  background: 'rgba(20,14,10,.72)', color: '#ecd9b0', font: '600 14px Karla, sans-serif', pointerEvents: 'none' });
stage.appendChild(hint);
let downAt = null;
canvas.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; }, true);
canvas.addEventListener('click', e => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;     // a drag, not a click
  const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ptr, camera); const hit = ray.intersectObjects([glass, ...fmParts], false)[0];
  if (hit && hit.object === glass && lidNow > 30) inside ? stepOut() : stepIn();
});
addEventListener('keydown', e => { if (e.key === 'Escape' && inside) stepOut(); });
camera.position.set(...cams.player);

// ---- touch the FM-1: keys and buttons go down, knobs turn when dragged up or down
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let drag = null;
function part(e) {
  const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ptr, camera); const h = ray.intersectObjects(fmParts, false)[0]; if (!h) return null;
  for (let o = h.object; o && o !== fm; o = o.parent) {
    const base = o.name.replace(/_(top|led|indicator)$/, '');
    if (/^(key_(lower|upper)_\d\d|knob_[a-z0-9]+|button_[a-z_]+)$/.test(base)) return fm.getObjectByName(base);
  }
  return null;
}
canvas.addEventListener('pointerdown', e => {
  const o = part(e); if (!o) return;
  if (o.name.startsWith('knob_')) { drag = { o, y: e.clientY }; controls.enabled = false; canvas.setPointerCapture(e.pointerId); return; }
  const z = o.position.z; o.position.z = z - 0.0012; setTimeout(() => o.position.z = z, 160);
});
canvas.addEventListener('pointermove', e => { if (!drag) return; drag.o.rotation.z += (e.clientY - drag.y) * 0.03; drag.y = e.clientY; });
const endDrag = () => { drag = null; controls.enabled = true; };
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);

// ---- size, loop
function size() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
new ResizeObserver(size).observe(stage); size();
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function frame() {
  lidNow += (lidTarget - lidNow) * (reduce ? 1 : 0.12); lid.rotation.x = -THREE.MathUtils.degToRad(lidNow);
  morph += (morphTo - morph) * (reduce ? 1 : 0.1); if (Math.abs(morph - morphTo) < 0.002) morph = morphTo;
  if (morph !== drawn) { drawIcon(morph); drawn = morph; }
  if (!reduce) lights(performance.now() / 1000);
  if (settle(reduce ? 1 : 0.1) || dirty) { drawScreen(); dirty = false; }
  caseScale += (caseTo - caseScale) * (reduce ? 1 : 0.08); if (Math.abs(caseTo - caseScale) < 0.0005) caseScale = caseTo; root.scale.setScalar(caseScale);
  if (inside) aimAtScreen();
  if (camTo) { camera.position.lerp(camTo, reduce ? 1 : 0.08); if (camera.position.distanceTo(camTo) < 0.0005) camTo = null; }
  if (tgtTo) { controls.target.lerp(tgtTo, reduce ? 1 : 0.08); if (controls.target.distanceTo(tgtTo) < 0.0005) tgtTo = null; }
  controls.update(); renderer.render(scene, camera); requestAnimationFrame(frame);
}
document.fonts?.ready.then(() => { drawn = -1; dirty = true; drawLcd(); });
frame();
try { if (localStorage.getItem('bsw-inside') === '1') setTimeout(stepIn, 400); } catch (e) {}   // it was stepped in last time

// ---- the cut list
const cuts = [
  ['Base: front and back', 2, '266 × 34 × 12', 'nogal cafetero'],
  ['Base: sides', 2, '162 × 34 × 12', 'nogal cafetero'],
  ['Base: bottom panel', 1, '266 × 186 × 6', 'nogal cafetero'],
  ['Lid: front and back', 2, '266 × 16 × 12', 'nogal cafetero'],
  ['Lid: sides', 2, '162 × 16 × 12', 'nogal cafetero'],
  ['Lid: back panel', 1, '266 × 186 × 5', 'nogal cafetero'],
  ['Leather or felt lining for the tray', 1, '242 × 162', 'leather'],
  ['Brass knob caps for the FM-1 (lathe, to fit its knobs)', 8, '14 Ø × 10', 'brass bar'],
  ['Brass piano hinge', 1, '236 long', 'brass'],
  ['Brass corner caps', 12, '16 × 16 × 12', 'brass'],
  ['Brass case latches', 2, 'about 22 × 16', 'brass'],
];
$('cuts').innerHTML = cuts.map(r => '<tr>' + r.map(c => `<td>${typeof c === 'string' ? tt(c) : c}</td>`).join('') + '</tr>').join('');
}
