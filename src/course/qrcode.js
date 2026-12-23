// qrcode.js: a QR code maker in plain JS, ported line for line from Patrick Kellogg's "Certificate ID & QR Verifier for
// LearnDash" (includes/class-qrcode.php, CP_LD_QRCode): byte mode, error correction level M, versions 1-10, the 8
// masks scored the same way. No library. qrMatrix(text) -> rows of 0/1 (null if too long); qrSvgPath for drawing.

const EXP = new Array(512), LOG = new Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = (x << 1) ^ (x & 128 ? 285 : 0); }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
}
const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : EXP[(LOG[a] + LOG[b]) % 255]);
function polyMul(p, q) {
  const r = new Array(p.length + q.length - 1).fill(0);
  p.forEach((pi, i) => q.forEach((qj, j) => { r[i + j] ^= gfMul(pi, qj); }));
  return r;
}
function rsGenerator(n) {
  let g = [1];
  for (let i = 0; i < n; i++) g = polyMul(g, [1, EXP[i]]);
  return g;
}
function rsEncode(data, nEc) {
  const gen = rsGenerator(nEc);
  const msg = data.concat(new Array(nEc).fill(0));
  for (let i = 0; i < data.length; i++) {
    const c = msg[i];
    if (c !== 0) for (let j = 1; j <= nEc; j++) msg[i + j] ^= gfMul(gen[j], c);
  }
  return msg.slice(data.length);
}

// [max data bytes, ec per block, blocks1, data per block1, blocks2, data per block2] for level M
const VER = {
  1: [16, 10, 1, 16, 0, 0], 2: [28, 16, 1, 28, 0, 0], 3: [44, 26, 1, 44, 0, 0], 4: [64, 18, 2, 32, 0, 0],
  5: [86, 24, 2, 43, 0, 0], 6: [108, 16, 4, 27, 0, 0], 7: [124, 18, 4, 31, 0, 0], 8: [154, 22, 2, 38, 2, 39],
  9: [182, 22, 3, 36, 2, 37], 10: [216, 26, 4, 43, 1, 44],
};
const ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50] };
const FORMAT = [0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0];

const countBits = (v) => (v <= 9 ? 8 : 16);
function pickVersion(n) {
  for (let v = 1; v <= 10; v++) if (Math.ceil((4 + countBits(v) + 8 * n) / 8) <= VER[v][0]) return v;
  return null;
}
const pushBits = (bits, value, len) => { for (let i = len - 1; i >= 0; i--) bits.push((value >> i) & 1); };

function encode(bytes, version) {
  const [max, ecN, b1, d1, b2, d2] = VER[version];
  const bits = [];
  pushBits(bits, 0b0100, 4);
  pushBits(bits, bytes.length, countBits(version));
  bytes.forEach((b) => pushBits(bits, b, 8));
  pushBits(bits, 0, Math.min(4, 8 * max - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const cw = [];
  for (let i = 0; i < bits.length; i += 8) { let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | (bits[i + j] || 0); cw.push(b); }
  for (let pi = 0; cw.length < max; pi++) cw.push(pi % 2 ? 0x11 : 0xec);
  const blocks = [], ecBlocks = [];
  let off = 0;
  for (let i = 0; i < b1; i++) { const bl = cw.slice(off, off + d1); blocks.push(bl); ecBlocks.push(rsEncode(bl, ecN)); off += d1; }
  for (let i = 0; i < b2; i++) { const bl = cw.slice(off, off + d2); blocks.push(bl); ecBlocks.push(rsEncode(bl, ecN)); off += d2; }
  const out = [];
  const maxLen = b2 > 0 ? d2 : d1;
  for (let c = 0; c < maxLen; c++) blocks.forEach((bl) => { if (c < bl.length) out.push(bl[c]); });
  for (let c = 0; c < ecN; c++) ecBlocks.forEach((ec) => out.push(ec[c]));
  return out;
}

function buildMatrix(codewords, version) {
  const size = 4 * version + 17;
  const m = Array.from({ length: size }, () => new Array(size).fill(-1));
  const r = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (row, col, v) => { m[row][col] = v; r[row][col] = true; };
  const finder = (top, left) => {
    for (let row = -1; row <= 7; row++) for (let col = -1; col <= 7; col++) {
      const ro = top + row, co = left + col;
      if (ro < 0 || co < 0 || ro >= size || co >= size) continue;
      let v;
      if (row === -1 || row === 7 || col === -1 || col === 7) v = 0;
      else if (row >= 1 && row <= 5 && col >= 1 && col <= 5) v = row >= 2 && row <= 4 && col >= 2 && col <= 4 ? 1 : 0;
      else v = 1;
      set(ro, co, v);
    }
  };
  finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
  for (let i = 8; i < size - 8; i++) { const v = i % 2 === 0 ? 1 : 0; set(6, i, v); set(i, 6, v); }
  const pos = ALIGN[version];
  for (const row of pos) for (const col of pos) {
    if ((row <= 8 && col <= 8) || (row <= 8 && col >= size - 8) || (row >= size - 8 && col <= 8)) continue;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++)
      set(row + dr, col + dc, Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0) ? 1 : 0);
  }
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
    const vbits = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const bit = (vbits >> i) & 1, a = size - 11 + (i % 3), b = Math.floor(i / 3);
      set(b, a, bit); set(a, b, bit);
    }
  }
  for (let i = 0; i <= 8; i++) { m[8][i] = 0; r[8][i] = true; m[i][8] = 0; r[i][8] = true; }
  for (let i = size - 8; i < size; i++) { m[8][i] = 0; r[8][i] = true; }
  for (let i = size - 7; i < size; i++) { m[i][8] = 0; r[i][8] = true; }
  m[4 * version + 9][8] = 1; r[4 * version + 9][8] = true;
  // data, zigzag
  const bits = [];
  codewords.forEach((cw) => { for (let b = 7; b >= 0; b--) bits.push((cw >> b) & 1); });
  let k = 0, up = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right--;
    for (let vert = 0; vert < size; vert++) {
      const row = up ? size - 1 - vert : vert;
      for (let lr = 0; lr < 2; lr++) {
        const col = right - lr;
        if (!r[row][col]) { m[row][col] = k < bits.length ? bits[k] : 0; k++; }
      }
    }
    up = !up;
  }
  return [m, r];
}

function maskBit(p, row, col) {
  switch (p) {
    case 0: return (row + col) % 2 === 0;
    case 1: return row % 2 === 0;
    case 2: return col % 3 === 0;
    case 3: return (row + col) % 3 === 0;
    case 4: return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5: return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6: return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    case 7: return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
  }
  return false;
}

function placeFormat(m, p, size) {
  const fmt = FORMAT[p];
  const P = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]];
  for (let i = 0; i < 15; i++) m[P[i][0]][P[i][1]] = (fmt >> (14 - i)) & 1;
  for (let i = 0; i < 8; i++) m[8][size - 1 - i] = (fmt >> i) & 1;
  for (let i = 8; i < 15; i++) m[size - 15 + i][8] = (fmt >> i) & 1;
  m[size - 8][8] = 1;
}

function runPenalty(line) {
  let s = 0, run = 1;
  for (let i = 1; i < line.length; i++) {
    if (line[i] === line[i - 1]) run++;
    else { if (run >= 5) s += 3 + (run - 5); run = 1; }
  }
  if (run >= 5) s += 3 + (run - 5);
  return s;
}

function penalty(m, size) {
  let s = 0;
  for (let row = 0; row < size; row++) s += runPenalty(m[row]);
  for (let col = 0; col < size; col++) s += runPenalty(m.map((row) => row[col]));
  for (let row = 0; row < size - 1; row++) for (let col = 0; col < size - 1; col++) {
    const v = m[row][col];
    if (v === m[row][col + 1] && v === m[row + 1][col] && v === m[row + 1][col + 1]) s += 3;
  }
  let dark = 0;
  m.forEach((row) => row.forEach((v) => { if (v === 1) dark++; }));
  const pct = Math.trunc((dark / (size * size)) * 100);
  const prev5 = Math.trunc(pct / 5) * 5, next5 = prev5 + 5;
  s += (Math.min(Math.abs(prev5 - 50), Math.abs(next5 - 50)) / 5) * 10;
  return s;
}

export function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const version = pickVersion(bytes.length);
  if (!version) return null;
  const [matrix, reserved] = buildMatrix(encode(bytes, version), version);
  const size = matrix.length;
  let best = Infinity, bestM = matrix;
  for (let p = 0; p <= 7; p++) {
    const m = matrix.map((row) => row.slice());
    for (let row = 0; row < size; row++) for (let col = 0; col < size; col++)
      if (!reserved[row][col] && maskBit(p, row, col)) m[row][col] ^= 1;
    placeFormat(m, p, size);
    const sc = penalty(m, size);
    if (sc < best) { best = sc; bestM = m; }
  }
  return bestM;
}

// One SVG path for the dark modules, with a 4-module quiet zone: viewBox "0 0 n+8 n+8".
export function qrSvgPath(matrix) {
  let d = "";
  matrix.forEach((row, y) => row.forEach((v, x) => { if (v === 1) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
  return d;
}
