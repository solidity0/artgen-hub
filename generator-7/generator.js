// ============================================================
// generator.js  —  Generator 7: MISFITS
// Quirky hand-drawn cartoon robots on cream paper: odd heads, googly eyes,
// toothy grins, antennae and propellers, confetti doodles all around.
//   Node: module.exports        Browser: inlined into index.html by build.js -> window.MisfitGen
// ============================================================

(function () { // own scope: the page script shares the global scope, so nothing here may leak names

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function weightedPick(rng, pool) {
  const total = pool.reduce((s, p) => s + p.weight, 0);
  let r = rng() * total;
  for (const p of pool) { if (r < p.weight) return p; r -= p.weight; }
  return pool[pool.length - 1];
}
const TIER_FALLBACK = {
  common:   ['common', 'uncommon', 'rare'],
  uncommon: ['uncommon', 'rare', 'common'],
  rare:     ['rare', 'uncommon', 'common']
};
function pickByRarity(rng, pool, tier) {
  if (!tier || tier === 'any') return weightedPick(rng, pool);
  const order = TIER_FALLBACK[tier] || ['common', 'uncommon', 'rare'];
  for (const t of order) { const sub = pool.filter(p => p.rarity === t); if (sub.length) return weightedPick(rng, sub); }
  return weightedPick(rng, pool);
}
function shadeColor(hex, percent) {
  const num = parseInt(hex.replace('#', ''), 16);
  let r = (num >> 16) & 0xff, g = (num >> 8) & 0xff, b = num & 0xff;
  const t = percent < 0 ? 0 : 255, p = Math.abs(percent) / 100;
  r = Math.round((t - r) * p) + r; g = Math.round((t - g) * p) + g; b = Math.round((t - b) * p) + b;
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}
const CHAIN_THEMES = { bitcoin: '#f7931a', ethereum: '#627eea', robinhood: '#00c805' };

// ---------- traits ----------
const C = (id, hex, weight, rarity) => ({ id, hex, weight, rarity });
const T = (id, weight, rarity) => ({ id, weight, rarity });
const TRAITS = {
  background: [
    C('cream', '#f6ecd9', 30, 'common'), C('paper', '#efe6d2', 22, 'common'), C('peach', '#f9dcc8', 14, 'uncommon'),
    C('mint', '#dcefe2', 12, 'uncommon'), C('sky', '#dbe8f4', 12, 'uncommon'), C('butter', '#f8eeb8', 8, 'rare'), C('lilac', '#e6ddf3', 6, 'rare')
  ],
  paper: [T('plain', 50, 'common'), T('speckled', 22, 'uncommon'), T('grid', 12, 'uncommon'), T('dots', 10, 'rare'), T('stripes', 6, 'rare')],
  headShape: [
    T('box', 26, 'common'), T('capsule', 18, 'common'), T('bucket', 14, 'uncommon'), T('tall_box', 14, 'uncommon'),
    T('mask', 12, 'uncommon'), T('tv', 9, 'rare'), T('lightbulb', 7, 'rare')
  ],
  headColor: [
    C('orange', '#f08a3c', 18, 'common'), C('teal', '#4fa7a3', 16, 'common'), C('pink', '#ef6f9a', 14, 'common'),
    C('mustard', '#e8b43a', 12, 'uncommon'), C('olive', '#9a8a4a', 10, 'uncommon'), C('sky', '#6fb2e0', 10, 'uncommon'),
    C('tomato', '#e2533f', 8, 'rare'), C('violet', '#8c6bc8', 6, 'rare')
  ],
  bodyColor: [
    C('grey', '#a9b3b8', 18, 'common'), C('teal', '#4fa7a3', 14, 'common'), C('pink', '#ef6f9a', 14, 'common'),
    C('mustard', '#e8b43a', 12, 'uncommon'), C('sky', '#6fb2e0', 12, 'uncommon'), C('brown', '#8a6648', 10, 'uncommon'),
    C('tomato', '#e2533f', 6, 'rare'), C('lime', '#9ccf4a', 6, 'rare')
  ],
  bodyShape: [T('box', 30, 'common'), T('barrel', 22, 'common'), T('tall', 16, 'uncommon'), T('round', 12, 'uncommon'), T('bell', 8, 'rare')],
  eyes: [
    T('googly', 28, 'common'), T('mismatched', 18, 'common'), T('goggles', 14, 'uncommon'), T('sleepy', 12, 'uncommon'),
    T('spiral', 9, 'uncommon'), T('cyclops', 8, 'rare'), T('hearts', 5, 'rare'), T('stars', 3, 'rare')
  ],
  mouth: [
    T('toothy_grin', 26, 'common'), T('big_grin', 18, 'common'), T('zigzag', 14, 'uncommon'), T('grille', 12, 'uncommon'),
    T('ooh', 10, 'uncommon'), T('smirk', 10, 'uncommon'), T('fangs', 6, 'rare'), T('tongue', 4, 'rare')
  ],
  topper: [
    T('antenna', 24, 'common'), T('twin_antennae', 14, 'common'), T('none', 12, 'common'), T('propeller', 12, 'uncommon'),
    T('spring', 12, 'uncommon'), T('bulb', 8, 'uncommon'), T('halo', 6, 'rare'), T('satellite', 6, 'rare'), T('crown', 3, 'rare')
  ],
  chest: [
    T('dial', 18, 'common'), T('buttons', 18, 'common'), T('shapes', 14, 'common'), T('star', 12, 'uncommon'),
    T('screen', 10, 'uncommon'), T('clock', 9, 'uncommon'), T('heart', 7, 'rare'), T('none', 8, 'common')
  ],
  limbColor: [C('silver', '#c2cbd0', 30, 'common'), C('navy', '#3d4f7a', 18, 'common'), C('pink', '#f29ab6', 14, 'uncommon'), C('yellow', '#f3cf4a', 12, 'uncommon'), C('mint', '#8fd3b8', 10, 'rare')],
  pose: [T('standing', 34, 'common'), T('waving', 24, 'common'), T('cheering', 14, 'uncommon'), T('arms_out', 14, 'uncommon'), T('jumping', 8, 'rare')],
  shadow: [C('blue', '#9cc3e6', 24, 'common'), C('pink', '#f2a7c3', 22, 'common'), C('yellow', '#f4d06b', 18, 'common'), C('lilac', '#c3b0e6', 12, 'uncommon'), C('mint', '#a6dcc4', 10, 'uncommon')],
  confetti: [T('busy', 30, 'common'), T('some', 30, 'common'), T('lots', 14, 'uncommon'), T('stars_only', 10, 'uncommon'), T('none', 6, 'rare')]
};

// 1/1-only values: the engine swaps these in for one-of-ones (unless the trait is locked)
const OO_BG = [C('midnight', '#1d2338', 3, 'oneOfOne'), C('blueprint', '#24508f', 3, 'oneOfOne'), C('gold_leaf', '#e9c46a', 2, 'oneOfOne'), C('bubblegum', '#ff9fd0', 2, 'oneOfOne')];
const OO_HEAD = [C('chrome', '#d8dee3', 3, 'oneOfOne'), C('gold', '#e8b923', 3, 'oneOfOne'), C('rainbow', '#ef6f9a', 2, 'oneOfOne')];
const ONE_OF_ONE = {
  background: (rng) => weightedPick(rng, OO_BG),
  headColor: (rng) => weightedPick(rng, OO_HEAD)
};

const CATEGORY_META = [
  { key: 'headShape', label: 'Head' }, { key: 'headColor', label: 'Head color', swatch: 'hex' },
  { key: 'eyes', label: 'Eyes' }, { key: 'mouth', label: 'Mouth' }, { key: 'topper', label: 'Topper' },
  { key: 'bodyShape', label: 'Body' }, { key: 'bodyColor', label: 'Body color', swatch: 'hex' }, { key: 'chest', label: 'Chest panel' },
  { key: 'limbColor', label: 'Limbs', swatch: 'hex' }, { key: 'pose', label: 'Pose' },
  { key: 'confetti', label: 'Confetti' }, { key: 'shadow', label: 'Floor shadow', swatch: 'hex' },
  { key: 'paper', label: 'Paper' }, { key: 'background', label: 'Background', swatch: 'hex' }
];
const MAJOR = ['headShape', 'eyes', 'topper', 'bodyShape'];
const ORDER = ['background', 'paper', 'headShape', 'headColor', 'bodyColor', 'bodyShape', 'eyes', 'mouth', 'topper', 'chest', 'limbColor', 'pose', 'shadow', 'confetti'];

// ---------- drawing helpers ----------
const INK = '#2b2320';
let HID = 0; // per-render id suffix so clip paths / gradients never collide when many SVGs share a page
const f = (n) => Math.round(n * 10) / 10;
function att(o) { let s = ''; for (const k in o) if (o[k] !== undefined && o[k] !== null) s += ` ${k}="${o[k]}"`; return s; }
const P = (d, fill, sw, extra) => `<path${att(Object.assign({ d, fill: fill || 'none', stroke: INK, 'stroke-width': sw == null ? 4 : sw, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, extra || {}))}/>`;
const CIR = (cx, cy, r, fill, sw, extra) => `<circle${att(Object.assign({ cx: f(cx), cy: f(cy), r: f(r), fill, stroke: sw === 0 ? undefined : INK, 'stroke-width': sw == null ? 4 : sw }, extra || {}))}/>`;
const ELL = (cx, cy, rx, ry, fill, sw, extra) => `<ellipse${att(Object.assign({ cx: f(cx), cy: f(cy), rx: f(rx), ry: f(ry), fill, stroke: sw === 0 ? undefined : INK, 'stroke-width': sw == null ? 4 : sw }, extra || {}))}/>`;
// slightly wobbly rounded rectangle: corners jittered a touch so it reads hand-drawn
function wobRect(rng, x, y, w, h, r) {
  const j = () => (rng() - 0.5) * 3;
  const a = [x + j(), y + j()], b = [x + w + j(), y + j()], c = [x + w + j(), y + h + j()], d = [x + j(), y + h + j()];
  return `M${f(a[0] + r)} ${f(a[1])} L${f(b[0] - r)} ${f(b[1])} Q${f(b[0])} ${f(b[1])} ${f(b[0])} ${f(b[1] + r)} L${f(c[0])} ${f(c[1] - r)} Q${f(c[0])} ${f(c[1])} ${f(c[0] - r)} ${f(c[1])} L${f(d[0] + r)} ${f(d[1])} Q${f(d[0])} ${f(d[1])} ${f(d[0])} ${f(d[1] - r)} L${f(a[0])} ${f(a[1] + r)} Q${f(a[0])} ${f(a[1])} ${f(a[0] + r)} ${f(a[1])} Z`;
}
function star(cx, cy, r, pts) {
  let d = ''; const n = pts || 5;
  for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r * 0.45 : r; d += (i ? 'L' : 'M') + f(cx + Math.cos(a) * rr) + ' ' + f(cy + Math.sin(a) * rr); }
  return d + 'Z';
}
function sparkle(cx, cy, r) { const i = r * 0.25; return `M${f(cx)} ${f(cy - r)} Q${f(cx + i)} ${f(cy - i)} ${f(cx + r)} ${f(cy)} Q${f(cx + i)} ${f(cy + i)} ${f(cx)} ${f(cy + r)} Q${f(cx - i)} ${f(cy + i)} ${f(cx - r)} ${f(cy)} Q${f(cx - i)} ${f(cy - i)} ${f(cx)} ${f(cy - r)}Z`; }
function heart(cx, cy, s) { return `M${f(cx)} ${f(cy + s * 0.9)} C${f(cx - s * 1.4)} ${f(cy - s * 0.1)} ${f(cx - s * 0.7)} ${f(cy - s * 1.1)} ${f(cx)} ${f(cy - s * 0.35)} C${f(cx + s * 0.7)} ${f(cy - s * 1.1)} ${f(cx + s * 1.4)} ${f(cy - s * 0.1)} ${f(cx)} ${f(cy + s * 0.9)}Z`; }
const anim = (on, s) => (on ? s : '');

const DOODLE_COLORS = ['#ef6f9a', '#f08a3c', '#4fa7a3', '#e8b43a', '#6fb2e0', '#8c6bc8', '#e2533f', '#2b2320'];

// ---------- parts ----------
function drawPaper(bg, paper, rng) {
  let s = `<rect width="480" height="480" fill="${bg.hex}"/>`;
  const ink = shadeColor(bg.hex, -14), dark = ['midnight', 'blueprint'].includes(bg.id);
  const line = dark ? shadeColor(bg.hex, 18) : ink;
  if (paper.id === 'speckled') for (let i = 0; i < 90; i++) s += `<circle cx="${f(rng() * 480)}" cy="${f(rng() * 480)}" r="${f(0.6 + rng() * 1.3)}" fill="${line}" opacity=".55"/>`;
  if (paper.id === 'grid') { for (let k = 24; k < 480; k += 32) s += `<path d="M${k} 0V480M0 ${k}H480" stroke="${line}" stroke-width="1.2" opacity=".6"/>`; }
  if (paper.id === 'dots') for (let x = 20; x < 480; x += 30) for (let y = 20; y < 480; y += 30) s += `<circle cx="${x}" cy="${y}" r="2.2" fill="${line}" opacity=".6"/>`;
  if (paper.id === 'stripes') for (let k = -480; k < 480; k += 36) s += `<path d="M${k} 480L${k + 480} 0" stroke="${line}" stroke-width="10" opacity=".35"/>`;
  return s;
}

function drawConfetti(kind, rng, live) {
  if (kind.id === 'none') return '';
  const n = { busy: 16, some: 10, lots: 26, stars_only: 12 }[kind.id] || 12;
  let s = '';
  for (let i = 0, tries = 0; i < n && tries < 400; tries++) {
    const x = 24 + rng() * 432, y = 24 + rng() * 380;
    if (x > 120 && x < 360 && y > 70 && y < 440) continue; // keep the robot clear
    i++;
    const col = DOODLE_COLORS[Math.floor(rng() * DOODLE_COLORS.length)], kindN = kind.id === 'stars_only' ? (rng() < 0.6 ? 0 : 1) : Math.floor(rng() * 7);
    const rot = Math.floor(rng() * 360), sz = 0.8 + rng() * 0.6;
    let g = '';
    if (kindN === 0) g = P(star(0, 0, 10 * sz), col, 2.5);
    else if (kindN === 1) g = P(sparkle(0, 0, 9 * sz), col, 0);
    else if (kindN === 2) g = P(`M-12 0 A5 5 0 0 1 -12 -10 H8 A5 5 0 0 1 8 0Z`, col, 2.5) + P('M-2 -10V0', 'none', 2.5); // pill
    else if (kindN === 3) g = P('M-9 0H9', 'none', 3) + CIR(-11, 0, 5, col, 2.5) + CIR(11, 0, 5, col, 2.5); // dumbbell
    else if (kindN === 4) g = CIR(0, 0, 7 * sz, 'none', 3, { stroke: col });
    else if (kindN === 5) g = CIR(0, 0, 4 * sz, col, 0);
    else g = P('M-12 4L-6 -4L0 4L6 -4L12 4', 'none', 3, { stroke: col }); // squiggle
    const tw = live ? `<animate attributeName="opacity" values="1;.35;1" dur="${f(1.6 + rng() * 2)}s" begin="${f(rng() * 2)}s" repeatCount="indefinite"/>` : '';
    s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})">${tw}${g}</g>`;
  }
  return s;
}

// head geometry: returns outline path + where the face and topper sit
function headGeo(shape, rng) {
  const cx = 240;
  switch (shape) {
    case 'box': return { d: wobRect(rng, 172, 118, 136, 112, 12), top: 118, fy: 174, w: 136 };
    case 'tall_box': return { d: wobRect(rng, 186, 96, 108, 136, 12), top: 96, fy: 168, w: 108 };
    case 'capsule': return { d: wobRect(rng, 180, 110, 120, 122, 50), top: 110, fy: 172, w: 120 };
    case 'bucket': return { d: `M174 116 L306 116 L290 230 L190 230 Z`, top: 116, fy: 170, w: 118, rim: true };
    case 'mask': return { d: `M${cx} 104 C306 104 312 160 300 196 C290 226 268 236 ${cx} 236 C212 236 190 226 180 196 C168 160 174 104 ${cx} 104Z`, top: 104, fy: 170, w: 120 };
    case 'tv': return { d: wobRect(rng, 164, 122, 152, 108, 14), top: 122, fy: 176, w: 152, screen: true };
    case 'lightbulb': return { d: `M${cx} 96 C292 96 306 140 292 172 C284 190 276 200 274 214 L206 214 C204 200 196 190 188 172 C174 140 188 96 ${cx} 96Z`, top: 96, fy: 158, w: 110, bulb: true };
  }
}

function drawHead(geo, color, rng, live) {
  let s = '';
  if (geo.bulb) {
    s += P(geo.d, '#fff3b0', 4, { 'fill-opacity': '.9' });
    s += `<path d="M210 120 Q222 104 238 104" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>`;
    s += P(wobRect(rng, 202, 212, 76, 28, 6), color.hex) + P('M204 222H276M206 231H274', 'none', 3);
    if (live) s += `<ellipse cx="240" cy="160" rx="70" ry="66" fill="#fff6a0" opacity=".25"><animate attributeName="opacity" values=".1;.35;.1" dur="2.2s" repeatCount="indefinite"/></ellipse>`;
    return s;
  }
  s += P(geo.d, color.id === 'rainbow' ? `url(#rb${HID})` : color.hex);
  // simple highlight + shading so the flat colour has a hand-coloured feel
  s += `<path d="${geo.d}" fill="${shadeColor(color.hex, -18)}" opacity=".18" transform="translate(6 6)" clip-path="url(#hc${HID})"/>`;
  if (geo.rim) s += P(wobRect(rng, 166, 108, 148, 16, 6), shadeColor(color.hex, -12));
  if (geo.screen) s += P(wobRect(rng, 180, 134, 120, 84, 10), '#2f3b37', 3) + `<path d="M188 142 L208 142" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/>`;
  // bolts on the sides
  if (!geo.rim && !geo.bulb) { const y = geo.fy - 4, hw = geo.w / 2; s += CIR(240 - hw - 6, y, 8, shadeColor(color.hex, -10), 3) + CIR(240 + hw + 6, y, 8, shadeColor(color.hex, -10), 3); }
  if (color.id === 'chrome') s += `<path d="M196 128 Q210 120 226 122" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".9"/>`;
  return s;
}

function drawEyes(kind, geo, rng, live, screen) {
  const y = geo.fy - 10, dx = Math.min(32, geo.w * 0.26), L = 240 - dx, R = 240 + dx;
  const lookX = (rng() - 0.5) * 8, lookY = (rng() - 0.5) * 6;
  const wig = live ? `<animateTransform attributeName="transform" type="translate" values="0 0;3 -2;-3 1;0 0" dur="${f(1.8 + rng())}s" repeatCount="indefinite"/>` : '';
  const white = screen ? '#bff3d0' : '#fff';
  const pupil = (x, yy, r) => `<g>${wig}${CIR(x + lookX, yy + lookY, r, INK, 0)}${CIR(x + lookX - r * 0.3, yy + lookY - r * 0.35, r * 0.3, '#fff', 0)}</g>`;
  switch (kind) {
    case 'googly': return CIR(L, y, 21, white) + CIR(R, y, 21, white) + pupil(L, y, 8) + pupil(R, y, 8);
    case 'mismatched': return CIR(L - 2, y - 2, 25, white) + CIR(R + 2, y + 2, 14, white) + pupil(L, y - 2, 8) + pupil(R, y + 2, 5);
    case 'cyclops': return CIR(240, y, 26, white) + pupil(240, y, 11);
    case 'goggles': return CIR(L, y, 20, '#9aa7ad') + CIR(R, y, 20, '#9aa7ad') + CIR(L, y, 12, '#fffbe8', 3) + CIR(R, y, 12, '#fffbe8', 3) + pupil(L, y, 5) + pupil(R, y, 5) + P(`M${L + 20} ${y}H${R - 20}`, 'none', 4);
    case 'sleepy': return CIR(L, y, 16, white) + CIR(R, y, 16, white) + pupil(L, y + 6, 6) + pupil(R, y + 6, 6) + P(`M${L - 16} ${y} A16 16 0 0 1 ${L + 16} ${y}Z`, shadeColor('#a0a0a0', 10)) + P(`M${R - 16} ${y} A16 16 0 0 1 ${R + 16} ${y}Z`, shadeColor('#a0a0a0', 10));
    case 'spiral': {
      const sp = (x) => { let d = ''; for (let i = 0; i < 26; i++) { const a = i * 0.62, r = 1 + i * 0.55; d += (i ? 'L' : 'M') + f(x + Math.cos(a) * r) + ' ' + f(y + Math.sin(a) * r); } return d; };
      const spin = (x) => (live ? `<animateTransform attributeName="transform" type="rotate" values="0 ${x} ${y};360 ${x} ${y}" dur="3s" repeatCount="indefinite"/>` : '');
      return CIR(L, y, 17, white) + CIR(R, y, 17, white) + `<g>${spin(L)}${P(sp(L), 'none', 3)}</g><g>${spin(R)}${P(sp(R), 'none', 3)}</g>`;
    }
    case 'hearts': return P(heart(L, y, 14), '#ef3b5d', 3) + P(heart(R, y, 14), '#ef3b5d', 3);
    case 'stars': {
      const glow = live ? `<animate attributeName="opacity" values=".4;.9;.4" dur="1.4s" repeatCount="indefinite"/>` : '';
      return `<g>${glow}${CIR(L, y, 20, '#fff3a0', 0)}${CIR(R, y, 20, '#fff3a0', 0)}</g>` + P(star(L, y, 15), '#f6c234', 3) + P(star(R, y, 15), '#f6c234', 3);
    }
  }
  return '';
}

function drawMouth(kind, geo, rng) {
  const y = geo.fy + 32, w = Math.min(64, geo.w * 0.5);
  switch (kind) {
    case 'toothy_grin': {
      let s = P(wobRect(rng, 240 - w / 2, y - 10, w, 22, 6), '#fff');
      for (let i = 1; i < 6; i++) s += P(`M${f(240 - w / 2 + (w / 6) * i)} ${y - 10}V${y + 12}`, 'none', 3);
      return s + P(`M${240 - w / 2} ${y + 1}H${240 + w / 2}`, 'none', 2.5);
    }
    case 'big_grin': {
      let s = P(`M${240 - w / 2 - 4} ${y - 10} Q240 ${y + 30} ${240 + w / 2 + 4} ${y - 10} Z`, '#fff');
      for (let i = 1; i < 5; i++) { const x = 240 - w / 2 + (w / 5) * i; s += P(`M${f(x)} ${y - 10}V${f(y + 4)}`, 'none', 2.5); }
      return s;
    }
    case 'zigzag': { let d = `M${240 - w / 2} ${y}`; for (let i = 1; i <= 6; i++) d += `L${f(240 - w / 2 + (w / 6) * i)} ${i % 2 ? y - 8 : y + 6}`; return P(d, 'none', 5); }
    case 'grille': { let s = P(wobRect(rng, 240 - w / 2, y - 12, w, 26, 4), '#5a6166'); for (let k = -6; k <= 6; k += 6) s += P(`M${240 - w / 2 + 6} ${y + k}H${240 + w / 2 - 6}`, 'none', 2.5, { stroke: '#cfd6da' }); return s; }
    case 'ooh': return ELL(240, y, 11, 14, '#5b2a2a');
    case 'smirk': return P(`M${240 - w / 2} ${y} Q${240} ${y + 12} ${240 + w / 2} ${y - 8}`, 'none', 5);
    case 'fangs': return P(`M${240 - w / 2} ${y - 4} Q240 ${y + 8} ${240 + w / 2} ${y - 4}`, 'none', 5) + P(`M${240 - 14} ${y}L${240 - 9} ${y + 12}L${240 - 4} ${y + 2}Z`, '#fff', 2.5) + P(`M${240 + 4} ${y + 2}L${240 + 9} ${y + 12}L${240 + 14} ${y}Z`, '#fff', 2.5);
    case 'tongue': return P(`M${240 - w / 2} ${y - 6} Q240 ${y + 18} ${240 + w / 2} ${y - 6} Z`, '#5b2a2a') + P(`M${240 - 2} ${y + 2} Q${240 + 10} ${y + 26} ${240 + 18} ${y + 4}`, '#ef6f9a', 3);
  }
  return '';
}

function drawTopper(kind, geo, rng, live) {
  const t = geo.top, col = DOODLE_COLORS[Math.floor(rng() * 6)];
  switch (kind) {
    case 'antenna': return P(`M240 ${t}L${240 + (rng() - 0.5) * 16} ${t - 36}`, 'none', 4) + CIR(240, t - 40, 9, col) + anim(live, `<circle cx="240" cy="${t - 40}" r="14" fill="${col}" opacity=".3"><animate attributeName="r" values="9;17;9" dur="1.6s" repeatCount="indefinite"/></circle>`);
    case 'twin_antennae': return P(`M226 ${t}L206 ${t - 40}M254 ${t}L274 ${t - 40}`, 'none', 4) + CIR(204, t - 44, 8, col) + CIR(276, t - 44, 8, DOODLE_COLORS[(DOODLE_COLORS.indexOf(col) + 2) % 6]);
    case 'propeller': {
      const spin = live ? `<animateTransform attributeName="transform" type="scale" values="1 1;0.15 1;1 1" dur=".5s" repeatCount="indefinite" additive="sum"/>` : '';
      return P(`M240 ${t}V${t - 28}`, 'none', 4) + `<g transform="translate(240 ${t - 30})"><g>${spin}${ELL(-24, 0, 24, 7, col, 3)}${ELL(24, 0, 24, 7, shadeColor(col, -15), 3)}</g></g>` + CIR(240, t - 30, 5, INK, 0);
    }
    case 'spring': { let d = `M240 ${t}`; for (let i = 1; i <= 7; i++) d += `L${i % 2 ? 228 : 252} ${t - i * 6}`; return `<g>${anim(live, `<animateTransform attributeName="transform" type="translate" values="0 0;0 -6;0 0" dur=".7s" repeatCount="indefinite"/>`)}${P(d + `L240 ${t - 48}`, 'none', 3.5)}${CIR(240, t - 54, 10, col)}</g>`; }
    case 'bulb': return P(wobRect(rng, 230, t - 14, 20, 14, 3), '#9aa7ad', 3) + CIR(240, t - 28, 15, '#fff3a0', 3) + anim(live, `<circle cx="240" cy="${t - 28}" r="22" fill="#fff3a0" opacity=".35"><animate attributeName="opacity" values=".1;.5;.1" dur="1.3s" repeatCount="indefinite"/></circle>`);
    case 'halo': return `<g>${anim(live, `<animateTransform attributeName="transform" type="translate" values="0 0;0 -5;0 0" dur="2s" repeatCount="indefinite"/>`)}${ELL(240, t - 24, 38, 9, 'none', 9, { stroke: INK })}${ELL(240, t - 24, 38, 9, 'none', 5, { stroke: '#f6c234' })}</g>`;
    case 'satellite': return P(`M240 ${t}V${t - 20}`, 'none', 4) + P(`M214 ${t - 22} Q240 ${t - 64} 266 ${t - 22} Z`, '#d9dee1') + P(`M240 ${t - 30}L252 ${t - 44}`, 'none', 3) + CIR(254, t - 46, 4, col, 2.5);
    case 'crown': return P(`M206 ${t + 2} L210 ${t - 30} L226 ${t - 14} L240 ${t - 36} L254 ${t - 14} L270 ${t - 30} L274 ${t + 2} Z`, '#f6c234') + CIR(240, t - 12, 4, '#ef3b5d', 2);
  }
  return '';
}

function drawChest(kind, cx, cy, rng, live) {
  switch (kind) {
    case 'dial': return CIR(cx, cy, 15, '#fffbe8', 3) + `<g>${live ? `<animateTransform attributeName="transform" type="rotate" values="-40 ${cx} ${cy};40 ${cx} ${cy};-40 ${cx} ${cy}" dur="2.4s" repeatCount="indefinite"/>` : ''}${P(`M${cx} ${cy}L${cx + 8} ${cy - 9}`, 'none', 3)}</g>`;
    case 'buttons': return CIR(cx - 14, cy, 6, '#ef6f9a', 3) + CIR(cx, cy, 6, '#f6c234', 3) + CIR(cx + 14, cy, 6, '#4fa7a3', 3);
    case 'shapes': return P(`M${cx - 20} ${cy + 7}L${cx - 12} ${cy - 7}L${cx - 4} ${cy + 7}Z`, '#f6c234', 2.5) + CIR(cx + 6, cy, 6, '#ef6f9a', 2.5) + P(`M${cx + 14} ${cy - 6}h11v12h-11z`, '#6fb2e0', 2.5);
    case 'star': return P(star(cx, cy, 15), '#f6c234', 3);
    case 'screen': return P(wobRect(rng, cx - 20, cy - 12, 40, 24, 4), '#2f3b37', 3) + P(`M${cx - 14} ${cy}L${cx - 6} ${cy}L${cx - 2} ${cy - 7}L${cx + 4} ${cy + 6}L${cx + 8} ${cy}L${cx + 14} ${cy}`, 'none', 2, { stroke: '#7dffa8' });
    case 'clock': return CIR(cx, cy, 14, '#fffbe8', 3) + P(`M${cx} ${cy}V${cy - 9}M${cx} ${cy}H${cx + 7}`, 'none', 2.5);
    case 'heart': return `<g>${live ? `<animate attributeName="opacity" values="1;.6;1" dur=".9s" repeatCount="indefinite"/>` : ''}${P(heart(cx, cy, 12), '#ef3b5d', 3)}</g>`;
  }
  return '';
}

function bodyGeo(shape, rng) {
  switch (shape) {
    case 'box': return { d: wobRect(rng, 192, 252, 96, 96, 10), top: 252, bot: 348, hw: 48 };
    case 'barrel': return { d: 'M196 256 Q184 300 196 344 L284 344 Q296 300 284 256 Z', top: 256, bot: 344, hw: 50 };
    case 'tall': return { d: wobRect(rng, 204, 248, 72, 108, 10), top: 248, bot: 356, hw: 36 };
    case 'round': return { d: 'M240 252 C292 252 298 300 290 324 C282 346 262 352 240 352 C218 352 198 346 190 324 C182 300 188 252 240 252Z', top: 252, bot: 352, hw: 50 };
    case 'bell': return { d: 'M214 252 L266 252 Q274 300 298 346 L182 346 Q206 300 214 252 Z', top: 252, bot: 346, hw: 56 };
  }
}

// a limb: thick ink stroke under a coloured stroke = outlined tube
const limb = (d, col) => P(d, 'none', 14) + P(d, 'none', 7, { stroke: col });

function renderFromTraits(picks, index, seed, opts) {
  const o = opts || {}, live = !!o.animate;
  const rng = mulberry32(((seed ?? 0) * 31337 + index * 7919) >>> 0);
  HID = index + '_' + ((seed ?? 0) >>> 0) + (live ? 'a' : '');
  const { background, paper, headShape, headColor, bodyColor, bodyShape, eyes, mouth, topper, chest, limbColor, pose, shadow, confetti } = picks;
  const geo = headGeo(headShape.id, rng), body = bodyGeo(bodyShape.id, rng);
  const jump = pose.id === 'jumping' ? -22 : 0, lc = limbColor.hex;
  let s = '';
  s += drawPaper(background, paper, rng);
  s += drawConfetti(confetti, rng, live && !o.lite);
  s += ELL(240, 456, jump ? 78 : 104, jump ? 11 : 17, shadow.hex, 0, { opacity: '.8' });
  // robot (bobs gently when animated)
  let r = '';
  const sh = body.top + 14, hipY = body.bot - 4;
  // legs + boots
  if (pose.id === 'jumping') r += limb(`M222 ${hipY} Q206 ${hipY + 30} 212 ${hipY + 52}`, lc) + limb(`M258 ${hipY} Q274 ${hipY + 30} 268 ${hipY + 52}`, lc);
  else r += limb(`M222 ${hipY}V430`, lc) + limb(`M258 ${hipY}V430`, lc);
  const fy = pose.id === 'jumping' ? hipY + 58 : 434;
  const boot = (x, dir) => P(`M${x - 16 * (dir < 0 ? 1.2 : 0.8)} ${fy + 4} Q${x - 16 * (dir < 0 ? 1.2 : 0.8)} ${fy - 12} ${x} ${fy - 12} Q${x + 16 * (dir > 0 ? 1.2 : 0.8)} ${fy - 12} ${x + 16 * (dir > 0 ? 1.2 : 0.8)} ${fy + 4} Z`, shadeColor(bodyColor.hex, -25));
  r += boot(pose.id === 'jumping' ? 212 : 222, -1) + boot(pose.id === 'jumping' ? 268 : 258, 1);
  // arms
  const lx = 240 - body.hw + 4, rx = 240 + body.hw - 4;
  const arms = {
    standing: [`M${lx} ${sh} Q${lx - 30} ${sh + 30} ${lx - 26} ${sh + 70}`, `M${rx} ${sh} Q${rx + 30} ${sh + 30} ${rx + 26} ${sh + 70}`],
    waving: [`M${lx} ${sh} Q${lx - 30} ${sh + 30} ${lx - 26} ${sh + 70}`, `M${rx} ${sh} Q${rx + 40} ${sh - 4} ${rx + 40} ${sh - 52}`],
    cheering: [`M${lx} ${sh} Q${lx - 40} ${sh - 4} ${lx - 40} ${sh - 52}`, `M${rx} ${sh} Q${rx + 40} ${sh - 4} ${rx + 40} ${sh - 52}`],
    arms_out: [`M${lx} ${sh} Q${lx - 30} ${sh - 6} ${lx - 62} ${sh + 6}`, `M${rx} ${sh} Q${rx + 30} ${sh - 6} ${rx + 62} ${sh + 6}`],
    jumping: [`M${lx} ${sh} Q${lx - 40} ${sh - 4} ${lx - 44} ${sh - 44}`, `M${rx} ${sh} Q${rx + 40} ${sh + 10} ${rx + 52} ${sh + 30}`]
  }[pose.id];
  const end = (d) => d.trim().split(/\s+/).slice(-2).map(Number);
  const wave = live && pose.id === 'waving' ? `<animateTransform attributeName="transform" type="rotate" values="0 ${rx} ${sh};-14 ${rx} ${sh};0 ${rx} ${sh}" dur=".8s" repeatCount="indefinite"/>` : '';
  const [a1, a2] = arms, e1 = end(a1), e2 = end(a2);
  r += limb(a1, lc) + CIR(e1[0], e1[1], 11, lc);
  r += `<g>${wave}${limb(a2, lc)}${CIR(e2[0], e2[1], 11, lc)}</g>`;
  // body + chest
  r += P(body.d, bodyColor.hex) + `<path d="${body.d}" fill="${shadeColor(bodyColor.hex, -20)}" opacity=".2" transform="translate(5 5)"/>`;
  r += drawChest(chest.id, 240, (body.top + body.bot) / 2, rng, live);
  // neck
  r += P(wobRect(rng, 226, geo.bulb ? 238 : 228, 28, body.top - (geo.bulb ? 236 : 226), 4), shadeColor(lc, -10), 3);
  // head, face, topper
  r = `<defs><clipPath id="hc${HID}"><path d="${geo.d}"/></clipPath><linearGradient id="rb${HID}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ef6f9a"/><stop offset=".35" stop-color="#f6c234"/><stop offset=".65" stop-color="#4fa7a3"/><stop offset="1" stop-color="#8c6bc8"/></linearGradient></defs>` + r;
  r += drawTopper(topper.id, geo, rng, live);
  r += drawHead(geo, headColor, rng, live);
  r += drawEyes(eyes.id, geo, rng, live, !!geo.screen);
  r += drawMouth(mouth.id, geo, rng);
  const bob = live ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 -6;0 0" dur="2.4s" repeatCount="indefinite"/>` : '';
  s += `<g transform="translate(240 270) scale(1.14) translate(-240 -270) translate(0 ${jump})"><g>${bob}${r}</g></g>`;
  return `<svg width="480" height="480" viewBox="0 0 480 480" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
}

function pickTraits(rng, tier, isOneOfOne) {
  const picks = {};
  for (const k of ORDER) picks[k] = (isOneOfOne && ONE_OF_ONE[k] && rng() < 0.7) ? ONE_OF_ONE[k](rng) : pickByRarity(rng, TRAITS[k], tier);
  return picks;
}
function generatePiece(index, seed, tier, opts) {
  const rng = mulberry32((seed ?? 0) * 100003 + index);
  const t = tier || 'any', isOneOfOne = !!(opts && opts.isOneOfOne);
  const picks = pickTraits(rng, t, isOneOfOne);
  const svg = renderFromTraits(picks, index, seed, { animate: !!(opts && opts.animate), isOneOfOne });
  const traits = {}, rarity = {};
  for (const k of ORDER) { traits[k] = picks[k].id; rarity[k] = picks[k].rarity; }
  return { index, svg, tier: t, picks, traits, rarity, isOneOfOne };
}
function generateBatch(count, seed, tier, opts) { const out = []; for (let i = 1; i <= count; i++) out.push(generatePiece(i, seed, tier, opts)); return out; }

const NAME_PARTS = {
  first: ['Bolt', 'Sprocket', 'Widget', 'Gizmo', 'Doodle', 'Rivet', 'Fizz', 'Noodle', 'Pip', 'Wobble', 'Clank', 'Zippy', 'Bloop', 'Twitch', 'Spork', 'Gadget'],
  last: ['McBeep', 'Tinkerton', 'Von Whirr', 'Bucketface', 'O\'Clank', 'Zapsworth', 'Gearly', 'Bumblebolt', 'Fuzzbutton', 'Wirewhistle', 'Sputterly', 'Knobbins', 'Rustbottom', 'Pingsley']
};
function characterName(index, seed) {
  const F = NAME_PARTS.first, L = NAME_PARTS.last, N = F.length * L.length;
  const i0 = Math.max(0, (index | 0) - 1), k = i0 % N, cycle = Math.floor(i0 / N);
  const h = (((seed >>> 0) ^ 0x9e3779b9) >>> 0) % N;
  let a = 7; const gcd = (x, y) => (y ? gcd(y, x % y) : x); while (gcd(a, N) !== 1) a++;
  const m = (a * k + h) % N;
  const roman = (n) => { let r = '', v = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; for (const [x, s] of v) while (n >= x) { r += s; n -= x; } return r; };
  const fi = m % F.length, li = (Math.floor(m / F.length) + fi * 3) % L.length;
  return F[fi] + ' ' + L[li] + (cycle ? ' ' + roman(cycle + 1) : '');
}

const api = {
  characterName, generatePiece, generateBatch, renderFromTraits, pickTraits,
  TRAITS, TIER_FALLBACK, CATEGORY_META, ORDER, MAJOR, ONE_OF_ONE,
  mulberry32, weightedPick, pickByRarity, shadeColor, CHAIN_THEMES
};
const hasRealDOM = typeof document !== 'undefined' && typeof document.createElement === 'function';
if (hasRealDOM && typeof window !== 'undefined') window.MisfitGen = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
