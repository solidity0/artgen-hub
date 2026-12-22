// ============================================================
// generator.js  —  Generator 8: WYRDS
// Flat retro blob monsters on cream paper: a dark one-colour blob body, two
// mismatched oversized eyes with tiny pupils, stick arms and legs, a grainy
// risograph texture with paint flecks, a scrubby ground patch and a few stars.
//   Node: module.exports        Browser: inlined into index.html by build.js -> window.WyrdGen
// ============================================================
(function () { // own scope: the page script shares the global scope, so nothing here may leak names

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
const C = (id, hex, weight, rarity) => ({ id, hex, weight, rarity });
const T = (id, weight, rarity) => ({ id, weight, rarity });
// eye pairs: [left iris, right iris]
const E = (id, a, b, weight, rarity) => ({ id, a, b, hex: a, weight, rarity });
const TRAITS = {
  background: [
    C('cream', '#f4ead3', 32, 'common'), C('sand', '#efe0c2', 20, 'common'), C('blush', '#f6dcd4', 14, 'uncommon'),
    C('pistachio', '#e2ecd2', 12, 'uncommon'), C('powder', '#dde7ec', 12, 'uncommon'), C('butter', '#f6ecb6', 6, 'rare'), C('lavender', '#e7def0', 4, 'rare')
  ],
  body: [
    T('pointy', 26, 'common'), T('dome', 22, 'common'), T('bean', 14, 'uncommon'), T('lumpy', 12, 'uncommon'),
    T('wide', 12, 'uncommon'), T('horns', 8, 'rare'), T('droop', 6, 'rare')
  ],
  bodyColor: [
    C('charcoal', '#26262b', 30, 'common'), C('ink_blue', '#22304d', 16, 'common'), C('plum', '#45263f', 12, 'uncommon'),
    C('moss', '#2f4433', 12, 'uncommon'), C('rust', '#8a3b25', 10, 'uncommon'), C('teal', '#1f5f5b', 8, 'rare'),
    C('tomato', '#d9452b', 6, 'rare'), C('mustard', '#d9a22b', 6, 'rare')
  ],
  eyes: [
    T('mismatched', 34, 'common'), T('twins', 18, 'common'), T('lopsided', 16, 'uncommon'), T('stacked', 10, 'uncommon'),
    T('cyclops', 10, 'uncommon'), T('triple', 7, 'rare'), T('lots', 5, 'rare')
  ],
  eyeColors: [
    E('yellow_pink', '#f6c834', '#f2607a', 26, 'common'), E('mint_orange', '#7fd6b4', '#f2893a', 18, 'common'), E('white_yellow', '#fbf6e9', '#f6c834', 16, 'common'),
    E('blue_pink', '#5fb3e6', '#f2607a', 12, 'uncommon'), E('red_white', '#e2412f', '#fbf6e9', 10, 'uncommon'), E('lilac_lime', '#b59be6', '#b8e04a', 8, 'rare'), E('gold_gold', '#e9b923', '#e9b923', 6, 'rare')
  ],
  pupils: [T('dots', 34, 'common'), T('looking_up', 18, 'common'), T('sideways', 16, 'uncommon'), T('cross_eyed', 12, 'uncommon'), T('sleepy', 12, 'uncommon'), T('spirals', 6, 'rare')],
  mouth: [T('none', 40, 'common'), T('tiny_smile', 18, 'common'), T('wobble', 14, 'uncommon'), T('ooh', 10, 'uncommon'), T('fang', 10, 'uncommon'), T('toothy', 6, 'rare')],
  arms: [T('wave', 30, 'common'), T('down', 24, 'common'), T('shrug', 16, 'uncommon'), T('both_up', 14, 'uncommon'), T('reach', 10, 'uncommon'), T('none', 4, 'rare')],
  legs: [T('stick', 36, 'common'), T('long', 18, 'common'), T('bowed', 16, 'uncommon'), T('hop', 12, 'uncommon'), T('tiny', 10, 'uncommon'), T('three', 4, 'rare')],
  flecks: [T('confetti', 34, 'common'), T('light', 22, 'common'), T('splatter', 16, 'uncommon'), T('heavy', 12, 'uncommon'), T('rainbow', 6, 'rare'), T('none', 6, 'rare')],
  ground: [
    C('teal', '#6fb7ad', 26, 'common'), C('pink', '#f0a0a8', 18, 'common'), C('mustard', '#e6c35a', 14, 'uncommon'),
    C('sage', '#a9c49a', 12, 'uncommon'), C('lilac', '#bba7dd', 10, 'uncommon'), C('coral', '#f28a6c', 8, 'rare'), C('none', null, 6, 'rare')
  ],
  sky: [T('few_stars', 34, 'common'), T('stars', 24, 'common'), T('sparkles', 16, 'uncommon'), T('none', 12, 'uncommon'), T('moon', 8, 'rare'), T('planets', 6, 'rare')]
};
TRAITS.ground.forEach(g => { if (!g.hex) g.hex = 'transparent'; });

const OO_BG = [C('night', '#1b1b22', 3, 'oneOfOne'), C('riso_red', '#e8503a', 2, 'oneOfOne'), C('riso_blue', '#2d5fd0', 2, 'oneOfOne')];
const OO_BODY = [C('paper_white', '#f7f1e2', 3, 'oneOfOne'), C('gold', '#e2b13c', 2, 'oneOfOne'), C('hot_pink', '#f05aa0', 2, 'oneOfOne')];
const ONE_OF_ONE = { background: (rng) => weightedPick(rng, OO_BG), bodyColor: (rng) => weightedPick(rng, OO_BODY) };

const CATEGORY_META = [
  { key: 'body', label: 'Body shape' }, { key: 'bodyColor', label: 'Body color', swatch: 'hex' },
  { key: 'eyes', label: 'Eyes' }, { key: 'eyeColors', label: 'Eye colors', swatch: 'hex' }, { key: 'pupils', label: 'Pupils' },
  { key: 'mouth', label: 'Mouth' }, { key: 'arms', label: 'Arms' }, { key: 'legs', label: 'Legs' },
  { key: 'flecks', label: 'Paint flecks' }, { key: 'ground', label: 'Ground', swatch: 'hex' }, { key: 'sky', label: 'Sky' },
  { key: 'background', label: 'Background', swatch: 'hex' }
];
const MAJOR = ['body', 'eyes', 'arms', 'eyeColors'];
const ORDER = ['background', 'body', 'bodyColor', 'eyes', 'eyeColors', 'pupils', 'mouth', 'arms', 'legs', 'flecks', 'ground', 'sky'];

// ---------- helpers ----------
const f = (n) => Math.round(n * 10) / 10;
const FLECK = ['#f6c834', '#f2607a', '#7fd6b4', '#5fb3e6', '#f2893a', '#fbf6e9'];
function star(cx, cy, r) { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r; d += (i ? 'L' : 'M') + f(cx + Math.cos(a) * rr) + ' ' + f(cy + Math.sin(a) * rr); } return d + 'Z'; }
function blobPath(rng, cx, cy, r, n) { // small irregular paint fleck
  let d = ''; const k = n || 6;
  for (let i = 0; i <= k; i++) { const a = i / k * Math.PI * 2, rr = r * (0.6 + rng() * 0.6); d += (i ? 'L' : 'M') + f(cx + Math.cos(a) * rr) + ' ' + f(cy + Math.sin(a) * rr); }
  return d + 'Z';
}
let HID = 0;

// body outline: every shape ends flat at y=360 (where the legs start); returns eye anchor + shoulders
function bodyGeo(id, rng) {
  const tx = 240 + (rng() - 0.5) * 30; // tip leans a little
  switch (id) {
    case 'pointy': return { d: `M${f(tx)} 92 C${f(tx + 40)} 108 300 150 304 205 C308 262 300 320 294 360 L186 360 C180 320 172 262 176 205 C180 150 ${f(tx - 36)} 112 ${f(tx)} 92Z`, ey: 186, sh: 250, hw: 62 };
    case 'dome': return { d: 'M240 118 C300 118 312 176 308 226 L300 360 L180 360 L172 226 C168 176 180 118 240 118Z', ey: 196, sh: 255, hw: 66 };
    case 'bean': return { d: 'M232 110 C292 104 316 156 300 214 C290 252 306 300 290 360 L190 360 C178 320 166 280 176 230 C186 180 176 116 232 110Z', ey: 180, sh: 255, hw: 60 };
    case 'lumpy': return { d: 'M240 104 C266 102 276 124 288 136 C312 150 300 178 310 204 C322 236 300 262 306 300 L298 360 L182 360 L176 300 C160 262 176 236 170 204 C160 176 172 150 192 136 C204 122 214 106 240 104Z', ey: 184, sh: 252, hw: 64 };
    case 'wide': return { d: 'M240 160 C318 160 340 210 336 262 C334 300 326 336 318 360 L162 360 C154 336 146 300 144 262 C140 210 162 160 240 160Z', ey: 222, sh: 272, hw: 90 };
    case 'horns': return { d: 'M196 92 C206 120 212 132 240 132 C268 132 274 120 284 92 C300 118 312 160 308 214 L300 360 L180 360 L172 214 C168 160 180 118 196 92Z', ey: 196, sh: 256, hw: 66 };
    case 'droop': return { d: `M318 128 C300 96 262 100 248 124 C236 144 200 150 186 186 C172 230 176 300 182 360 L298 360 C304 300 306 230 300 190 C298 168 314 156 318 128Z`, ey: 196, sh: 258, hw: 60 };
  }
}

// ---------- eyelid blink (animate on) ----------
// Same blink as Generator 3: a lid comes down (half, shut, half) on exact 12 fps frames of the 6 s loop. The eye never
// squashes, and each pose is switched by opacity, so no clip ever moves. at: 0..1, where in the loop the blink falls.
function lidPose(cover, at, inner) {
  const a = 6 + Math.round(Math.max(0, Math.min(1, at)) * 54), on = [0, 0.5, 1, 0.5, 0].map((c) => (c === cover ? 1 : 0));
  return `<g opacity="${on[0]}"><animate attributeName="opacity" values="${on.join(';')}" keyTimes="0;${[a, a + 1, a + 3, a + 4].map((k) => (k / 72).toFixed(4)).join(';')}" calcMode="discrete" dur="6s" repeatCount="indefinite"/>${inner}</g>`;
}
// the closed eye: a soft downward curve
function lidShut(x, y, r, col, w) {
  const n = (v) => (+v).toFixed(1);
  return `<path d="M${n(x - r * 0.85)},${n(y + 1)} Q${n(x)},${n(y + r * 0.6)} ${n(x + r * 0.85)},${n(y + 1)}" stroke="${col}" stroke-width="${n(w)}" fill="none" stroke-linecap="round"/>`;
}
function renderFromTraits(picks, index, seed, opts) {
  const o = opts || {}, live = !!o.animate;
  const rng = mulberry32(((seed ?? 0) * 40503 + index * 9973) >>> 0);
  HID = index + '_' + ((seed ?? 0) >>> 0) + (live ? 'a' : '');
  const { background, body, bodyColor, eyes, eyeColors, pupils, mouth, arms, legs, flecks, ground, sky } = picks;
  const lidAt = mulberry32(((seed ?? 0) * 6451 + index * 149 + 31) >>> 0)();
  const geo = bodyGeo(body.id, rng), bc = bodyColor.hex, bg = background.hex;
  const darkBg = ['night', 'riso_blue'].includes(background.id);
  const lightBody = ['paper_white', 'gold', 'mustard', 'hot_pink', 'tomato'].includes(bodyColor.id);
  const limb = lightBody ? shadeColor(bc, -45) : bc;
  let s = `<rect width="480" height="480" fill="${bg}"/>`;
  // paper grain over everything (very faint)
  for (let i = 0; i < 70; i++) s += `<circle cx="${f(rng() * 480)}" cy="${f(rng() * 480)}" r="${f(0.5 + rng())}" fill="${darkBg ? '#ffffff' : '#7a6a50'}" opacity=".18"/>`;

  // sky
  const starCols = ['#5fb3e6', '#26262b', '#f2607a', '#f6c834', '#7fd6b4'];
  const nStars = { few_stars: 4, stars: 8, sparkles: 7, none: 0, moon: 3, planets: 3 }[sky.id];
  for (let i = 0, tries = 0; i < nStars && tries < 200; tries++) {
    const x = 30 + rng() * 420, y = 30 + rng() * 260;
    if (x > 140 && x < 340 && y > 70) continue;
    i++;
    const col = starCols[Math.floor(rng() * starCols.length)], r = 6 + rng() * 6;
    const tw = live ? `<animate attributeName="opacity" values="1;.3;1" dur="${f(1.5 + rng() * 2)}s" begin="${f(rng() * 2)}s" repeatCount="indefinite"/>` : '';
    s += sky.id === 'sparkles' ? `<g>${tw}<path d="M${f(x)} ${f(y - r)}V${f(y + r)}M${f(x - r)} ${f(y)}H${f(x + r)}" stroke="${col}" stroke-width="3" stroke-linecap="round"/></g>` : `<path d="${star(x, y, r)}" fill="${col}">${tw}</path>`;
  }
  // crescent centred 84 from the right edge and 84 from the top, so it sits evenly in the corner
  if (sky.id === 'moon') s += `<circle cx="396" cy="84" r="30" fill="#f6c834"/><circle cx="410" cy="74" r="26" fill="${bg}"/>`;
  if (sky.id === 'planets') s += `<circle cx="88" cy="86" r="20" fill="#f2893a"/><ellipse cx="88" cy="86" rx="34" ry="8" fill="none" stroke="#26262b" stroke-width="3" transform="rotate(-18 88 86)"/><circle cx="404" cy="120" r="10" fill="#5fb3e6"/>`;

  // ground patch: a scrubby, grainy blob
  if (ground.id !== 'none') {
    let gd = 'M120 432';
    for (let x = 130; x <= 360; x += 10) gd += `L${x} ${f(420 + (rng() - 0.5) * 8)}`;
    gd += 'L372 436';
    for (let x = 360; x >= 120; x -= 10) gd += `L${x} ${f(450 + (rng() - 0.5) * 8)}`;
    s += `<path d="${gd}Z" fill="${ground.hex}"/>`;
    for (let i = 0; i < 60; i++) s += `<circle cx="${f(120 + rng() * 250)}" cy="${f(418 + rng() * 34)}" r="${f(0.8 + rng() * 1.6)}" fill="${rng() < 0.5 ? bg : shadeColor(ground.hex, -20)}"/>`;
  }

  // ---- the wyrd ----
  let w = '';
  const legTop = 358, foot = legs.id === 'long' ? 432 : legs.id === 'tiny' ? 400 : 430;
  const leg = (x1, x2, yb, bend) => `<path d="M${x1} ${legTop} Q${f((x1 + x2) / 2 + bend)} ${f((legTop + yb) / 2)} ${x2} ${yb}" stroke="${limb}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M${x2 - 2} ${yb}H${x2 + 14}" stroke="${limb}" stroke-width="5" stroke-linecap="round"/>`;
  if (legs.id === 'bowed') w += leg(218, 210, foot, -18) + leg(262, 270, foot, 18);
  else if (legs.id === 'hop') w += leg(218, 216, foot, 0) + `<path d="M262 ${legTop} L280 ${legTop + 30} L292 ${legTop + 22}" stroke="${limb}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  else if (legs.id === 'three') w += leg(210, 206, foot, 0) + leg(240, 240, foot, 0) + leg(270, 274, foot, 0);
  else w += leg(220, 218, foot, 0) + leg(260, 262, foot, 0);
  const legsEnd = w.length; // live: everything above the legs moves like a head
  // arms (behind the body edge)
  const sh = geo.sh, L = 240 - geo.hw + 8, R = 240 + geo.hw - 8;
  const fingers = (x, y, ang) => { let g = ''; for (const da of [-0.5, 0, 0.5]) { const a = ang + da; g += `<path d="M${f(x)} ${f(y)}L${f(x + Math.cos(a) * 14)} ${f(y + Math.sin(a) * 14)}" stroke="${limb}" stroke-width="4" stroke-linecap="round"/>`; } return g; };
  const arm = (x1, y1, cx, cy, x2, y2, ang) => `<path d="M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}" stroke="${limb}" stroke-width="5" fill="none" stroke-linecap="round"/>` + fingers(x2, y2, ang);
  const waveAnim = live ? `<animateTransform attributeName="transform" type="rotate" values="0 ${R} ${sh};-16 ${R} ${sh};0 ${R} ${sh}" dur=".9s" repeatCount="indefinite"/>` : '';
  if (arms.id === 'wave') w += arm(L, sh, L - 36, sh + 20, L - 44, sh + 66, Math.PI * 0.6) + `<g>${waveAnim}${arm(R, sh, R + 40, sh - 6, R + 46, sh - 64, -Math.PI * 0.45)}</g>`;
  else if (arms.id === 'down') w += arm(L, sh, L - 30, sh + 30, L - 26, sh + 76, Math.PI * 0.55) + arm(R, sh, R + 30, sh + 30, R + 26, sh + 76, Math.PI * 0.45);
  else if (arms.id === 'shrug') w += arm(L, sh, L - 40, sh + 20, L - 50, sh - 14, -Math.PI * 0.7) + arm(R, sh, R + 40, sh + 20, R + 50, sh - 14, -Math.PI * 0.3);
  else if (arms.id === 'both_up') w += `<g>${live ? `<animateTransform attributeName="transform" type="translate" values="0 0;0 -5;0 0" dur=".8s" repeatCount="indefinite"/>` : ''}${arm(L, sh, L - 40, sh - 6, L - 40, sh - 66, -Math.PI * 0.6)}${arm(R, sh, R + 40, sh - 6, R + 40, sh - 66, -Math.PI * 0.4)}</g>`;
  else if (arms.id === 'reach') w += arm(L, sh, L - 40, sh + 6, L - 76, sh + 4, Math.PI) + arm(R, sh, R + 40, sh + 6, R + 76, sh + 4, 0);

  // body
  w += `<defs><clipPath id="wb${HID}"><path d="${geo.d}"/></clipPath></defs>`;
  w += `<path d="${geo.d}" fill="${bc}"/>`;
  // risograph texture inside the body: knocked-out grain + paint flecks
  let tex = '';
  for (let i = 0; i < 160; i++) tex += `<circle cx="${f(140 + rng() * 200)}" cy="${f(90 + rng() * 280)}" r="${f(0.6 + rng() * 1.4)}" fill="${bg}" opacity="${f(0.25 + rng() * 0.5)}"/>`;
  const nF = { confetti: 26, light: 12, splatter: 18, heavy: 46, rainbow: 40, none: 0 }[flecks.id];
  const fcols = flecks.id === 'rainbow' ? FLECK : flecks.id === 'splatter' ? [FLECK[Math.floor(rng() * 5)]] : FLECK.slice(0, 4);
  for (let i = 0; i < nF; i++) {
    const x = 160 + rng() * 160, y = 200 + rng() * 170, col = fcols[Math.floor(rng() * fcols.length)];
    tex += flecks.id === 'splatter' ? `<path d="${blobPath(rng, x, y, 3 + rng() * 6, 8)}" fill="${col}"/>` : `<path d="M${f(x)} ${f(y)}l${f((rng() - 0.5) * 8)} ${f(2 + rng() * 6)}" stroke="${col}" stroke-width="${f(1.5 + rng() * 1.5)}" stroke-linecap="round"/>`;
  }
  w += `<g clip-path="url(#wb${HID})">${tex}</g>`;

  // eyes: oversized, sticking out past the body edge; tiny pupils
  const ey = geo.ey, A = eyeColors.a, B = eyeColors.b, ink = '#1b1b1f';
  const look = { dots: [0, 0], looking_up: [0, -1], sideways: [1, 0], cross_eyed: [0, 0], sleepy: [0, 0.4], spirals: [0, 0] }[pupils.id];
  const eye = (cx, cy, r0, col, side) => {
    const r = r0 * 1.22;
    const px = cx + look[0] * r * 0.45 + (pupils.id === 'cross_eyed' ? -side * r * 0.4 : 0), py = cy + look[1] * r * 0.45;
    let e = `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${col}"/>`;
    e += pupils.id === 'spirals'
      ? (() => { let d = ''; for (let i = 0; i < 22; i++) { const a = i * 0.7, rr = 1 + i * r * 0.03; d += (i ? 'L' : 'M') + f(cx + Math.cos(a) * rr) + ' ' + f(cy + Math.sin(a) * rr); } return `<path d="${d}" stroke="${ink}" stroke-width="2.5" fill="none"/>`; })()
      : `<circle cx="${f(px)}" cy="${f(py)}" r="${f(Math.max(3, r * 0.1))}" fill="${ink}"/>`;
    if (pupils.id === 'sleepy') e += `<path d="M${f(cx - r)} ${f(cy)} A${f(r)} ${f(r)} 0 0 1 ${f(cx + r)} ${f(cy)}Z" fill="${shadeColor(col, -25)}"/>`;
    // live: every eye has its own lid, in the same shade as the sleepy ones
    if (live) e += (pupils.id === 'sleepy' ? '' : lidPose(0.5, lidAt, `<path d="M${f(cx - r)} ${f(cy)} A${f(r)} ${f(r)} 0 0 1 ${f(cx + r)} ${f(cy)}Z" fill="${shadeColor(col, -25)}"/>`))
      + lidPose(1, lidAt, `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${shadeColor(col, -25)}"/>` + lidShut(cx, cy, r * 0.75, ink, Math.max(2.5, r * 0.09)));
    return e;
  };
  let eg = '';
  if (eyes.id === 'mismatched') eg = eye(202, ey, 32, A, -1) + eye(272, ey + 4, 36, B, 1);
  else if (eyes.id === 'twins') eg = eye(204, ey, 30, A, -1) + eye(276, ey, 30, B, 1);
  else if (eyes.id === 'lopsided') eg = eye(206, ey + 10, 22, A, -1) + eye(264, ey - 8, 38, B, 1);
  else if (eyes.id === 'stacked') eg = eye(238, ey - 18, 26, A, -1) + eye(250, ey + 30, 20, B, 1);
  else if (eyes.id === 'cyclops') eg = eye(240, ey + 4, 44, A, 0);
  else if (eyes.id === 'triple') eg = eye(200, ey + 6, 24, A, -1) + eye(240, ey - 20, 20, B, 0) + eye(280, ey + 6, 26, A, 1);
  else if (eyes.id === 'lots') eg = [[204, ey, 20, A], [250, ey - 12, 16, B], [282, ey + 14, 18, A], [226, ey + 34, 12, B], [270, ey + 46, 10, A]].map(([x, y, r, c], i) => eye(x, y, r, c, i % 2 ? 1 : -1)).join('');
  w += eg;

  // mouth
  const my = ey + (eyes.id === 'stacked' || eyes.id === 'lots' ? 92 : 66), mc = lightBody ? ink : bg;
  if (mouth.id === 'tiny_smile') w += `<path d="M228 ${my} Q240 ${my + 10} 252 ${my}" stroke="${mc}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  else if (mouth.id === 'wobble') w += `<path d="M218 ${my} q6 -6 11 0 t11 0 t11 0 t11 0" stroke="${mc}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  else if (mouth.id === 'ooh') w += `<ellipse cx="240" cy="${my + 4}" rx="9" ry="12" fill="${mc}"/>`;
  else if (mouth.id === 'fang') w += `<path d="M222 ${my} Q240 ${my + 8} 258 ${my}" stroke="${mc}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M244 ${my + 4}l5 12l5 -13z" fill="${lightBody ? '#fbf6e9' : '#fbf6e9'}"/>`;
  else if (mouth.id === 'toothy') { w += `<path d="M216 ${my - 4} Q240 ${my + 26} 264 ${my - 4}Z" fill="${mc}"/>`; for (let x = 224; x <= 252; x += 9) w += `<path d="M${x} ${my - 2}h7v7h-7z" fill="${lightBody ? '#fbf6e9' : bc}"/>`; }

  if (live) { const hm = liveHeadMove(mulberry32(((seed ?? 0) * 7717 + index * 131 + 8019) >>> 0), 240, legTop, 1, 0.7); w = w.slice(0, legsEnd) + hm.open + w.slice(legsEnd) + hm.close; }
  const squash = live ? `<animateTransform attributeName="transform" type="scale" values="1 1;1.02 .97;1 1" dur="1.8s" repeatCount="indefinite"/>` : '';
  s += live ? `<g transform="translate(240 ${foot})"><g>${squash}<g transform="translate(-240 ${-foot})">${w}</g></g></g>` : w;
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
  first: ['Blib', 'Mopple', 'Snork', 'Quib', 'Glum', 'Fennick', 'Wubble', 'Torp', 'Zizzle', 'Plonk', 'Murgle', 'Skwee', 'Dribble', 'Oswin', 'Flomp', 'Grib'],
  last: ['the Odd', 'Wonkfoot', 'Squelchley', 'of the Hollow', 'Bogwhistle', 'Starpeep', 'Mudsley', 'the Lesser', 'Fuzzlewick', 'Gloomberry', 'Pondsworth', 'Nightmoss', 'Wibbleton', 'the Unwell']
};
function characterName(index, seed) {
  const F = NAME_PARTS.first, L = NAME_PARTS.last, N = F.length * L.length;
  const i0 = Math.max(0, (index | 0) - 1), k = i0 % N, cycle = Math.floor(i0 / N);
  const h = (((seed >>> 0) ^ 0x85ebca6b) >>> 0) % N;
  let a = 11; const gcd = (x, y) => (y ? gcd(y, x % y) : x); while (gcd(a, N) !== 1) a++;
  const m = (a * k + h) % N, fi = m % F.length, li = (Math.floor(m / F.length) + fi * 5) % L.length;
  const roman = (n) => { let r = '', v = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; for (const [x, s] of v) while (n >= x) { r += s; n -= x; } return r; };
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
if (hasRealDOM && typeof window !== 'undefined') window.WyrdGen = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
