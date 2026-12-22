// ============================================================
// generator.js  —  Generator 7: MYSFITS
// Hand-drawn cartoon robots assembled from odd parts: balls on rods, coils,
// propellers, cranks, wheels and gadgets built into each figure, doodles hugging it.
//   Node: module.exports        Browser: inlined into index.html by build.js -> window.MysfitGen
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
const CHAIN_THEMES = { bitcoin: '#fe8b00', ethereum: '#3860fd', robinhood: '#00ba05' };

// ---------- traits ----------
// Every Mysfit is assembled: the odd parts (rods with balls, coils, propellers, cranks, wheels, held
// gadgets) are built into the figure, and the doodles hug the figure instead of filling empty corners.
const C = (id, hex, weight, rarity) => ({ id, hex, weight, rarity });
const PAL = (id, cols, weight, rarity) => ({ id, cols, hex: cols[0], weight, rarity });
const T = (id, weight, rarity) => ({ id, weight, rarity });
const TRAITS = {
  background: [
    C('cream', '#f7ead3', 34, 'common'), C('paper', '#f1e6d0', 22, 'common'), C('peach', '#f9dcc8', 12, 'uncommon'),
    C('mint', '#dcefe2', 10, 'uncommon'), C('sky', '#dbe8f4', 10, 'uncommon'), C('butter', '#f8eeb8', 7, 'rare'), C('lilac', '#e6ddf3', 5, 'rare'),
    C('white', '#ffffff', 26, 'common'), C('black', '#141414', 16, 'uncommon'),
    C('bubblegum', '#ff9fd0', 9, 'uncommon'), C('blueprint', '#24508f', 8, 'uncommon'), C('gold_leaf', '#e9c46a', 7, 'rare'), C('midnight', '#1d2338', 6, 'rare')
  ],
  paper: [T('plain', 74, 'common'), T('speckled', 14, 'uncommon'), T('grid', 5, 'rare'), T('dots', 5, 'rare'), T('stripes', 2, 'rare')],
  headShape: [
    T('block', 20, 'common'), T('mask', 16, 'common'), T('pot', 14, 'common'), T('tin', 12, 'uncommon'),
    T('egg', 10, 'uncommon'), T('cube', 18, 'common'), T('tall', 9, 'uncommon'), T('dome', 7, 'rare')
  ],
  // one harmonious palette per piece: [head, body, trim, accent]; head and body may swap
  palette: [
    PAL('sunset', ['#ff7a2f', '#ff3f7f', '#ffd23f', '#7b4fd6'], 12, 'common'), PAL('candy', ['#ff4f9a', '#4fb0ff', '#ffd23f', '#ff8a2a'], 12, 'common'),
    PAL('lagoon', ['#22b3ae', '#ff7b54', '#ffd166', '#2f6fd6'], 11, 'common'), PAL('citrus', ['#ffb000', '#33b36b', '#ff5a36', '#2a9df4'], 10, 'common'),
    PAL('ocean', ['#2f7de1', '#2fc9bf', '#ffd23f', '#ff6b6b'], 10, 'common'), PAL('berry', ['#b04fd6', '#ff5c8a', '#ffcf3f', '#2fb5c9'], 9, 'uncommon'),
    PAL('tomato', ['#e8402a', '#f2b632', '#2e8b8b', '#f28fb0'], 9, 'uncommon'), PAL('bubblegum', ['#ff6fb0', '#9a7dff', '#5fd8ff', '#ffe066'], 8, 'uncommon'),
    PAL('mint_choc', ['#36c79a', '#8c5a3c', '#ffcf8a', '#ff6f61'], 7, 'uncommon'), PAL('forest', ['#5fa84a', '#e0a03a', '#c4442b', '#3a7ca5'], 6, 'rare'),
    PAL('lavender', ['#9a6fd0', '#ffcf3f', '#ff7aa8', '#3fc3a1'], 6, 'rare')
  ],
  bodyShape: [
    T('panel_box', 20, 'common'), T('trapezoid', 18, 'common'), T('barrel', 15, 'common'), T('bellows', 12, 'uncommon'),
    T('round', 10, 'uncommon'), T('pot', 10, 'uncommon'), T('tiny', 12, 'uncommon'), T('head_only', 12, 'uncommon')
  ],
  limbColor: [C('silver', '#c4ccd2', 40, 'common'), C('graphite', '#4a4f5c', 24, 'common'), C('navy', '#33508a', 20, 'uncommon'), C('bone', '#ece6da', 16, 'uncommon')],
  eyes: [
    T('big_yellow', 32, 'common'), T('ringed', 16, 'common'), T('googly', 14, 'common'), T('mismatched', 10, 'uncommon'),
    T('beady', 8, 'uncommon'), T('sleepy', 5, 'uncommon'), T('cyclops', 5, 'rare'), T('spiral', 4, 'rare'),
    T('hearts', 2, 'rare'), T('stars', 2, 'rare')
  ],
  brows: [T('none', 30, 'common'), T('raised', 18, 'common'), T('angry', 14, 'uncommon'), T('worried', 14, 'uncommon'), T('quirked', 14, 'uncommon'), T('unibrow', 10, 'rare')],
  cheeks: [T('none', 46, 'common'), T('blush', 30, 'common'), T('freckles', 14, 'uncommon'), T('bandage', 10, 'rare')],
  nose: [T('none', 30, 'common'), T('triangle', 26, 'common'), T('button', 18, 'common'), T('bolt', 14, 'uncommon'), T('long', 8, 'rare'), T('bulb', 4, 'rare')],
  mouth: [
    T('wide_grin', 26, 'common'), T('toothy_box', 16, 'common'), T('smile', 14, 'common'), T('gap_tooth', 10, 'uncommon'),
    T('zigzag', 10, 'uncommon'), T('ooh', 9, 'uncommon'), T('grille', 8, 'uncommon'), T('fangs', 7, 'rare'), T('tongue', 9, 'uncommon'), T('wonky', 9, 'uncommon')
  ],
  topper: [
    T('ball_antenna', 18, 'common'), T('twin_bobbles', 14, 'common'), T('propeller', 12, 'uncommon'), T('coil', 11, 'uncommon'),
    T('spark', 10, 'uncommon'), T('halo', 8, 'uncommon'), T('egg_stick', 7, 'rare'), T('windup_key', 7, 'rare'),
    T('flower_pot', 5, 'rare'), T('none', 8, 'common')
  ],
  ears: [
    T('ball_rods', 22, 'common'), T('none', 18, 'common'), T('discs', 14, 'common'), T('bolts', 14, 'uncommon'),
    T('dish', 10, 'uncommon'), T('lollipop', 9, 'uncommon'), T('crank', 7, 'rare'), T('pipes', 6, 'rare')
  ],
  chest: [
    T('dial', 16, 'common'), T('buttons', 16, 'common'), T('shapes', 16, 'common'), T('clock', 10, 'uncommon'),
    T('star', 10, 'uncommon'), T('screen', 9, 'uncommon'), T('heart', 6, 'rare'), T('none', 8, 'common')
  ],
  arms: [T('thin', 32, 'common'), T('ball_hands', 26, 'common'), T('jointed', 20, 'uncommon'), T('stubby', 10, 'uncommon')],
  legs: [T('thin', 30, 'common'), T('jointed', 22, 'common'), T('wheels', 14, 'uncommon'), T('pegs', 12, 'uncommon'), T('spring', 8, 'rare'), T('hover', 6, 'rare')],
  pose: [T('standing', 34, 'common'), T('bowlegged', 24, 'common'), T('relaxed', 18, 'uncommon'), T('lopsided', 14, 'uncommon'), T('jumping', 10, 'rare')],
  shadow: [C('blue', '#7ab7ed', 24, 'common'), C('pink', '#fc81af', 22, 'common'), C('yellow', '#ffcf47', 18, 'common'), C('lilac', '#b091e9', 12, 'uncommon'), C('mint', '#89deb8', 10, 'uncommon')],
  confetti: [T('busy', 34, 'common'), T('some', 26, 'common'), T('lots', 18, 'uncommon'), T('stars_only', 8, 'uncommon'), T('none', 4, 'rare')]
};

// 1/1-only values: the engine swaps these in for one-of-ones (unless the trait is locked)
const OO_BG = [C('midnight', '#1d2338', 3, 'oneOfOne'), C('blueprint', '#24508f', 3, 'oneOfOne'), C('gold_leaf', '#e9c46a', 2, 'oneOfOne'), C('bubblegum', '#ff9fd0', 2, 'oneOfOne')];
const OO_PAL = [ // 1/1-only palettes: always used for one-of-ones
  PAL('chrome', ['#dfe5e9', '#a9b4bb', '#ffffff', '#5d6a73'], 3, 'oneOfOne'), PAL('gold', ['#f5c518', '#e0a106', '#fff3b0', '#b07a00'], 3, 'oneOfOne'),
  PAL('neon', ['#2bff88', '#ff2bd6', '#22e5ff', '#fff200'], 2, 'oneOfOne'), PAL('prism', ['#ff4784', '#3ea7a2', '#ffc116', '#8c6bc8'], 2, 'oneOfOne')
];
const ONE_OF_ONE = {
  palette: (rng) => weightedPick(rng, OO_PAL),
  background: (rng) => weightedPick(rng, OO_BG)
};

const CATEGORY_META = [
  { key: 'headShape', label: 'Head' }, { key: 'palette', label: 'Palette', swatch: 'hex' },
  { key: 'eyes', label: 'Eyes' }, { key: 'brows', label: 'Brows' }, { key: 'nose', label: 'Nose' }, { key: 'mouth', label: 'Mouth' }, { key: 'cheeks', label: 'Cheeks' },
  { key: 'topper', label: 'Topper' }, { key: 'ears', label: 'Side parts' },
  { key: 'bodyShape', label: 'Body' }, { key: 'chest', label: 'Chest' },
  { key: 'arms', label: 'Arms' }, { key: 'legs', label: 'Legs' }, { key: 'limbColor', label: 'Limb color', swatch: 'hex' },
  { key: 'pose', label: 'Pose' },
  { key: 'confetti', label: 'Doodles' }, { key: 'shadow', label: 'Floor glow', swatch: 'hex' },
  { key: 'paper', label: 'Paper' }, { key: 'background', label: 'Background', swatch: 'hex' }
];
const MAJOR = ['headShape', 'eyes', 'topper', 'ears', 'bodyShape', 'legs'];
const ORDER = ['background', 'paper', 'headShape', 'palette', 'bodyShape', 'limbColor', 'eyes', 'brows', 'nose', 'mouth', 'cheeks',
  'topper', 'ears', 'chest', 'arms', 'legs', 'pose', 'shadow', 'confetti'];

// ---------- drawing helpers ----------
const INK = '#1c1512';
const DARK_BG = ['midnight', 'blueprint', 'black'];
const RAINBOW = ['#ff901c', '#ff3589', '#2ca8b2', '#ffc318', '#31a2f9', '#96e127', '#8c4fda', '#ff2b12'];
let BRIGHT = ['#ff901c', '#ff3589', '#2ca8b2', '#ffc318', '#31a2f9', '#96e127', '#8c4fda', '#ff2b12'];
let HID = 0, AR = Math.random; // AR: motion-only random stream, reseeded per render // per-render id suffix so clip paths / gradients never collide when many SVGs share a page
const f = (n) => Math.round(n * 10) / 10;
function att(o) { let s = ''; for (const k in o) if (o[k] !== undefined && o[k] !== null) s += ` ${k}="${o[k]}"`; return s; }
const P = (d, fill, sw, extra) => `<path${att(Object.assign({ d, fill: fill || 'none', stroke: INK, 'stroke-width': sw == null ? 5 : sw, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, extra || {}))}/>`;
const CIR = (cx, cy, r, fill, sw, extra) => `<circle${att(Object.assign({ cx: f(cx), cy: f(cy), r: f(r), fill, stroke: sw === 0 ? undefined : INK, 'stroke-width': sw == null ? 5 : sw }, extra || {}))}/>`;
const ELL = (cx, cy, rx, ry, fill, sw, extra) => `<ellipse${att(Object.assign({ cx: f(cx), cy: f(cy), rx: f(rx), ry: f(ry), fill, stroke: sw === 0 ? undefined : INK, 'stroke-width': sw == null ? 5 : sw }, extra || {}))}/>`;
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
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const rod = (x1, y1, x2, y2, sw) => P(`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`, 'none', sw || 4);
// shiny ball: the building block of the whole family (rod ends, knobs, joints)
const ball = (x, y, r, col) => CIR(x, y, r, col, 4.2) + `<path d="M${f(x - r * 0.55)} ${f(y - r * 0.05)} A${f(r * 0.55)} ${f(r * 0.55)} 0 0 1 ${f(x - r * 0.05)} ${f(y - r * 0.55)}" stroke="#fff" stroke-width="${f(Math.max(2, r * 0.25))}" fill="none" stroke-linecap="round" opacity=".85"/>`;
const halfBall = (x, y, r, c1, c2) => CIR(x, y, r, c1, 0) + `<path d="M${f(x - r)} ${f(y)} A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(y)}Z" fill="${c2}"/>` + CIR(x, y, r, 'none', 3.5);
// outlined tube: thick ink under a coloured stroke
const tube = (d, col, w, band) => P(d, 'none', (w || 8) + 8.5) + P(d, 'none', w || 8, { stroke: col }) + (band ? P(d, 'none', w || 8, { stroke: shadeColor(col, -32), 'stroke-dasharray': '6 5', 'stroke-linecap': 'butt' }) : '');
const sway = (on, cx, cy, deg, dur, ph) => (on ? `<animateTransform attributeName="transform" type="rotate" values="${-deg} ${f(cx)} ${f(cy)};${deg} ${f(cx)} ${f(cy)};${-deg} ${f(cx)} ${f(cy)}" dur="${dur}s" begin="-${ph || 0}s" repeatCount="indefinite"/>` : '');

// ---------- paper + doodles ----------
function drawPaper(bg, paper, rng) {
  let s = `<rect width="480" height="480" fill="${bg.hex}"/>`;
  if (bg.id === 'white' || bg.id === 'black') return s; // pure, no paper texture
  const dark = DARK_BG.includes(bg.id);
  const line = dark ? shadeColor(bg.hex, 18) : shadeColor(bg.hex, -14);
  if (paper.id === 'speckled') for (let i = 0; i < 90; i++) s += `<circle cx="${f(rng() * 480)}" cy="${f(rng() * 480)}" r="${f(0.6 + rng() * 1.3)}" fill="${line}" opacity=".55"/>`;
  if (paper.id === 'grid') { for (let k = 24; k < 480; k += 32) s += `<path d="M${k} 0V480M0 ${k}H480" stroke="${line}" stroke-width="1.2" opacity=".6"/>`; }
  if (paper.id === 'dots') for (let x = 20; x < 480; x += 30) for (let y = 20; y < 480; y += 30) s += `<circle cx="${x}" cy="${y}" r="2.2" fill="${line}" opacity=".6"/>`;
  if (paper.id === 'stripes') for (let k = -480; k < 480; k += 36) s += `<path d="M${k} 480L${k + 480} 0" stroke="${line}" stroke-width="10" opacity=".35"/>`;
  return s;
}

// doodles sit in a band hugging the figure (denser above the head), never off in the corners
function drawDoodles(kind, rng, live, inkCol) {
  if (kind.id === 'none') return [];
  const n = { busy: 13, some: 10, lots: 17, stars_only: 10 }[kind.id] || 12;
  const placed = [], items = [];
  for (let tries = 0; placed.length < n && tries < 900; tries++) {
    const a = Math.PI * (0.9 + rng() * 1.2), d = rng();
    const x = 240 + Math.cos(a) * (118 + d * 92), y = 176 + Math.sin(a) * (104 + d * 70);
    if (x < 26 || x > 454 || y < 22 || y > 300) continue;
    if (placed.some(([px, py]) => (px - x) ** 2 + (py - y) ** 2 < 50 * 50)) continue;
    placed.push([x, y]);
    const c1 = pick(rng, RAINBOW), c2 = pick(rng, RAINBOW);
    const k = kind.id === 'stars_only' ? (rng() < 0.55 ? 0 : 1) : Math.floor(rng() * 10);
    const rot = Math.floor(rng() * 360), sz = 0.8 + rng() * 0.45;
    let g = '';
    if (k === 0) g = P(star(0, 0, 10 * sz), c1, 2.5);
    else if (k === 1) g = P(sparkle(0, 0, 10 * sz), inkCol, 0);
    else if (k === 2) g = rod(0, 4, 0, 18, 3) + ball(0, 0, 7 * sz, c1);                              // ball on a stick
    else if (k === 3) g = `<g transform="scale(${f(sz)})">${P('M-11 -5 A5 5 0 0 0 -11 5 H0 V-5Z', c1, 2.5)}${P('M0 -5 H11 A5 5 0 0 1 11 5 H0Z', c2, 2.5)}</g>`; // pill
    else if (k === 4) g = `<g transform="scale(${f(sz)})">${P('M-4 -14 C-9 -6 -3 0 -5 8 Q0 14 5 8 C3 0 9 -6 4 -14 Q0 -17 -4 -14Z', c1, 2.5)}${P('M-5 -6H5', 'none', 2.5, { stroke: '#fff' })}</g>`; // juggling pin
    else if (k === 5) g = CIR(0, 0, 7 * sz, 'none', 3, { stroke: c1 }) + CIR(0, 0, 7 * sz + 3, 'none', 1.5);   // ring
    else if (k === 6) g = halfBall(0, 0, 7 * sz, c1, c2);
    else if (k === 7) g = rod(-9, 0, 9, 0, 3) + ball(-11, 0, 5, c1) + ball(11, 0, 5, c2);                   // dumbbell
    else if (k === 8) g = P('M-12 4L-6 -4L0 4L6 -4L12 4', 'none', 3, { stroke: c1 });
    else g = CIR(0, 0, 9 * sz, 'none', 4) + rod(6 * sz, 6 * sz, 16 * sz, 16 * sz, 5); // magnifier ring
    let fl = '', spin = '';
    if (live) { // each doodle loops on its own little circle, at its own speed and direction; some also spin
      const R = f(5 + AR() * 9), dir = AR() < 0.5 ? 0 : 1, dur = f(3 + AR() * 5);
      fl = `<animateMotion path="M${R} 0 A${R} ${R} 0 1 ${dir} ${-R} 0 A${R} ${R} 0 1 ${dir} ${R} 0" dur="${dur}s" begin="-${f(AR() * 6)}s" repeatCount="indefinite"/>`;
      if (AR() < 0.55) { const sd = AR() < 0.5 ? 360 : -360; spin = `<animateTransform attributeName="transform" type="rotate" values="0;${sd}" dur="${f(4 + AR() * 6)}s" additive="sum" repeatCount="indefinite"/>`; }
    }
    items.push({ x, y, svg: `<g>${fl}<g transform="rotate(${rot}) scale(1.75)">${spin}${g}</g></g>` });
  }
  return items;
}
// doodles never sit on the head, its toppers or its ears: any that would is moved to a free spot (own seeded stream,
// so nothing else on the piece changes), or left out when the page is full. busy: [x, y, radius] on the page
function layDoodles(items, busy, r) {
  const clear = (x, y) => busy.every(([bx, by, br]) => (bx - x) ** 2 + (by - y) ** 2 > (br + 30) ** 2), done = items.filter((d) => clear(d.x, d.y));
  for (const d of items) {
    if (done.includes(d)) continue;
    for (let k = 0; k < 500; k++) {
      const x = 34 + r() * 412, y = 34 + r() * 272, gap = k < 300 ? 50 : 44;
      if (!clear(x, y) || (y > 170 && Math.abs(x - 240) < 118) || done.some((q) => (q.x - x) ** 2 + (q.y - y) ** 2 < gap * gap)) continue;
      done.push({ x, y, svg: d.svg }); break;
    }
  }
  return done.map((d) => `<g transform="translate(${f(d.x)} ${f(d.y)})">${d.svg}</g>`).join('');
}
// what the head, topper and ears take up, in head units
function headSpace(g, topper, ears) {
  const x = g.cx, t = g.top, [lx, ly] = g.sL, [rx, ry] = g.sR, out = [];
  for (let a = -0.5; a <= 0.51; a += 0.25) for (let b = 0.1; b < 1; b += 0.2) out.push([x + a * (rx - lx), t + b * (g.hb - t), 10]);
  const T = { ball_antenna: [[x, t - 20, 6], [x - 15, t - 44, 10], [x, t - 44, 10], [x + 15, t - 44, 10]], twin_bobbles: [[x - 41, t - 45, 12], [x + 41, t - 45, 12], [x - 24, t - 18, 4], [x + 24, t - 18, 4]],
    propeller: [-44, -22, 0, 22, 44].map((k) => [x + k, t - 32, 8]), spark: [[x, t - 50, 24], [x, t - 16, 4]], halo: [-24, 0, 24].map((k) => [x + k, t - 30, 16]),
    egg_stick: [[x + 6, t - 52, 20], [x, t - 18, 4]], windup_key: [[x - 18, t - 36, 15], [x + 18, t - 36, 15]], flower_pot: [[x, t - 66, 16], [x, t - 38, 6], [x, t - 14, 16]] }[topper] || [];
  if (topper === 'coil') { T.push([x, t - 30, 26]); const H = (ly + ry) / 2 - t + 50; for (let i = 0; i <= 16; i++) { const u = i / 16, w = Math.sin(Math.PI * u); T.push([lx + 4 + (rx - lx - 8) * u + (u < 0.5 ? -1 : 1) * Math.pow(Math.abs(Math.cos(Math.PI * u)), 0.6) * w * 34, ly + (ry - ly) * u - w * H - 11, 12]); } }
  const E = { ball_rods: [[lx - 33, ly - 26, 13], [rx + 33, ry - 26, 13]], discs: [[lx - 3, ly, 16], [rx + 3, ry, 16]], bolts: [[lx - 18, ly, 12], [rx + 18, ry, 12]], dish: [[lx - 26, ly - 9, 17], [rx + 26, ry - 9, 17]],
    lollipop: [[rx + 44, ry - 48, 18], [rx + 20, ry - 22, 5]], crank: [[lx - 22, ly, 8], [lx - 22, ly + 26, 9]], pipes: [[lx - 18, ly - 50, 9], [rx + 18, ry - 50, 9], [lx - 18, ly - 18, 8], [rx + 18, ry - 18, 8]] }[ears] || [];
  return out.concat(T, E);
}

// ---------- head ----------
function drawHead(shape, fill, hex, trim, rng) {
  const g = drawHead0(shape, fill, hex, trim, rng);
  if (g.m) { // shadow side + highlight, clipped to the head's main shape
    const xs = g.m.match(/-?\d+(\.\d+)?/g).map(Number), xsX = xs.filter((_, i) => i % 2 === 0), ysY = xs.filter((_, i) => i % 2 === 1);
    const minX = Math.min(...xsX), maxX = Math.max(...xsX), minY = Math.min(...ysY), w = maxX - minX;
    g.svg += `<clipPath id="hs${HID}"><path d="${g.m}"/></clipPath><g clip-path="url(#hs${HID})"><rect x="${f(maxX - w * 0.26)}" y="${f(minY - 10)}" width="${f(w)}" height="200" fill="#1c1512" opacity=".17"/></g>`
      + `<path d="M${f(minX + w * 0.13)} ${f(minY + 34)} Q${f(minX + w * 0.14)} ${f(minY + 14)} ${f(minX + w * 0.34)} ${f(minY + 11)}" stroke="#fff" stroke-width="5.5" fill="none" stroke-linecap="round" opacity=".6"/>`;
  }
  return g;
}

function drawHead0(shape, fill, hex, trim, rng) {
  const dk = shadeColor(hex, -20), lt = shadeColor(hex, 25);
  const hi = (d) => `<path d="${d}" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".55"/>`;
  switch (shape) {
    case 'block': { const m = wobRect(rng, 176, 108, 128, 116, 10); return { m, cx: 240, top: 108, hb: 224, w: 128, eyeY: 158, noseY: 180, mouthY: 200, sL: [176, 160], sR: [304, 160],
      svg: P(m, fill) + P('M292 120V212', 'none', 6, { stroke: dk, opacity: '.45' }) + [[186, 118], [294, 118], [186, 214], [294, 214]].map(([x, y]) => CIR(x, y, 2.6, INK, 0)).join('') }; }
    case 'cube': { const m = wobRect(rng, 180, 118, 108, 106, 4); return { m, cx: 234, top: 98, hb: 224, w: 108, eyeY: 163, noseY: 182, mouthY: 202, sL: [180, 168], sR: [312, 156],
      svg: P('M180 118 L204 98 L312 98 L288 118 Z', lt) + P('M288 118 L312 98 L312 204 L288 224 Z', dk) + P(m, fill) + CIR(300, 160, 5, trim, 2.5) }; }
    case 'dome': { const m = null; return { m, cx: 240, top: 92, hb: 234, w: 88, eyeY: 146, noseY: 160, mouthY: 174, sL: [190, 214], sR: [290, 214], glass: true,
      svg: P(wobRect(rng, 190, 194, 100, 40, 6), fill) + P('M196 196 C196 118 218 92 240 92 C262 92 284 118 284 196 Z', '#ffed92', 4, { 'fill-opacity': '.94' })
        + hi('M210 150 Q210 116 232 104') + P('M206 224 L214 206 L222 224Z', trim, 2.5) + CIR(240, 214, 6, '#fff', 2.5) + P('M255 207h13v13h-13z', shadeColor(trim, -25), 2.5) }; }
    case 'mask': { const m = 'M180 112 Q240 96 300 112 L296 180 Q290 226 240 238 Q190 226 184 180 Z'; return { m, cx: 240, top: 100, hb: 236, w: 116, eyeY: 164, noseY: 182, mouthY: 200, mw: 52, sL: [184, 166], sR: [296, 166],
      svg: P('M180 112 Q240 96 300 112 L296 180 Q290 226 240 238 Q190 226 184 180 Z', fill) + P('M181 116 Q240 100 299 116 L298 126 Q240 110 182 126Z', trim, 3.5)
        + CIR(240, 108, 5, '#fff', 2.5) + ELL(196, 200, 8, 5, '#ff6a9a', 0, { opacity: '.75' }) + ELL(284, 200, 8, 5, '#ff6a9a', 0, { opacity: '.75' }) }; }
    case 'pot': { const m = 'M180 124 L300 124 L292 226 L188 226Z'; return { m, cx: 240, top: 82, hb: 226, w: 112, eyeY: 171, noseY: 188, mouthY: 202, sL: [184, 172], sR: [296, 172],
      svg: P('M180 124 L300 124 L292 226 L188 226Z', fill) + P('M188 110 L195 82 L285 82 L292 110Z', trim) + P(wobRect(rng, 166, 108, 148, 16, 6), shadeColor(trim, -15)) + P('M200 92H280', 'none', 3, { stroke: '#fff', opacity: '.6' }) }; }
    case 'egg': { const m = 'M176 164 A64 74 0 1 0 304 164 A64 74 0 1 0 176 164Z'; return { m, cx: 240, top: 90, hb: 238, w: 120, eyeY: 154, noseY: 178, mouthY: 202, sL: [177, 168], sR: [303, 168],
      svg: ELL(240, 164, 64, 74, fill) + hi('M196 140 Q200 112 222 100') + P('M182 178 Q240 196 298 178', 'none', 3, { stroke: dk, opacity: '.6' }) }; }
    case 'tin': { const m = wobRect(rng, 184, 106, 112, 120, 6); return { m, cx: 240, top: 95, hb: 226, w: 112, eyeY: 163, noseY: 182, mouthY: 199, sL: [184, 166], sR: [296, 166],
      svg: P(m, fill) + ELL(240, 106, 56, 11, lt) + P('M186 128 Q196 131 206 133', 'none', 3) + P('M274 133 Q284 131 294 128', 'none', 3) + P('M186 216 Q198 220 210 221', 'none', 3) + P('M270 221 Q282 220 294 216', 'none', 3) + hi('M198 140V196') }; }
    default: { const m = wobRect(rng, 198, 94, 84, 136, 14); return { m, cx: 240, top: 94, hb: 230, w: 86, eyeY: 150, noseY: 173, mouthY: 198, sL: [198, 170], sR: [282, 170],
      svg: P(m, fill) + P('M214 103H266', 'none', 5, { stroke: trim }) + P('M212 220H224', 'none', 6, { stroke: trim }) + P('M256 220H268', 'none', 6, { stroke: trim }) }; }
  }
}

function drawEyes(kind, g, rng, live) {
  const y = g.eyeY, dx = g.glass ? 22 : Math.max(20, Math.min(30, g.w * 0.25)), L = g.cx - dx, R = g.cx + dx, r = g.w < 100 ? 16 : 19;
  const lookX = (rng() - 0.5) * 7, lookY = (rng() - 0.5) * 5;
  const wig = live ? `<animateTransform attributeName="transform" type="translate" values="0 0;3 -2;-3 1;0 0" dur="${f(1.6 + AR() * 1.6)}s" repeatCount="indefinite"/>` : '';
  const pupil = (x, yy, pr) => `<g>${wig}${CIR(x + lookX, yy + lookY, pr, INK, 0)}${CIR(x + lookX - pr * 0.3, yy + lookY - pr * 0.35, Math.max(1.2, pr * 0.3), '#fff', 0)}</g>`;
  let s = '';
  if (g.glass) s += P(`M${L} 196 Q${L - 8} ${y + 28} ${L} ${y + r}`, 'none', 4) + P(`M${R} 196 Q${R + 8} ${y + 28} ${R} ${y + r}`, 'none', 4); // eyes on stalks
  switch (kind) {
    case 'big_yellow': return s + CIR(L, y, r + 1, '#ffcd29') + CIR(R, y, r + 1, '#ffcd29') + pupil(L, y, 4.5) + pupil(R, y, 4.5);
    case 'ringed': return s + CIR(L, y, r + 3, '#ff942d') + CIR(R, y, r + 3, '#ff942d') + CIR(L, y, r - 4, '#ffcd29', 3) + CIR(R, y, r - 4, '#ffcd29', 3) + pupil(L, y, 4) + pupil(R, y, 4);
    case 'googly': return s + CIR(L, y, r, '#fff') + CIR(R, y, r, '#fff') + pupil(L, y, 7) + pupil(R, y, 7);
    case 'mismatched': return s + CIR(L - 2, y - 2, r + 5, '#fff') + CIR(R + 2, y + 3, r - 5, '#ffcd29') + pupil(L - 2, y - 2, 7) + pupil(R + 2, y + 3, 4);
    case 'beady': return s + CIR(L, y, r - 4, '#fff', 3.5) + CIR(R, y, r - 4, '#fff', 3.5) + pupil(L, y, 5.5) + pupil(R, y, 5.5);
    case 'cyclops': { const y = g.eyeY - 4; return (g.glass ? P(`M${g.cx} 196V${y + r + 6}`, 'none', 4) : '') + CIR(g.cx, y, r + 8, '#ffcd29') + CIR(g.cx, y, r - 2, '#fff', 3) + pupil(g.cx, y, 8); }
    case 'goggles': return s + CIR(L, y, r + 2, '#9aa7ad') + CIR(R, y, r + 2, '#9aa7ad') + CIR(L, y, r - 6, '#fffbe8', 3) + CIR(R, y, r - 6, '#fffbe8', 3) + pupil(L, y, 4.5) + pupil(R, y, 4.5) + P(`M${L + r + 2} ${y}H${R - r - 2}`, 'none', 4);
    case 'sleepy': return s + CIR(L, y, r - 1, '#fff') + CIR(R, y, r - 1, '#fff') + pupil(L, y + 5, 5.5) + pupil(R, y + 5, 5.5)
      + P(`M${L - r + 1} ${y} A${r - 1} ${r - 1} 0 0 1 ${L + r - 1} ${y}Z`, '#b9c0c4') + P(`M${R - r + 1} ${y} A${r - 1} ${r - 1} 0 0 1 ${R + r - 1} ${y}Z`, '#b9c0c4');
    case 'spiral': {
      const sp = (x) => { let d = ''; for (let i = 0; i < 24; i++) { const a = i * 0.62, rr = 1 + i * 0.5; d += (i ? 'L' : 'M') + f(x + Math.cos(a) * rr) + ' ' + f(y + Math.sin(a) * rr); } return d; };
      const spin = (x) => (live ? `<animateTransform attributeName="transform" type="rotate" values="0 ${x} ${y};360 ${x} ${y}" dur="3s" repeatCount="indefinite"/>` : '');
      return s + CIR(L, y, r, '#fff') + CIR(R, y, r, '#fff') + `<g>${spin(L)}${P(sp(L), 'none', 3)}</g><g>${spin(R)}${P(sp(R), 'none', 3)}</g>`;
    }
    case 'hearts': return s + P(heart(L, y, 14), '#ff1642', 3) + P(heart(R, y, 14), '#ff1642', 3);
    case 'stars': {
      const glow = live ? `<animate attributeName="opacity" values=".4;.9;.4" dur="1.4s" repeatCount="indefinite"/>` : '';
      return s + `<g>${glow}${CIR(L, y, 19, '#ffef83', 0)}${CIR(R, y, 19, '#ffef83', 0)}</g>` + P(star(L, y, 15), '#ffc116', 3) + P(star(R, y, 15), '#ffc116', 3);
    }
  }
  return s;
}

// ---------- live head movement (same eight moves in every generator) ----------
// One of: sway, nod, bobble(head), look_around, double_take, hop, tick_tock, shake, each with its own
// speed, size and timing from r (a separate seeded stream, so still art never changes). Every move is
// eased (spline) and unhurried: no snapping, no fast jitter.
// k scales distances, s scales angles (head-only compositions swing less). Returns { open, close };
// the same pair can wrap several layers (e.g. hair behind the body) and they move in step.
var LIVE_HEAD_MOVES = ['sway', 'nod', 'bobble', 'look_around', 'double_take', 'hop', 'tick_tock', 'shake'];
function liveHeadMove(r, px, py, k, s) {
  k = k || 1; s = s || 1;
  var kind = LIVE_HEAD_MOVES[Math.floor(r() * LIVE_HEAD_MOVES.length)], a = (2.5 + r() * 3.5) * s, ph = (r() * 3).toFixed(2);
  var fx = function (v) { return (+v).toFixed(2); };
  var sp = function (lo, hi) { return fx(lo + r() * (hi - lo)); };
  var even = function (n) { var t = []; for (var i = 0; i < n; i++) t.push(fx(i / (n - 1))); return t.join(';'); };
  var ease = function (n) { var t = []; for (var i = 0; i < n - 1; i++) t.push('0.45 0 0.55 1'); return t.join(';'); };
  var anim = function (type, list, dur, keys) {
    return '<animateTransform attributeName="transform" type="' + type + '" values="' + list.join(';') + '" keyTimes="' + (keys || even(list.length)) +
      '" calcMode="spline" keySplines="' + ease(list.length) + '" dur="' + dur + 's" begin="-' + ph + 's" repeatCount="indefinite"/>';
  };
  var rot = function (vals, dur, keys) { return anim('rotate', vals.map(function (v) { return fx(v) + ' ' + fx(px) + ' ' + fx(py); }), dur, keys); };
  var mov = function (vals, dur, keys) { return anim('translate', vals.map(function (v) { return fx(v[0] * k) + ' ' + fx(v[1] * k); }), dur, keys); };
  var ro = '', tr = '', d, kt;
  switch (kind) {
    case 'sway': ro = rot([-a, a, -a], sp(4.5, 7)); break;
    case 'nod': d = sp(3, 4.5); kt = '0;.2;.4;.55;.7;1'; ro = rot([0, a * 0.8, 0, a * 0.5, 0, 0], d, kt); tr = mov([[0, 0], [0, 2.5], [0, 0], [0, 1.5], [0, 0], [0, 0]], d, kt); break;
    case 'bobble': ro = rot([0, a * 1.4, -a, a * 0.6, -a * 0.3, 0, 0], sp(4, 5.5), '0;.12;.26;.4;.54;.68;1'); break;
    case 'look_around': d = sp(6, 9); kt = '0;.12;.38;.5;.76;.88;1'; ro = rot([0, -a * 1.2, -a * 1.2, a * 1.2, a * 1.2, 0, 0], d, kt); tr = mov([[0, 0], [-3, 0], [-3, 0], [3, 0], [3, 0], [0, 0], [0, 0]], d, kt); break;
    case 'double_take': ro = rot([0, 0, a * 0.8, 0, a * 1.8, a * 1.8, 0], sp(5, 7), '0;.3;.4;.5;.62;.82;1'); break;
    case 'hop': d = sp(2.4, 3.4); kt = '0;.25;.5;.6;.7;1'; tr = mov([[0, 0], [0, -6], [0, 0], [0, 1], [0, 0], [0, 0]], d, kt); ro = rot([0, -a * 0.35, 0, 0, 0, 0], d, kt); break;
    case 'tick_tock': ro = rot([-a, -a, a, a, -a], sp(3.5, 5), '0;.35;.5;.85;1'); break; // tilt, hold, tilt the other way, hold
    case 'shake': ro = rot([0, 0, -a * 0.8, a * 0.8, -a * 0.5, 0, 0], sp(4.5, 6), '0;.4;.5;.6;.7;.8;1'); break;
  }
  return { kind: kind, open: '<g data-move="' + kind + '">' + ro + '<g>' + tr, close: '</g></g>' };
}
function headMove(px, py, inner) { const m = liveHeadMove(AR, px, py, 1, 1.15); return m.open + inner + m.close; }

function drawBrows(kind, g, eyesKind, live) {
  const out = drawBrows0(kind, g, eyesKind);
  if (!live || !out) return out;
  const dur = f(1.6 + AR() * 1.6), ph = f(AR() * 3), lift = kind === 'angry' ? '0 1' : '0 -3';
  return `<g><animateTransform attributeName="transform" type="translate" values="0 0;0 0;${lift};${lift};0 0" keyTimes="0;.55;.65;.82;1" dur="${dur}s" begin="-${ph}s" repeatCount="indefinite"/>${out}</g>`;
}

function drawBrows0(kind, g, eyesKind) {
  if (kind === 'none') return '';
  if (g.glass) { // inside the glass dome: pull the brows in so they stay inside the glass
    const yb = g.eyeY - 31, inner = drawBrows1(kind, g, eyesKind);
    return inner && `<g transform="translate(${g.cx} ${yb}) scale(.74 1) translate(${-g.cx} ${-yb})">${inner}</g>`;
  }
  return drawBrows1(kind, g, eyesKind);
}

function drawBrows1(kind, g, eyesKind) {
  const dx = g.glass ? 22 : Math.max(20, Math.min(30, g.w * 0.25)), L = g.cx - dx, R = g.cx + dx, y0 = g.eyeY - (g.w < 100 ? 26 : 29), y = y0 - 5;
  const B = (d) => P(d, 'none', 6);
  if (eyesKind === 'cyclops') { const y = y0 - 3; return kind === 'unibrow' || kind === 'raised' ? B(`M${g.cx - 22} ${y + 2} Q${g.cx} ${y - 10} ${g.cx + 22} ${y + 2}`) : B(`M${g.cx - 22} ${y - 7} L${g.cx + 22} ${kind === 'angry' ? y + 4 : y - 11}`); }
  switch (kind) {
    case 'raised': return B(`M${L - 13} ${y + 2} Q${L} ${y - 9} ${L + 13} ${y + 2}`) + B(`M${R - 13} ${y + 2} Q${R} ${y - 9} ${R + 13} ${y + 2}`);
    case 'angry': return B(`M${L - 14} ${y - 6} L${L + 12} ${y + 5}`) + B(`M${R + 14} ${y - 6} L${R - 12} ${y + 5}`);
    case 'worried': return B(`M${L - 14} ${y + 4} L${L + 12} ${y - 7}`) + B(`M${R + 14} ${y + 4} L${R - 12} ${y - 7}`);
    case 'quirked': return B(`M${L - 13} ${y - 2} Q${L} ${y - 14} ${L + 13} ${y - 4}`) + B(`M${R - 13} ${y + 3} L${R + 13} ${y + 3}`);
    case 'unibrow': return P(`M${L - 16} ${y - 1} Q${g.cx} ${y + 5} ${R + 16} ${y - 1}`, 'none', 8);
  }
  return '';
}

function drawCheeks(kind, g, live) {
  const y = g.mouthY - 14, dx = g.w * 0.36, L = g.cx - dx, R = g.cx + dx;
  if (live) { // live: blush glows and puffs, freckles twitch, the bandage wiggles; each at its own pace
    const dur = f(1.4 + AR() * 1.4), ph = f(AR() * 2);
    const at = (x, inner, vals) => `<g transform="translate(${f(x)} ${f(y)})"><g><animateTransform attributeName="transform" type="scale" values="${vals}" dur="${dur}s" begin="-${ph}s" repeatCount="indefinite"/><g transform="translate(${f(-x)} ${f(-y)})">${inner}</g></g></g>`;
    switch (kind) {
      case 'blush': return [L, R].map(x => `<g><animate attributeName="opacity" values=".55;1;.55" dur="${dur}s" begin="-${ph}s" repeatCount="indefinite"/>${at(x, ELL(x, y, 10, 6, '#ff5c8a', 0, { opacity: '.6' }), '1 1;1.25 1.15;1 1')}</g>`).join('');
      case 'freckles': return [L, R].map(x => at(x, [[-5, -3], [3, -5], [0, 3]].map(([a, b]) => CIR(x + a, y + b, 1.8, '#7a3b22', 0)).join(''), '1 1;1.15 .85;1 1;1 1')).join('');
      case 'bandage': return `<g><animateTransform attributeName="transform" type="rotate" values="-6 ${f(R)} ${f(y)};6 ${f(R)} ${f(y)};-6 ${f(R)} ${f(y)}" dur="${dur}s" begin="-${ph}s" repeatCount="indefinite"/>${drawCheeks(kind, g, false)}</g>`;
    }
  }
  switch (kind) {
    case 'blush': return ELL(L, y, 10, 6, '#ff5c8a', 0, { opacity: '.55' }) + ELL(R, y, 10, 6, '#ff5c8a', 0, { opacity: '.55' });
    case 'freckles': return [[-5, -3], [3, -5], [0, 3]].map(([a, b]) => CIR(L + a, y + b, 1.8, '#7a3b22', 0) + CIR(R + a, y + b, 1.8, '#7a3b22', 0)).join('');
    case 'bandage': return `<g transform="rotate(-25 ${R} ${y})">${P(`M${R - 13} ${y - 5}h26v10h-26z`, '#f3d2a8', 3)}${P(`M${R - 4} ${y - 5}v10M${R + 4} ${y - 5}v10`, 'none', 1.5, { stroke: '#c99a6a' })}</g>`;
  }
  return '';
}

function drawNose(kind, g, hex, rng) {
  if (g.cyc) return ''; // the big single eye takes the nose's place
  const x = g.cx, y = g.noseY - 5; // nose sits a little higher so it never touches the mouth
  switch (kind) {
    case 'triangle': return P(`M${x} ${y - 12} L${x + 11} ${y + 9} L${x - 11} ${y + 9} Z`, shadeColor(hex, -45), 3.5);
    case 'button': return ball(x, y, 6, '#ff2b12');
    case 'bolt': return CIR(x, y, 6.5, '#c9d1d6', 3) + P(`M${x - 4} ${y - 1}L${x + 4} ${y + 1}`, 'none', 2);
    case 'long': { const n = P(wobRect(rng, x - 9, y + 0.5, 17, 7, 3), '#ff942d', 3) + ball(x + 10, y + 4, 4, '#ff2b12');
      // the pot head's eyes sit lowest: a smaller nose there so it fits between eyes and mouth
      return g.noseY - g.eyeY < 18 ? `<g transform="translate(${x - 2} ${y + 4}) scale(.65) translate(${-x - 1} ${-y - 4})">${n}</g>` : n; } // short and low, so it clears the eye above and the mouth below
    case 'bulb': return ball(x, y + 1, 9, '#ff559d');
  }
  return '';
}

// live: noses move on their own, eased and unhurried: triangles sniff, buttons glow, bolts turn,
// long noses stretch out and back, bulbs pulse like a light
function noseLive(svg, kind, g, live) {
  if (!live || !svg) return svg;
  const x = g.cx, y = g.noseY - 5, ph = f(AR() * 3), d = (a, b) => f(a + AR() * b);
  const ez = (n) => Array(n - 1).fill('0.45 0 0.55 1').join(';');
  const tf = (type, vals, keys, dur) => `<animateTransform attributeName="transform" type="${type}" values="${vals}" keyTimes="${keys}" calcMode="spline" keySplines="${ez(vals.split(';').length)}" dur="${dur}s" begin="-${ph}s" repeatCount="indefinite"/>`;
  const about = (cx, cy, anim) => `<g transform="translate(${f(cx)} ${f(cy)})"><g>${anim}<g transform="translate(${f(-cx)} ${f(-cy)})">${svg}</g></g></g>`;
  switch (kind) {
    case 'triangle': return about(x, y + 9, tf('scale', '1 1;1 1;1.06 .9;1 1;1.06 .9;1 1', '0;.5;.6;.7;.8;1', d(3, 2)));          // two little sniffs
    case 'button': return `<g><animate attributeName="opacity" values="1;.55;1" keyTimes="0;.5;1" calcMode="spline" keySplines="${ez(3)}" dur="${d(2, 1.5)}s" begin="-${ph}s" repeatCount="indefinite"/>${about(x, y, tf('scale', '1 1;1.15 1.15;1 1', '0;.5;1', d(2, 1.5)))}</g>`; // a glowing LED
    case 'bolt': return `<g>${tf('rotate', `0 ${x} ${y};0 ${x} ${y};90 ${x} ${y};90 ${x} ${y};0 ${x} ${y}`, '0;.3;.45;.8;1', d(4, 2))}${svg}</g>`; // screwed in, then back out
    case 'long': return about(x - 9, y + 4, tf('scale', '1 1;1.12 1;1 1', '0;.5;1', d(2.4, 1.6)));                                   // stretches out and back
    case 'bulb': return about(x, y + 1, tf('scale', '1 1;1.18 1.18;1 1', '0;.5;1', d(1.8, 1.4)));                                 // pulses like a light
  }
  return svg;
}

// live: mouths move on their own rhythm: toothy mouths chatter, 'ooh' pulses, smiles stretch
function mouthLive(svg, kind, g, live) {
  if (!live || !svg) return svg;
  const cx = g.cx, cy = g.mouthY + (g.cyc ? 6 : 4), d = (a, b) => f(a + AR() * b), ph = f(AR() * 2);
  const T = (vals, keys, dur) => `<animateTransform attributeName="transform" type="scale" values="${vals}"${keys ? ` keyTimes="${keys}"` : ''} dur="${dur}s" begin="-${ph}s" repeatCount="indefinite"/>`;
  let a;
  if (['toothy_box', 'wide_grin', 'grille', 'fangs'].includes(kind)) a = T('1 1;1 1;1 .62;1 1;1 .7;1 1', '0;.45;.55;.65;.75;1', d(1.1, 1.2));
  else if (kind === 'ooh') a = T('1 1;.78 .72;1 1', '', d(1, 0.8));
  else if (kind === 'tongue') a = T('1 1;1.06 1.18;1 1', '', d(0.8, 0.6));
  else a = T('1 1;1.12 .86;1 1', '', d(1.6, 1.2));
  return `<g transform="translate(${cx} ${cy})"><g>${a}<g transform="translate(${-cx} ${-cy})">${svg}</g></g></g>`;
}

function drawMouth(kind, g, rng) {
  const y = g.mouthY + (g.cyc ? 6 : 4), cx = g.cx, w = Math.min(g.mw || 68, g.w * 0.56), x0 = cx - w / 2, x1 = cx + w / 2;
  switch (kind) {
    case 'wide_grin': {
      const lo = (t) => y - 8 + 2 * t * (1 - t) * 34, up = (t) => y - 8 + 2 * t * (1 - t) * 10;
      let s = P(`M${f(x0 - 4)} ${y - 8} Q${cx} ${y + 26} ${f(x1 + 4)} ${y - 8} Q${cx} ${y + 2} ${f(x0 - 4)} ${y - 8}Z`, '#fff', 4);
      for (let i = 1; i < 6; i++) { const t = i / 6, x = x0 - 4 + (w + 8) * t; s += P(`M${f(x)} ${f(up(t) + 1)}V${f(lo(t) - 2)}`, 'none', 2.5); }
      return s;
    }
    case 'toothy_box': {
      const W = Math.min(80, g.w * 0.64), X0 = cx - W / 2;
      let s = P(wobRect(rng, X0, y - 11, W, 22, 5), '#fff');
      for (let i = 1; i < 8; i++) s += P(`M${f(X0 + (W / 8) * i)} ${y - 11}V${y + 11}`, 'none', 2.5);
      return s + P(`M${f(X0)} ${y}H${f(X0 + W)}`, 'none', 2.5);
    }
    case 'smile': return P(`M${f(x0 + 4)} ${y - 6} Q${cx} ${y + 16} ${f(x1 - 4)} ${y - 6}`, 'none', 5);
    case 'gap_tooth': return P(`M${f(x0 + 2)} ${y - 6} Q${cx} ${y + 14} ${f(x1 - 2)} ${y - 6}`, 'none', 5) + P(`M${cx - 6} ${y + 3}h12v10h-12z`, '#fff', 3);
    case 'zigzag': { let d = `M${f(x0)} ${y}`; for (let i = 1; i <= 6; i++) d += `L${f(x0 + (w / 6) * i)} ${i % 2 ? y - 8 : y + 6}`; return P(d, 'none', 5); }
    case 'ooh': return ELL(cx, y + 2, 9, 11, '#5e2222');
    case 'tongue': return P(`M${f(x0 + 2)} ${y - 6} Q${cx} ${y + 16} ${f(x1 - 2)} ${y - 6}Z`, '#5b2a2a', 4) + P(`M${cx - 4} ${y + 2} Q${cx + 4} ${y + 22} ${cx + 14} ${y + 4}Z`, '#ff6f91', 3.5);
    case 'wonky': return P(`M${f(x0 + 2)} ${y + 2} Q${f(cx - 6)} ${y + 12} ${f(x1 - 2)} ${y - 12}`, 'none', 5.5) + P(`M${f(x1 - 8)} ${y - 16}L${f(x1 + 2)} ${y - 8}`, 'none', 4);
    case 'grille': { let s = P(wobRect(rng, x0, y - 12, w, 26, 4), '#5a6166'); for (let k = -6; k <= 6; k += 6) s += P(`M${f(x0 + 6)} ${y + k}H${f(x1 - 6)}`, 'none', 2.5, { stroke: '#cfd6da' }); return s; }
    case 'fangs': return P(`M${f(x0)} ${y - 4} Q${cx} ${y + 8} ${f(x1)} ${y - 4}`, 'none', 5) + P(`M${cx - 14} ${y}L${cx - 9} ${y + 12}L${cx - 4} ${y + 2}Z`, '#fff', 2.5) + P(`M${cx + 4} ${y + 2}L${cx + 9} ${y + 12}L${cx + 14} ${y}Z`, '#fff', 2.5);
  }
  return '';
}

// head-top mechanics, drawn behind the head so stems disappear into it
function drawTopper(kind, g, rng, live) {
  const t = g.top, x = g.cx, c1 = pick(rng, BRIGHT), c2 = pick(rng, BRIGHT), ph = f(rng() * 2);
  switch (kind) {
    case 'ball_antenna': { const tx = x + (rng() - 0.5) * 30; return `<g>${sway(live, x, t, 8, 2.2, ph)}${rod(x, t + 6, tx, t - 40)}${ball(tx, t - 44, 10, c1)}</g>`; }
    case 'twin_bobbles': return `<g>${sway(live, x - 14, t, 9, 1.9, ph)}${P(`M${x - 14} ${t + 6} Q${x - 30} ${t - 18} ${x - 40} ${t - 40}`, 'none', 4)}${ball(x - 41, t - 45, 9, c1)}</g>`
      + `<g>${sway(live, x + 14, t, 9, 2.3, ph)}${P(`M${x + 14} ${t + 6} Q${x + 30} ${t - 18} ${x + 40} ${t - 40}`, 'none', 4)}${halfBall(x + 41, t - 45, 9, c2, c1)}</g>`;
    case 'propeller': {
      const spin = live ? `<animateTransform attributeName="transform" type="scale" values="1 1;0.12 1;1 1" dur=".5s" repeatCount="indefinite"/>` : '';
      return rod(x, t + 6, x, t - 30) + `<g transform="translate(${x} ${t - 32})"><g>${spin}${rod(-40, 0, 40, 0, 4)}${ELL(-22, 0, 18, 6, c1, 3)}${ELL(22, 0, 18, 6, c2, 3)}${ball(-44, 0, 7, c2)}${ball(44, 0, 7, c1)}</g></g>` + ball(x, t - 32, 5, INK);
    }
    case 'coil': {
      let d = ''; const N = 190, [xa, ya] = g.sL, [xb, yb] = g.sR, H = (ya + yb) / 2 - t + 50;
      for (let i = 0; i <= N; i++) {
        const u = i / N, a = u * Math.PI * 2 * 10, sw = Math.sin(Math.PI * u), bx = xa + 4 + (xb - xa - 8) * u + (u < 0.5 ? -1 : 1) * Math.pow(Math.abs(Math.cos(Math.PI * u)), 0.6) * sw * 34, by = ya + (yb - ya) * u - sw * H;
        d += (i ? 'L' : 'M') + f(bx - Math.sin(a) * 11) + ' ' + f(by + (Math.cos(a) - 1) * 11);
      }
      const wob = live ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 -5;0 0" dur=".9s" repeatCount="indefinite"/>` : '';
      return `<g>${wob}${P(d, 'none', 3.5)}</g>` + rod(x, t + 6, x, t - 10, 5) + ball(x, t - 14, 7, '#ff942d');
    }
    case 'spark': {
      const fl = live ? `<animate attributeName="opacity" values="1;.2;1" dur=".7s" repeatCount="indefinite"/>` : '';
      let sp = ''; for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.48; sp += rod(x + Math.cos(a) * 17, t - 46 + Math.sin(a) * 17, x + Math.cos(a) * 26, t - 46 + Math.sin(a) * 26, 3); }
      return rod(x, t + 6, x, t - 36) + ball(x, t - 46, 10, c1) + `<g>${fl}${sp.replace(/stroke="#2b2320"/g, `stroke="${c2}"`)}</g>`;
    }
    case 'halo': {
      const fl = live ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 -6;0 0" dur="2s" repeatCount="indefinite"/>` : '';
      return `<g>${fl}${ELL(x, t - 22, 34, 8, 'none', 9)}${ELL(x, t - 22, 34, 8, 'none', 4.5, { stroke: '#ffd028' })}${ELL(x, t - 42, 22, 6, 'none', 8)}${ELL(x, t - 42, 22, 6, 'none', 4, { stroke: c1 })}</g>`;
    }
    case 'egg_stick': {
      const ex = x + 6, ey = t - 52;
      return `<g>${sway(live, x, t, 6, 2.6, ph)}${rod(x, t + 6, ex, ey + 12)}${P(`M${ex - 18} ${ey} C${ex - 20} ${ey - 16} ${ex - 2} ${ey - 20} ${ex + 6} ${ey - 15} C${ex + 22} ${ey - 16} ${ex + 22} ${ey + 4} ${ex + 10} ${ey + 10} C${ex - 2} ${ey + 16} ${ex - 18} ${ey + 12} ${ex - 18} ${ey}Z`, '#fffdf4', 3.5)}${ball(ex + 1, ey - 2, 8, '#feaf00')}</g>`;
    }
    case 'windup_key': {
      const spin = live ? `<animateTransform attributeName="transform" type="scale" values="1 1;-1 1;1 1" dur="1.6s" repeatCount="indefinite"/>` : '';
      return rod(x, t + 6, x, t - 22, 6) + `<g transform="translate(${x} ${t - 36})"><g>${spin}${P('M0 0 C-10 -14 -30 -14 -30 0 C-30 14 -10 14 0 0 C10 14 30 14 30 0 C30 -14 10 -14 0 0Z', c1, 4)}${CIR(-17, 0, 4, '#fff', 2.5)}${CIR(17, 0, 4, '#fff', 2.5)}</g></g>`;
    }
    case 'flower_pot': return P(`M${x - 16} ${t - 2} L${x + 16} ${t - 2} L${x + 12} ${t - 22} L${x - 12} ${t - 22}Z`, '#eb6423', 3.5) + P(`M${x - 18} ${t - 26}h36v6h-36z`, '#c95725', 3)
      + `<g>${sway(live, x, t - 26, 7, 2.4, ph)}${P(`M${x} ${t - 26} Q${x - 6} ${t - 44} ${x} ${t - 58}`, 'none', 3.5, { stroke: '#3e8a2e' })}${[0, 1, 2, 3, 4].map((i) => ball(x + Math.cos(i * 1.257) * 9, t - 66 + Math.sin(i * 1.257) * 9, 6, c1)).join('')}${ball(x, t - 66, 5, '#ffd028')}</g>`;
  }
  return '';
}

// parts bolted to the sides of the head: back = behind the head, front = on top of it
function drawEars(kind, g, trim, rng, live) {
  const [lx, ly] = g.sL, [rx, ry] = g.sR, c1 = pick(rng, BRIGHT), c2 = pick(rng, BRIGHT);
  const out = { back: '', front: '' };
  switch (kind) {
    case 'ball_rods':
      out.back = rod(lx + 6, ly, lx - 30, ly - 24) + rod(rx - 6, ry, rx + 30, ry - 24);
      out.front = ball(lx - 33, ly - 26, 11, c1) + halfBall(rx + 33, ry - 26, 11, c2, c1);
      break;
    case 'discs': out.front = CIR(lx - 3, ly, 15, trim) + CIR(lx - 3, ly, 6, '#fff', 3) + CIR(rx + 3, ry, 15, trim) + CIR(rx + 3, ry, 6, '#fff', 3); break;
    case 'bolts': out.back = P(`M${lx - 20} ${ly - 6}h24v12h-24z`, '#c9d1d6', 3.5) + P(`M${rx - 4} ${ry - 6}h24v12h-24z`, '#c9d1d6', 3.5);
      out.front = P(`M${lx - 26} ${ly - 10}h8v20h-8z`, '#9aa7ad', 3.5) + P(`M${rx + 18} ${ry - 10}h8v20h-8z`, '#9aa7ad', 3.5); break;
    case 'dish': out.back = rod(lx + 4, ly, lx - 24, ly - 8) + rod(rx - 4, ry, rx + 24, ry - 8);
      out.front = P(`M${lx - 22} ${ly - 26} A14 18 0 0 0 ${lx - 30} ${ly + 8}Z`, '#dfe4e7', 3.5) + P(`M${rx + 22} ${ry - 26} A14 18 0 0 1 ${rx + 30} ${ry + 8}Z`, '#dfe4e7', 3.5); break;
    case 'lollipop': {
      let sp = ''; for (let i = 0; i < 22; i++) { const a = i * 0.6, r = 1 + i * 0.6; sp += (i ? 'L' : 'M') + f(rx + 44 + Math.cos(a) * r) + ' ' + f(ry - 48 + Math.sin(a) * r); }
      out.back = `<g>${sway(live, rx, ry, 5, 2.4, 0)}${rod(rx - 6, ry, rx + 40, ry - 42)}${CIR(rx + 44, ry - 48, 16, c1)}${P(sp, 'none', 3, { stroke: '#fff' })}</g>`; break;
    }
    case 'crank': {
      const spin = live ? `<animateTransform attributeName="transform" type="rotate" values="0 ${lx - 22} ${ly};360 ${lx - 22} ${ly}" dur="2.4s" repeatCount="indefinite"/>` : '';
      out.back = rod(lx + 6, ly, lx - 22, ly, 5); out.front = `<g>${spin}${rod(lx - 22, ly, lx - 22, ly + 22, 5)}${ball(lx - 22, ly + 26, 7, c1)}</g>${ball(lx - 22, ly, 5, '#c9d1d6')}`; break;
    }
    case 'pipes': out.back = P(`M${lx + 6} ${ly + 10} H${lx - 18} V${ly - 46}`, 'none', 14) + P(`M${lx + 6} ${ly + 10} H${lx - 18} V${ly - 46}`, 'none', 7, { stroke: '#c9d1d6' })
      + P(`M${rx - 6} ${ry + 10} H${rx + 18} V${ry - 46}`, 'none', 14) + P(`M${rx - 6} ${ry + 10} H${rx + 18} V${ry - 46}`, 'none', 7, { stroke: '#c9d1d6' });
      out.front = CIR(lx - 18, ly - 50, 6, c1, 3.5) + CIR(rx + 18, ry - 50, 6, c2, 3.5)
        + anim(live, `<circle cx="${lx - 18}" cy="${ly - 64}" r="5" fill="#fff" opacity=".7"><animate attributeName="cy" values="${ly - 58};${ly - 84}" dur="1.4s" repeatCount="indefinite"/><animate attributeName="opacity" values=".8;0" dur="1.4s" repeatCount="indefinite"/></circle>`); break;
  }
  return out;
}

// ---------- body ----------
function drawBody(shape, hex, rng) {
  const dk = shadeColor(hex, -18);
  switch (shape) {
    case 'panel_box': return { top: 250, bot: 336, hw: 46, sy: 266, hipX: 22, chestY: 292, svg: P(wobRect(rng, 194, 250, 92, 86, 10), hex) + P(wobRect(rng, 208, 266, 64, 52, 6), shadeColor(hex, 28), 3) };
    case 'trapezoid': return { top: 250, bot: 338, hw: 36, sy: 264, hipX: 28, chestY: 298, svg: P('M208 250 L272 250 L292 338 L188 338Z', hex) + P('M262 258 L278 330', 'none', 6, { stroke: dk, opacity: '.5' }) };
    case 'barrel': return { top: 250, bot: 338, hw: 48, sy: 270, hipX: 24, chestY: 294, svg: P(wobRect(rng, 192, 250, 96, 88, 32), hex) + P('M196 274 Q240 284 284 274M196 316 Q240 326 284 316', 'none', 3, { stroke: dk }) };
    case 'bellows': return { top: 250, bot: 334, hw: 42, sy: 264, hipX: 20, chestY: 291,
      svg: P(wobRect(rng, 198, 250, 84, 28, 12), hex) + P(wobRect(rng, 190, 276, 100, 30, 13), shadeColor(hex, -12)) + P(wobRect(rng, 198, 304, 84, 30, 12), hex) };
    case 'round': return { top: 252, bot: 338, hw: 44, sy: 276, hipX: 22, chestY: 296, svg: ELL(240, 295, 52, 44, hex) + `<path d="M206 280 Q212 264 228 258" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".5"/>` };
    case 'pot': return { top: 250, bot: 336, hw: 50, sy: 262, hipX: 24, chestY: 300, svg: P('M196 266 L284 266 L274 336 L206 336Z', hex) + P(wobRect(rng, 186, 250, 108, 18, 6), dk) };
    default: return { top: 252, bot: 318, hw: 30, sy: 264, hipX: 16, chestY: 285, svg: P(wobRect(rng, 210, 252, 60, 66, 8), hex) };
  }
}

function drawChest(kind, cx, cy, rng, live, small) {
  const k = small ? 0.8 : 1, R = (v) => v * k;
  const dd = (a, b) => f(a + (live ? AR() : 0) * b), ph = () => f(live ? AR() * 2 : 0);
  const spin = (x, y, vals, dur) => live ? `<animateTransform attributeName="transform" type="rotate" values="${vals.map(v => `${v} ${f(x)} ${f(y)}`).join(';')}" dur="${dur}s" begin="-${ph()}s" repeatCount="indefinite"/>` : '';
  const pulse = (x, y, vals, dur) => live ? `<animateTransform attributeName="transform" type="scale" values="${vals}" dur="${dur}s" begin="-${ph()}s" repeatCount="indefinite"/>` : '';
  const around = (x, y, inner, anim) => live ? `<g transform="translate(${f(x)} ${f(y)})"><g>${anim}<g transform="translate(${f(-x)} ${f(-y)})">${inner}</g></g></g>` : inner;
  switch (kind) {
    case 'dial': return CIR(cx, cy, R(14), '#fffbe8', 3) + `<g>${live ? `<animateTransform attributeName="transform" type="rotate" values="-40 ${cx} ${cy};40 ${cx} ${cy};-40 ${cx} ${cy}" dur="${dd(1.6, 1.6)}s" repeatCount="indefinite"/>` : ''}${P(`M${cx} ${cy}L${cx + R(8)} ${cy - R(8)}`, 'none', 3)}</g>`;
    case 'buttons': { // live: the three lights blink in a running sequence
      const T = dd(1.2, 0.8);
      return [[-14, '#ff3589'], [0, '#ffc318'], [14, '#2ca8b2']].map(([o, c], i) => {
        const b = ball(cx + R(o), cy, R(6), c);
        return live ? `<g>${`<animate attributeName="opacity" values="1;.35;1;1" keyTimes="0;.18;.36;1" dur="${T}s" begin="${f(i * T / 3)}s" repeatCount="indefinite"/>`}${b}</g>` : b;
      }).join('');
    }
    case 'shapes': { // live: triangle rocks, circle pops, square turns
      const tri = P(`M${cx - R(22)} ${cy + R(7)}L${cx - R(14)} ${cy - R(7)}L${cx - R(6)} ${cy + R(7)}Z`, '#ffc318', 2.5);
      const dot = CIR(cx + R(4), cy, R(6), '#fff', 2.5), sq = P(`M${cx + R(13)} ${cy - R(6)}h${R(11)}v${R(12)}h-${R(11)}z`, '#31a2f9', 2.5);
      if (!live) return tri + dot + sq;
      return `<g>${spin(cx - R(14), cy + R(2), [-14, 14, -14], dd(1.4, 0.8))}${tri}</g>` + around(cx + R(4), cy, dot, pulse(0, 0, '1;1.3;1', dd(0.9, 0.6)))
        + `<g>${spin(cx + R(18.5), cy, [0, 90, 90, 180], dd(2.2, 1))}${sq}</g>`;
    }
    case 'star': // live: the star twinkles (grows and turns a little)
      return around(cx, cy, `<g>${spin(cx, cy, [-12, 12, -12], dd(2, 1))}${P(star(cx, cy, R(15)), '#ffc318', 3)}</g>`, pulse(0, 0, '1;1.18;1', dd(1, 0.6)));
    case 'screen': {
      const d = `M${cx - R(14)} ${cy}L${cx - R(6)} ${cy}L${cx - R(2)} ${cy - R(7)}L${cx + R(4)} ${cy + R(6)}L${cx + R(8)} ${cy}L${cx + R(14)} ${cy}`;
      const scr = P(wobRect(rng, cx - R(20), cy - R(12), R(40), R(24), 4), '#2f3b37', 3);
      if (!live) return scr + P(d, 'none', 2, { stroke: '#62ff96' });
      // live: a heartbeat trace sweeps across the screen, with a faint afterglow, each at its own pulse rate
      const dur = f(1 + AR() * 0.9);
      const sweep = `<animate attributeName="stroke-dashoffset" values="100;-100" dur="${dur}s" repeatCount="indefinite"/>`;
      return scr + P(d, 'none', 2, { stroke: '#62ff96', opacity: '.25' })
        + `<path d="${d}" fill="none" stroke="#62ff96" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" pathLength="100" stroke-dasharray="100 100">${sweep}</path>`;
    }
    case 'clock': return CIR(cx, cy, R(14), '#fffbe8', 3) + `<g>${live ? `<animateTransform attributeName="transform" type="rotate" values="0 ${cx} ${cy};360 ${cx} ${cy}" dur="${dd(4, 4)}s" repeatCount="indefinite"/>` : ''}${P(`M${cx} ${cy}V${cy - R(9)}`, 'none', 2.5)}</g>${P(`M${cx} ${cy}H${cx + R(7)}`, 'none', 2.5)}`;
    case 'heart': // live: a real double heartbeat
      return around(cx, cy, P(heart(cx, cy, R(12)), '#ff1642', 3), pulse(0, 0, '1;1.22;1;1.14;1;1', dd(0.8, 0.5)).replace('values=', 'keyTimes="0;.12;.24;.36;.5;1" values='));
  }
  return '';
}

// ---------- limbs ----------
const ARM_POSES = { down: [[-18, 36], [-28, 74]], down_out: [[-30, 30], [-54, 66]], bow: [[-42, 34], [-32, 76]] };
const POSE_ARMS = { standing: ['down', 'down'], bowlegged: ['down_out', 'down_out'], relaxed: ['bow', 'bow'], lopsided: ['down', 'down_out'], jumping: ['down_out', 'down_out'] };

function drawArm(kind, s, poseKey, side, lc, rng, trimHex) {
  // side: -1 = left, 1 = right (mirror the offsets)
  const [eo, ho] = ARM_POSES[poseKey];
  let e = [s[0] + (side < 0 ? eo[0] : -eo[0]), s[1] + eo[1]], h = [s[0] + (side < 0 ? ho[0] : -ho[0]), s[1] + ho[1]];
  if (kind === 'stubby') { h = [s[0] + (h[0] - s[0]) * 0.55, s[1] + (h[1] - s[1]) * 0.55]; e = [(s[0] + h[0]) / 2, (s[1] + h[1]) / 2]; }
  let arm = '', hand = '';
  const ang = Math.atan2(h[1] - e[1], h[0] - e[0]);
  if (kind === 'spring') {
    let d = `M${f(s[0])} ${f(s[1])}`; const pts = [s, e, h];
    for (let seg = 0; seg < 2; seg++) {
      const [a, b] = [pts[seg], pts[seg + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, n = 6;
      for (let i = 1; i <= n; i++) { const u = i / n, z = i === n ? 0 : (i % 2 ? 7 : -7); d += `L${f(a[0] + (b[0] - a[0]) * u + nx * z)} ${f(a[1] + (b[1] - a[1]) * u + ny * z)}`; }
    }
    arm = P(d, 'none', 7) + P(d, 'none', 3, { stroke: lc });
  } else if (kind === 'noodle') {
    const mx = (s[0] + h[0]) / 2, my = (s[1] + h[1]) / 2, bend = side * 18;
    arm = tube(`M${f(s[0])} ${f(s[1])} Q${f(e[0] + bend * 0.3)} ${f(e[1] + 12)} ${f(mx)} ${f(my)} T${f(h[0])} ${f(h[1])}`, lc, 7, true);
  } else {
    arm = tube(`M${f(s[0])} ${f(s[1])} L${f(e[0])} ${f(e[1])} L${f(h[0])} ${f(h[1])}`, lc, kind === 'stubby' ? 11 : 8, kind === 'jointed');
    if (kind === 'jointed') arm += ball(e[0], e[1], 6.5, shadeColor(lc, -12));
  }
  // hands
  if (kind === 'jointed' || kind === 'thin') {
    const c = [h[0] + Math.cos(ang) * 9, h[1] + Math.sin(ang) * 9], r = 12, a1 = ang + 0.8, a2 = ang - 0.8;
    const d = `M${f(c[0] + Math.cos(a1) * r)} ${f(c[1] + Math.sin(a1) * r)} A${r} ${r} 0 1 1 ${f(c[0] + Math.cos(a2) * r)} ${f(c[1] + Math.sin(a2) * r)}`;
    hand = P(d, 'none', 15) + P(d, 'none', 8, { stroke: kind === 'jointed' ? trimHex : '#fdfaf3' });
  } else if (kind === 'pincer') {
    const c = [h[0] + Math.cos(ang) * 4, h[1] + Math.sin(ang) * 4];
    const prong = (o) => { const a = ang + o, b = ang + o * 0.2; return `M${f(c[0])} ${f(c[1])} Q${f(c[0] + Math.cos(a) * 16)} ${f(c[1] + Math.sin(a) * 16)} ${f(c[0] + Math.cos(b) * 20)} ${f(c[1] + Math.sin(b) * 20)}`; };
    hand = P(prong(0.9), 'none', 10) + P(prong(0.9), 'none', 4, { stroke: '#c9d1d6' }) + P(prong(-0.9), 'none', 10) + P(prong(-0.9), 'none', 4, { stroke: '#c9d1d6' }) + ball(c[0], c[1], 6, shadeColor(lc, -12));
  } else hand = ball(h[0], h[1], kind === 'stubby' ? 10 : 11, kind === 'ball_hands' ? '#ffd028' : lc);
  return { arm, hand, h };
}

function drawLegs(kind, body, pose, lc, shoe, rng, live) {
  const hipY = body.bot - 4, footY = 424, jump = pose === 'jumping';
  const shoeAt = (x, y, dir) => P(`M${f(x - 14 + dir * 4)} ${f(y + 6)} Q${f(x - 15 + dir * 4)} ${f(y - 12)} ${f(x + dir * 4)} ${f(y - 12)} Q${f(x + 15 + dir * 10)} ${f(y - 12)} ${f(x + 16 + dir * 10)} ${f(y + 6)} Z`, shoe);
  let s = '';
  // live: each leg has its own life: a little tap (lift and set down) or a swing from the hip, own timing
  const legWrap = (ls, side, hx) => {
    if (!live || !ls || kind === 'wheels') return ls;
    const dur = f(0.9 + AR() * 1.6), ph = f(AR() * 2);
    const m = AR() < 0.5
      ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 ${f(-5 - AR() * 6)};0 0" keyTimes="0;0.6;0.78;1" dur="${dur}s" begin="-${ph}s" repeatCount="indefinite"/>`
      : sway(true, hx, hipY, f(2 + AR() * 4), dur, ph);
    return `<g>${m}${ls}</g>`;
  };
  for (const side of [-1, 1]) {
    const hx = 240 + side * body.hipX;
    let ls = '';
    if (kind === 'wheels') {
      const wx = hx + side * 8, wy = footY - 18;
      const spin = live ? `<animateTransform attributeName="transform" type="rotate" values="0 ${f(wx)} ${wy};360 ${f(wx)} ${wy}" dur="2s" repeatCount="indefinite"/>` : '';
      ls += tube(`M${f(hx)} ${hipY} L${f(wx)} ${wy}`, lc, 7) + CIR(wx, wy, 21, '#3a3532') + `<g>${spin}${CIR(wx, wy, 13, '#c9d1d6', 3)}${rod(wx - 13, wy, wx + 13, wy, 3)}${rod(wx, wy - 13, wx, wy + 13, 3)}</g>` + ball(wx, wy, 4, shoe);
      s += legWrap(ls, side, hx); continue;
    }
    if (kind === 'hover') continue;
    if (jump) {
      const k = [hx + side * 22, hipY + 30], a = [hx + side * 8, hipY + 58];
      ls += tube(`M${f(hx)} ${hipY} L${f(k[0])} ${f(k[1])} L${f(a[0])} ${f(a[1])}`, lc, 8) + ball(k[0], k[1], 6.5, shadeColor(lc, -12)) + shoeAt(a[0], a[1] + 6, side);
      s += legWrap(ls, side, hx); continue;
    }
    if (kind === 'spring') {
      let d = `M${f(hx)} ${hipY}`; const n = 10, L = footY - 12 - hipY;
      for (let i = 1; i <= n; i++) d += `L${f(hx + (i === n ? 0 : (i % 2 ? 9 : -9)))} ${f(hipY + (L * i) / n)}`;
      ls += P(d, 'none', 7) + P(d, 'none', 3, { stroke: lc }) + shoeAt(hx, footY, side);
    } else if (kind === 'pegs') {
      ls += P(wobRect(rng, hx - 9, hipY - 2, 18, footY - 14 - hipY, 5), lc, 4) + ELL(hx + side * 4, footY - 6, 17, 11, shoe);
    } else {
      const bow = pose === 'bowlegged' || pose === 'relaxed' ? 18 : 8, k = [hx + side * bow, (hipY + footY) / 2 - 4], fx = hx + side * (bow > 8 ? 6 : 3);
      ls += tube(`M${f(hx)} ${hipY} L${f(k[0])} ${f(k[1])} L${f(fx)} ${footY - 10}`, lc, 7, kind === 'jointed') + (kind === 'jointed' ? ball(k[0], k[1], 6.5, shadeColor(lc, -12)) : '') + shoeAt(fx, footY, side);
    }
    s += legWrap(ls, side, hx);
  }
  if (kind === 'hover') {
    const b = body.bot, fl = live ? `<animateTransform attributeName="transform" type="scale" values="1 1;1 1.25;1 1" dur=".35s" repeatCount="indefinite" additive="sum"/>` : '';
    s += `<g transform="translate(240 ${b + 20})"><g>${fl}${P('M-12 0 Q0 46 12 0Z', '#ff942d', 3)}${P('M-6 0 Q0 26 6 0Z', '#ffdc60', 0)}</g></g>` + P(`M${222} ${b - 2}L258 ${b - 2}L252 ${b + 20}L228 ${b + 20}Z`, '#9aa7ad', 3.5);
  }
  return s;
}

// gadgets held in the left hand
function drawHeld(kind, h, rng, live, bgHex) {
  const [x, y] = h, c1 = pick(rng, BRIGHT);
  switch (kind) {
    case 'lollipop': {
      let sp = ''; for (let i = 0; i < 22; i++) { const a = i * 0.6, r = 1 + i * 0.62; sp += (i ? 'L' : 'M') + f(x + Math.cos(a) * r) + ' ' + f(y - 46 + Math.sin(a) * r); }
      return rod(x, y + 6, x, y - 32, 4.5) + CIR(x, y - 46, 17, c1) + P(sp, 'none', 3, { stroke: '#fff' });
    }
    case 'balloon': return `<g>${sway(live, x, y, 5, 3, 0)}${P(`M${x} ${y} Q${x - 10} ${y - 30} ${x - 2} ${y - 56} T${x - 6} ${y - 84}`, 'none', 2.5)}${P(`M${x - 6} ${y - 84} L${x - 12} ${y - 78} L${x} ${y - 78}Z`, c1, 2.5)}${ELL(x - 6, y - 106, 21, 25, c1, 4)}<path d="M${x - 18} ${y - 112} Q${x - 16} ${y - 124} ${x - 6} ${y - 127}" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/></g>`;
    case 'wrench': return P(wobRect(rng, x - 4.5, y - 44, 9, 50, 3), '#c9d1d6', 3.5) + CIR(x, y - 52, 12, '#c9d1d6', 3.5) + P(`M${x - 5} ${y - 66}h10v14h-10z`, bgHex, 0) + P(`M${x - 5} ${y - 66}V${y - 53}H${x + 5}V${y - 66}`, 'none', 3);
    case 'flower': return P(`M${x} ${y + 4} Q${x + 8} ${y - 22} ${x} ${y - 44}`, 'none', 3.5, { stroke: '#3e8a2e' }) + P(`M${x + 3} ${y - 20} q12 -10 18 -2 q-8 8 -18 2z`, '#67cb4d', 2.5)
      + `<g>${live ? `<animateTransform attributeName="transform" type="rotate" values="0 ${x} ${y - 52};360 ${x} ${y - 52}" dur="8s" repeatCount="indefinite"/>` : ''}${[0, 1, 2, 3, 4, 5].map((i) => CIR(x + Math.cos(i * 1.047) * 11, y - 52 + Math.sin(i * 1.047) * 11, 7.5, c1, 3)).join('')}</g>` + ball(x, y - 52, 7, '#ffd028');
    case 'star_wand': return rod(x, y + 6, x, y - 36, 4.5) + `<g>${live ? `<animate attributeName="opacity" values="1;.55;1" dur="1.1s" repeatCount="indefinite"/>` : ''}${P(star(x, y - 52, 17), '#ffd028', 3.5)}</g>` + P(sparkle(x + 22, y - 70, 6), INK, 0);
    case 'magnet': return P(`M${x - 13} ${y - 52} V${y - 26} A13 13 0 0 0 ${x + 13} ${y - 26} V${y - 52}`, 'none', 16) + P(`M${x - 13} ${y - 52} V${y - 26} A13 13 0 0 0 ${x + 13} ${y - 26} V${y - 52}`, 'none', 9, { stroke: '#ff2b12', 'stroke-linecap': 'butt' })
      + P(`M${x - 18} ${y - 60}h10v10h-10zM${x + 8} ${y - 60}h10v10h-10z`, '#dfe4e7', 3) + P(`M${x - 24} ${y - 72}l-6 -6M${x + 24} ${y - 72}l6 -6M${x} ${y - 76}v-8`, 'none', 3);
  }
  return '';
}

function renderFromTraits(picks, index, seed, opts) {
  const o = opts || {}, live = !!o.animate;
  const rng = mulberry32(((seed ?? 0) * 31337 + index * 7919) >>> 0);
  HID = index + '_' + ((seed ?? 0) >>> 0) + (live ? 'a' : '');
  AR = mulberry32(((seed ?? 0) * 5099 + index * 104723 + 11) >>> 0);
  const p = picks, dark = DARK_BG.includes(p.background.id);
  const pal = p.palette.cols.slice(); if (rng() < 0.5) [pal[0], pal[1]] = [pal[1], pal[0]];
  BRIGHT = pal; // toppers and side parts draw from this piece's palette; doodles use the full rainbow
  let headHex = pal[0], bodyHex = pal[1], trimHex = pal[2];
  const metal = p.palette.id === 'chrome' || p.palette.id === 'gold';
  if (metal) { const ch = p.palette.id === 'chrome'; pal[0] = p.palette.cols[0]; pal[1] = p.palette.cols[1]; }
  const headFill = p.palette.id === 'prism' ? `url(#rb${HID})` : metal ? `url(#mt${HID})` : pal[0];
  const g = drawHead(p.headShape.id, headFill, headHex, trimHex, rng);
  const headOnly = p.bodyShape.id === 'head_only', BS = 0.8, drop = headOnly ? 50 : 0;
  const b0 = drawBody(headOnly ? 'tiny' : p.bodyShape.id, bodyHex, rng);
  // bodies are small next to the big heads; head-only Mysfits grow their limbs straight from the head
  const body = headOnly ? { top: g.hb, bot: g.hb + drop + 2, hw: g.w * 0.62, sy: g.hb + drop - 26, hipX: 26, chestY: 0, svg: '' }
    : { top: b0.top, bot: b0.top + (b0.bot - b0.top) * BS, hw: b0.hw * BS, sy: b0.top + (b0.sy - b0.top) * BS, hipX: b0.hipX * BS + 2, chestY: b0.top + (b0.chestY - b0.top) * BS,
      svg: `<g transform="translate(240 ${b0.top}) scale(${BS}) translate(-240 ${-b0.top})">${b0.svg}${drawChest(p.chest.id, 240, b0.chestY, rng, live, p.bodyShape.id === 'tiny')}</g>` };
  const lc = p.limbColor.hex, pose = p.pose.id, jump = pose === 'jumping' ? -24 : p.legs.id === 'hover' ? -16 : 0;
  const MT = p.palette.id === 'gold' ? ['#fff3a6', '#f5c518', '#b8860b', '#ffe066', '#c99400'] : ['#ffffff', '#cfd7dc', '#7d8a93', '#eef2f4', '#97a3ab'];
  let s = `<defs><linearGradient id="mt${HID}" x1="0" y1="0" x2="1" y2="1">${MT.map((c, i) => `<stop offset="${f(i / 4)}" stop-color="${c}"/>`).join('')}</linearGradient><linearGradient id="rb${HID}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff4784"/><stop offset=".35" stop-color="#ffc116"/><stop offset=".65" stop-color="#3ea7a2"/><stop offset="1" stop-color="#7c4dd1"/></linearGradient>`
    + `<radialGradient id="fg${HID}"><stop offset="0" stop-color="${p.shadow.hex}"/><stop offset=".7" stop-color="${p.shadow.hex}" stop-opacity=".85"/><stop offset="1" stop-color="${p.shadow.hex}" stop-opacity="0"/></radialGradient>`
    + `<filter id="lo${HID}" x="-5%" y="-5%" width="110%" height="110%"><feMorphology in="SourceAlpha" operator="dilate" radius="1.6" result="d"/><feFlood flood-color="#f7ead3"/><feComposite in2="d" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>`
    + `<filter id="tn${HID}"><feColorMatrix type="matrix" values="0 0 0 0 ${f(parseInt(pal[3].slice(1, 3), 16) / 255 * 100) / 100} 0 0 0 0 ${f(parseInt(pal[3].slice(3, 5), 16) / 255 * 100) / 100} 0 0 0 0 ${f(parseInt(pal[3].slice(5, 7), 16) / 255 * 100) / 100} 0 0 0 1 0"/></filter>`
    + `<filter id="hd${HID}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="${(index % 61) + 1}"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter></defs>`;
  s += drawPaper(p.background, p.paper, rng);
  s += ELL(240, 438, jump ? 84 : 112, jump ? 13 : 19, `url(#fg${HID})`, 0);
  const doodles = drawDoodles(p.confetti, rng, live, dark ? '#fadfb0' : INK);
  // ---- figure ----
  let r = '';
  r += drawLegs(p.legs.id, body, pose, lc, trimHex, rng, live);
  const [poseL, poseR] = POSE_ARMS[pose];
  const aL = drawArm(p.arms.id, [240 - body.hw + 4, body.sy], poseL, -1, lc, rng, trimHex);
  const aR = drawArm(p.arms.id, [240 + body.hw - 4, body.sy], poseR, 1, lc, rng, trimHex);
  const wave0 = false ? `<animateTransform attributeName="transform" type="rotate" values="0 ${240 + body.hw - 4} ${body.sy};-16 ${240 + body.hw - 4} ${body.sy};0 ${240 + body.hw - 4} ${body.sy}" dur=".8s" repeatCount="indefinite"/>` : '';
  const neckTop = g.hb - 6, neckH = body.top - neckTop + 6;
  if (!headOnly) r += P(wobRect(rng, 228, neckTop, 24, neckH, 4), shadeColor(lc, -8), 3.5) + (neckH > 14 ? P(`M229 ${neckTop + neckH / 2}H251`, 'none', 2.5) : '');
  const limb = (sx, sy) => (live ? sway(true, sx, sy, f(5 + AR() * 12), f(1.1 + AR() * 2.2), f(AR() * 2)) : '');
  const swL = limb(240 - body.hw + 4, body.sy), swR = limb(240 + body.hw - 4, body.sy);
  const flex = (h) => (live ? sway(true, h[0], h[1], f(10 + AR() * 18), f(0.7 + AR() * 1.4), f(AR() * 2)) : '');
  r += `<g>${swL}${aL.arm}</g><g>${swR}${aR.arm}</g>`;
  r += body.svg;
  const ears = drawEars(p.ears.id, g, trimHex, rng, live);
  const tilt = f((rng() - 0.5) * 18), HS = 1.32;
  const wires = ears.back + drawTopper(p.topper.id, g, rng, live);
  let hd2 = (dark ? `<g filter="url(#lo${HID})">${wires}</g>` : wires) + g.svg + ears.front;
  if (p.palette.id === 'chrome') hd2 += `<path d="M${g.cx - 40} ${g.eyeY - 30} Q${g.cx - 26} ${g.eyeY - 40} ${g.cx - 8} ${g.eyeY - 38}" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".9"/>`;
  g.cyc = p.eyes.id === 'cyclops'; // the big single eye pushes nose and mouth lower
  hd2 += drawEyes(p.eyes.id, g, rng, live) + drawBrows(p.brows.id, g, p.eyes.id, live) + noseLive(drawNose(p.nose.id, g, headHex, rng), p.nose.id, g, live) + mouthLive(drawMouth(p.mouth.id, g, rng), p.mouth.id, g, live) + drawCheeks(p.cheeks.id, g, live);
  r += `<g transform="translate(0 ${drop}) translate(${g.cx} ${g.hb - 4}) rotate(${tilt}) scale(${HS}) translate(${-g.cx} ${-(g.hb - 4)})">${live ? headMove(g.cx, g.hb - 4, hd2) : hd2}</g>`;
  r += `<g>${swL}<g>${flex(aL.h)}${aL.hand}</g></g><g>${swR}<g>${flex(aR.h)}${aR.hand}</g></g>`;
  if (o.isOneOfOne) {
    let sp = ''; const n = 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.4, x = 240 + Math.cos(a) * 112, y = 176 + Math.sin(a) * 92, r0 = 7 + (i % 2) * 4;
      const tw = live ? `<animate attributeName="opacity" values="1;.25;1" dur="${f(1 + AR())}s" begin="-${f(AR())}s" repeatCount="indefinite"/>` : '';
      sp += `<g>${tw}${P(sparkle(x, y, r0 + 3), INK, 0)}${P(sparkle(x, y, r0), metal ? MT[1] : '#ffe066', 0)}</g>`;
    }
    const orbit = live ? `<animateTransform attributeName="transform" type="rotate" values="0 240 176;360 240 176" dur="14s" repeatCount="indefinite"/>` : '';
    r += `<g>${orbit}${sp}</g>`;
  }
  let bob = '', bob2 = '';
  if (live) { // every Mysfit mixes two motions with its own timing and size
    const d1 = f(1.4 + AR() * 1.8), d2 = f(2.2 + AR() * 2.4), amp = f(3 + AR() * 6), deg = f(2 + AR() * 4);
    const moves = {
      bob: `<animateTransform attributeName="transform" type="translate" values="0 0;0 ${-amp};0 0" dur="${d1}s" repeatCount="indefinite"/>`,
      rock: `<animateTransform attributeName="transform" type="rotate" values="${-deg} 240 434;${deg} 240 434;${-deg} 240 434" dur="${d2}s" repeatCount="indefinite"/>`,
      sway: `<animateTransform attributeName="transform" type="translate" values="${-amp} 0;${amp} 0;${-amp} 0" dur="${d2}s" repeatCount="indefinite"/>`,
      hop: `<animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 ${f(-amp * 3)};0 0" keyTimes="0;0.55;0.78;1" dur="${d1}s" repeatCount="indefinite"/>`,
      squash: `<animateTransform attributeName="transform" type="matrix" values="1 0 0 1 0 0;1.04 0 0 0.95 -9.6 21.7;1 0 0 1 0 0" dur="${d1}s" repeatCount="indefinite"/>`
    };
    const keys = jump ? ['hop', 'rock'] : Object.keys(moves);
    const k1 = keys[Math.floor(AR() * keys.length)]; let k2 = keys[Math.floor(AR() * keys.length)]; if (k2 === k1) k2 = k1 === 'rock' ? 'bob' : 'rock';
    bob = moves[k1]; bob2 = moves[k2];
  }
  // the hand-drawn wobble filter is skipped while animating (it would be redrawn every frame)
  const hd = ''; // crisp lines: the old wobble filter softened every edge
  const lean = f((rng() - 0.5) * 8);
  // head units -> page: tilt and scale about the neck, then the whole figure's lean, scale and jump
  const turn = (x, y, a, k) => { const c = Math.cos(a * Math.PI / 180) * k, q = Math.sin(a * Math.PI / 180) * k; return [x * c - y * q, x * q + y * c]; };
  const busy = headSpace(g, p.topper.id, p.ears.id).map(([x, y, r0]) => { const [hx, hy] = turn(x - g.cx, y - (g.hb - 4), +tilt, HS), [bx, by] = turn(hx + g.cx - 240, hy + g.hb - 4 + drop + jump - 434, +lean, 0.86); return [bx + 240, by + 434, r0 * HS * 0.86]; });
  const doodleArt = layDoodles(doodles, busy, mulberry32(((seed ?? 0) * 8111 + index * 197 + 23) >>> 0));
  s += `<g${hd}><g>${dark ? `<g filter="url(#lo${HID})">${doodleArt}</g>` : doodleArt}<g id="fg2${HID}" transform="translate(240 434) rotate(${lean}) scale(.86) translate(-240 -434) translate(0 ${jump})"><g>${bob}<g>${bob2}${r}</g></g></g></g></g>`;
  return `<svg width="480" height="480" viewBox="0 0 480 480" xmlns="http://www.w3.org/2000/svg" shape-rendering="geometricPrecision">${s}</svg>`;
}

function pickTraits(rng, tier, isOneOfOne) {
  const picks = {};
  for (const k of ORDER) picks[k] = (isOneOfOne && ONE_OF_ONE[k] && (k === 'palette' || rng() < 0.7)) ? ONE_OF_ONE[k](rng) : pickByRarity(rng, TRAITS[k], tier);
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

// Stop motion, as on Gen 3: every animated piece moves like hand-timed stop motion instead of smooth tweening.
// Each tween becomes held key poses with one breakdown before the snap, all on a shared 12 fps frame grid,
// so heads, eyes, hair and the rest tick in step. Only animated output changes (stills have no <animate>).
// clean loops (as in Gen 3): every repeating timer is snapped to divide a 6 s loop on the 12 fps grid, and positive
// delays become the matching negative phase, so the motion repeats exactly every 6 s and 6 s GIFs join seamlessly
function snapLoops(svg) {
  var L = 6, frames = 72, divs = [];
  for (var n = 1; n <= frames; n++) if (frames % n === 0) divs.push(n);
  return svg.replace(/<(animate|animateTransform|animateMotion)\b([^>]*?)\/>/g, function (whole, tag, at) {
    if (!/repeatCount="indefinite"/.test(at)) return whole;
    var dm = at.match(/\bdur="([\d.]+)s"/); if (!dm) return whole;
    var d = parseFloat(dm[1]); if (!(d > 0)) return whole;
    var want = L / d, best = 1;
    divs.forEach(function (n) { if (Math.abs(Math.log(n / want)) < Math.abs(Math.log(best / want))) best = n; });
    var nd = L / best;
    at = at.replace(/\bdur="[\d.]+s"/, 'dur="' + (+nd.toFixed(4)) + 's"');
    at = at.replace(/\bbegin="(-?)([\d.]+)s"/, function (m, neg, b) { var ph = (parseFloat(b) * nd / d) % nd; if (!neg) ph = (nd - ph) % nd; return 'begin="-' + (+ph.toFixed(4)) + 's"'; });
    return '<' + tag + at + '/>';
  });
}
function stopMotionAnims(svg) { // copied from Gen 3
  svg = snapLoops(svg);
  var F = 1 / 12, NUM = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi;
  var mid = function (a, b) {
    var na = a.match(NUM) || [], nb = b.match(NUM) || [];
    if (na.length !== nb.length || a.replace(NUM, '#') !== b.replace(NUM, '#')) return null;
    var i = 0; return a.replace(NUM, function () { var v = (parseFloat(na[i]) + parseFloat(nb[i])) / 2; i++; return +v.toFixed(2) + ''; });
  };
  var lerp = function (a, b, t) {
    var na = a.match(NUM) || [], nb = b.match(NUM) || [];
    if (na.length !== nb.length || a.replace(NUM, '#') !== b.replace(NUM, '#')) return null;
    var i = 0; return a.replace(NUM, function () { var v = parseFloat(na[i]) + (parseFloat(nb[i]) - parseFloat(na[i])) * t; i++; return +v.toFixed(2) + ''; });
  };
  return svg.replace(/<(animate|animateTransform)\b([^>]*?)\/>/g, function (whole, tag, at) {
    if (/calcMode="discrete"/.test(at)) return whole;
    var get = function (n) { var mm = at.match(new RegExp('\\b' + n + '="([^"]*)"')); return mm ? mm[1] : null; };
    var values = get('values'), from = get('from'), to = get('to'), dur = parseFloat(get('dur'));
    if (!(dur > 0)) return whole;
    var V;
    if (values) V = values.split(';').map(function (v) { return v.trim(); }).filter(function (v) { return v.length; });
    else if (from != null && to != null) { V = []; for (var k = 0; k <= 8; k++) { var vv = from, w = k / 8; var fa = from.match(NUM) || [], ta = to.match(NUM) || [], j = 0;
      vv = from.replace(NUM, function () { var x = parseFloat(fa[j]) + (parseFloat(ta[j]) - parseFloat(fa[j])) * w; j++; return +x.toFixed(2) + ''; }); V.push(vv); } }
    else return whole;
    if (V.length < 2) return whole;
    var kt = get('keyTimes'), T = kt ? kt.split(';').map(parseFloat) : V.map(function (_, i) { return i / (V.length - 1); });
    if (T.length !== V.length) T = V.map(function (_, i) { return i / (V.length - 1); });
    var frames = Math.max(2, Math.round(dur / F)), outT = [], outV = [];
    var push = function (tt, v) { var f = Math.round(tt * frames) / frames; if (outT.length && f <= outT[outT.length - 1]) { outV[outV.length - 1] = v; return; } outT.push(f); outV.push(v); };
    for (var i = 0; i < V.length - 1; i++) {
      push(T[i], V[i]);
      // on twos: long eased moves step along their curve every 2 frames (a single hold-then-snap read as lag)
      var segF = (T[i + 1] - T[i]) * frames, steps = Math.floor(segF / 2);
      for (var st = 1; st < steps; st++) { var w = st / steps, e = w < 0.5 ? 2 * w * w : 1 - 2 * (1 - w) * (1 - w), b = lerp(V[i], V[i + 1], e); if (b != null) push(T[i] + (T[i + 1] - T[i]) * w, b); }
    }
    push(T[V.length - 1], V[V.length - 1]);
    if (outT[0] !== 0) { outT[0] = 0; }
    var rest = at.replace(/\s(values|from|to|by|keyTimes|keySplines|calcMode|dur)="[^"]*"/g, '');
    return '<' + tag + rest + ' values="' + outV.join(';') + '" keyTimes="' + outT.map(function (x) { return +x.toFixed(4); }).join(';') + '" calcMode="discrete" dur="' + (frames * F).toFixed(3) + 's"/>';
  });
}
(function () {
  var fix = function (svg) { return typeof svg === 'string' && svg.indexOf('<animate') >= 0 ? stopMotionAnims(svg) : svg; };
  Object.keys(api).forEach(function (k) {
    var fn = api[k];
    if (typeof fn !== 'function' || k === 'stopMotionAnims' || /^[A-Z]/.test(k)) return;
    api[k] = function () {
      var out = fn.apply(this, arguments);
      if (typeof out === 'string') return fix(out);
      if (out && typeof out === 'object' && !Array.isArray(out)) for (var key in out) if (typeof out[key] === 'string' && out[key].indexOf('<animate') >= 0) out[key] = stopMotionAnims(out[key]);
      return out;
    };
  });
  api.stopMotionAnims = stopMotionAnims;
})();

const hasRealDOM = typeof document !== 'undefined' && typeof document.createElement === 'function';
if (hasRealDOM && typeof window !== 'undefined') window.MysfitGen = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
