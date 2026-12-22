// ============================================================
// Generative Trait Engine v7  —  SINGLE SOURCE OF TRUTH
// Brand-agnostic: name your own collection in the website UI, or set
// the "name" field yourself when using this library directly.
//
// v3: eyes and mouths vary per-piece instead of being hardcoded.
// v4: head shape (round / boxed / open / split / cracked) and head color.
// v5: every trait has a rarity tag; pass a tier to bias generation.
// v6: backgrounds — rain, lightning, houses, cemetery, snow, beach.
// v7: SYNC RELEASE. This file is now the only place the engine lives.
//     The website (index.html) is built by inlining this file into
//     index.src.html at the ENGINE marker comments via build.js.
//     Merges the formerly HTML-only additions:
//       - backgrounds: abandoned_city, cave, desert, forest
//       - bodyColor:  ivory, moss, indigo, blood_red, mustard
//       - headColor:  ash, oxide, plum, deep_teal, crimson
//       - eyeColor:   violet, rose, gold, cyan, blood
//       - mouth:      none
// v8: TRAIT EXPANSION. Adds new options to every existing category — no
//     categories removed or renamed, no existing option's id/weight/rarity
//     changed.
//       - backgrounds: fog, swamp, static, eclipse
//       - body:        hoodie, tattered
//       - bodyColor:   teal, copper
//       - headShape:   dented, antenna
//       - headColor:   umber, amethyst
//       - eyeShape:    cyclops (single centered eye — its own positioning
//                      and idle/blink animation, see eyesMarkup)
//       - eyeColor:    silver, ember
//       - mouth:       fangs, zipper
//       - accessory:   scanlines, tears
//
// Usage:
//   Node:    const { generatePiece, generateBatch } = require('./generator.js');
//   Browser: load this file with a script tag -> window.ArtGen
// ============================================================

// ---------- seeded RNG (deterministic per index/seed) ----------
// ---------- live head movement (same eight moves in every generator) ----------
// One of: sway, nod, bobble(head), look_around, double_take, hop, tick_tock, shake, each with its own
// speed, size and timing from r (a separate seeded stream, so still art never changes). Every move is
// eased (spline) and unhurried: no snapping, no fast jitter.
// k scales distances, s scales angles (head-only compositions swing less). Returns { open, close };
// the same pair can wrap several layers (e.g. hair behind the body) and they move in step.
var LIVE_HEAD_MOVES = ['sway', 'nod', 'bobble', 'look_around', 'double_take', 'hop', 'tick_tock', 'shake'];
// avoid (optional): moves to skip; the next move in the list is used instead (no extra random draws)
function liveHeadMove(r, px, py, k, s, avoid) {
  k = k || 1; s = s || 1;
  var ki = Math.floor(r() * LIVE_HEAD_MOVES.length);
  for (var t = 0; avoid && t < LIVE_HEAD_MOVES.length && avoid.indexOf(LIVE_HEAD_MOVES[ki]) >= 0; t++) ki = (ki + 1) % LIVE_HEAD_MOVES.length;
  var kind = LIVE_HEAD_MOVES[ki], a = (2.5 + r() * 3.5) * s, ph = (r() * 3).toFixed(2);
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
  for (const p of pool) {
    if (r < p.weight) return p;
    r -= p.weight;
  }
  return pool[pool.length - 1];
}

// ---------- trait pools ----------
const TRAITS = {
  background: [
    { id: 'red',             weight: 18, fill: '#7a1f1f', pattern: 'none',           rarity: 'common' },
    { id: 'teal_cloud',      weight: 16, fill: '#3a9b8f', pattern: 'cloud',          rarity: 'uncommon' },
    { id: 'blue_cloud',      weight: 16, fill: '#5ba3d0', pattern: 'cloud',          rarity: 'uncommon' },
    { id: 'cream',           weight: 16, fill: '#e8e3d3', pattern: 'none',           rarity: 'common' },
    { id: 'starfield',       weight: 16, fill: '#0a0a0a', pattern: 'stars',          rarity: 'rare' },
    // starfield already exists (small scattered dots, confined to the top
    // 250px) — this is a genuinely different construction, not a recolor:
    // proper 4-point sparkle/star shapes spread across the FULL canvas, on
    // a flatter/darker matte black base than starfield's #0a0a0a.
    { id: 'matte_black_stars', weight: 12, fill: '#050505', pattern: 'matte_stars',  rarity: 'rare' },
    { id: 'rain',            weight: 14, fill: '#324f7c', pattern: 'rain',           rarity: 'uncommon' },
    { id: 'lightning',       weight: 10, fill: '#241f33', pattern: 'lightning',      rarity: 'rare' },
    { id: 'houses_dusk',     weight: 8,  fill: '#cf7a4a', pattern: 'houses',         rarity: 'uncommon' },
    { id: 'houses_twilight', weight: 8,  fill: '#56367a', pattern: 'houses',         rarity: 'uncommon' },
    { id: 'houses_night',    weight: 8,  fill: '#1f2740', pattern: 'houses',         rarity: 'uncommon' },
    { id: 'cemetery',        weight: 10, fill: '#465f50', pattern: 'cemetery',       rarity: 'rare' },
    { id: 'cemetery_black',  weight: 10, fill: '#0a0a0a', pattern: 'cemetery',       rarity: 'rare' },
    { id: 'snow',            weight: 14, fill: '#93b4d2', pattern: 'snow',           rarity: 'uncommon' },
    { id: 'beach',           weight: 14, fill: '#bfe3ec', pattern: 'beach',          rarity: 'uncommon' },
    { id: 'abandoned_city',  weight: 10, fill: '#686a48', pattern: 'abandoned_city', rarity: 'rare' },
    { id: 'cave',            weight: 10, fill: '#1c140f', pattern: 'cave',           rarity: 'rare' },
    { id: 'desert',          weight: 14, fill: '#e8b870', pattern: 'desert',         rarity: 'uncommon' },
    { id: 'forest',          weight: 14, fill: '#2e4034', pattern: 'forest',         rarity: 'uncommon' },
    { id: 'swamp',           weight: 10, fill: '#33402a', pattern: 'swamp',          rarity: 'rare' },
    { id: 'static',          weight: 10, fill: '#4a4a4a', pattern: 'static',         rarity: 'rare' },
    { id: 'eclipse',         weight: 8,  fill: '#0c0c14', pattern: 'eclipse',        rarity: 'rare' },
    // Rare already had a healthy COUNT of backgrounds (8) — the actual problem
    // was that every single one is gray/near-black. A 1/1 piece forced to
    // rare across every category had nowhere to go but gray, no matter how
    // many gray options existed. These stay dark (matching the collection's
    // tone) but pull from different color families than gray/black, so rare
    // pieces get genuine variety instead of just more of the same shade.
    { id: 'blood_moon',     weight: 10, fill: '#1a0505', pattern: 'blood_moon',     rarity: 'rare' },
    { id: 'toxic_haze',     weight: 10, fill: '#0d1a0a', pattern: 'toxic_haze',     rarity: 'rare' },
    { id: 'deep_ocean',     weight: 10, fill: '#04101f', pattern: 'deep_ocean',     rarity: 'rare' }
  ],
  body: [
    { id: 'suit',       weight: 25, rarity: 'common' },
    { id: 'turtleneck', weight: 25, rarity: 'common' },
    { id: 'tank_top',   weight: 25, rarity: 'common' },
    { id: 'robe',       weight: 25, rarity: 'uncommon' },
    { id: 'hoodie',     weight: 20, rarity: 'uncommon' },
    { id: 'tattered',   weight: 14, rarity: 'rare' },
    { id: 'armored',    weight: 16, rarity: 'rare' },
    { id: 'exosuit',    weight: 14, rarity: 'rare' }
  ],
  bodyColor: [
    { id: 'bone',      hex: '#ece0d8', weight: 26, rarity: 'common' },
    { id: 'charcoal',  hex: '#2b2b2e', weight: 20, rarity: 'common' },
    { id: 'rust',      hex: '#a85a35', weight: 18, rarity: 'uncommon' },
    { id: 'slate',     hex: '#46637f', weight: 18, rarity: 'uncommon' },
    { id: 'wine',      hex: '#5a2a3f', weight: 18, rarity: 'rare' },
    { id: 'ivory',     hex: '#f5f1e6', weight: 16, rarity: 'common' },
    { id: 'moss',      hex: '#4b6b28', weight: 14, rarity: 'uncommon' },
    { id: 'indigo',    hex: '#303d8a', weight: 14, rarity: 'uncommon' },
    { id: 'blood_red', hex: '#8a1f1f', weight: 12, rarity: 'rare' },
    { id: 'mustard',   hex: '#b8893a', weight: 10, rarity: 'rare' },
    { id: 'teal',      hex: '#2f6b66', weight: 12, rarity: 'uncommon' },
    { id: 'copper',    hex: '#a8632f', weight: 10, rarity: 'rare' },
    { id: 'black',     hex: '#0a0a0a', weight: 20, rarity: 'common' },
    // 1/1 pieces force every category to its rarest tier — 'black' being
    // common meant 1/1s could never actually land on it, since bodyColor
    // already has rare options (wine, blood_red, mustard, copper) and the
    // tier-fallback never reaches down to common when rare options exist.
    // A dedicated rare-tier black closes that gap without changing black's
    // own common availability for everyone else.
    { id: 'ninja_black', hex: '#0a0a0a', weight: 12, rarity: 'rare' }
  ],
  // v9.2 build: 'wide' draws the same body as a broad, squat bell (the 1/1 look). Rolled on its own seeded
  // stream, so adding it changed no other trait on any existing seed
  build: [
    { id: 'standard', weight: 65, rarity: 'common' },
    { id: 'wide',     weight: 35, rarity: 'uncommon' }
  ],
  size: [
    // v9.5: eyes drawn bigger (were 24 / 32 / 40) — small ones read as dots, spirals got lost
    { id: 'small',  weight: 34, eyeR: 30, glowR: [37, 43], rarity: 'common' },
    { id: 'medium', weight: 33, eyeR: 36, glowR: [43, 49], rarity: 'common' },
    { id: 'large',  weight: 33, eyeR: 42, glowR: [49, 55], rarity: 'uncommon' }
  ],
  headShape: [
    { id: 'round',   weight: 32, rarity: 'common' },
    { id: 'boxed',   weight: 18, rarity: 'common' },
    { id: 'monitor', weight: 18, rarity: 'uncommon' },
    { id: 'split',   weight: 16, rarity: 'rare' },
    { id: 'cracked', weight: 16, rarity: 'rare' },
    { id: 'vented',  weight: 18, rarity: 'uncommon' },
    { id: 'antenna', weight: 14, rarity: 'rare' }
  ],
  headColor: [
    { id: 'maroon',    hex: '#3a1518', weight: 18, rarity: 'uncommon' },
    { id: 'forest',    hex: '#142e1c', weight: 18, rarity: 'uncommon' },
    { id: 'midnight',  hex: '#11182e', weight: 18, rarity: 'rare' },
    { id: 'ash',       hex: '#332e2a', weight: 16, rarity: 'common' },
    { id: 'oxide',     hex: '#3a2418', weight: 14, rarity: 'uncommon' },
    { id: 'plum',      hex: '#2a1830', weight: 14, rarity: 'uncommon', retired: true }, // retired: swapped by fixHeadColor()
    { id: 'deep_teal', hex: '#0f2a28', weight: 12, rarity: 'rare' },
    { id: 'crimson',   hex: '#3a0a12', weight: 10, rarity: 'rare' },
    { id: 'umber',     hex: '#4a2c10', weight: 12, rarity: 'uncommon' },
    { id: 'amethyst',  hex: '#2e1a42', weight: 10, rarity: 'rare' },
    { id: 'deep_black', hex: '#0a0a0a', weight: 22, rarity: 'common' },
    // deep_black being common-only meant 1/1s (and any "Rare" character-type
    // generation) could never actually land on it — headColor already has
    // real rare options, so the tier-fallback never reaches down to common.
    // Same fix as radiant_glow/ninja_black: a rare-tier twin sharing the
    // identical hex and dark-background exclusion, so the color itself
    // stays reachable at rare tier without changing deep_black's own
    // common availability.
    { id: 'obsidian', hex: '#0a0a0a', weight: 10, rarity: 'rare' }
  ],
  eyeShape: [
    { id: 'round_glow',    weight: 30, rarity: 'common' },
    // round_glow being common-only meant 1/1s could never actually land on
    // it — eyeShape already has rare options, so the tier-fallback never
    // reaches down to common. Same fix as ninja_black: a rare-tier twin
    // sharing the identical rendering, so the look itself stays reachable
    // for 1/1 pieces without changing round_glow's own common availability.
    { id: 'radiant_glow',  weight: 10, rarity: 'rare' },
    { id: 'glitch',         weight: 25, rarity: 'uncommon' },
    { id: 'x_dead',        weight: 20, rarity: 'rare' },
    { id: 'cyclops',       weight: 14, rarity: 'rare' },
    // eyeShape had the thinnest rare ratio of any category (2 of 5) despite
    // being the most visually prominent trait on the whole piece — almost
    // certainly the single biggest driver of 1/1 pieces looking repetitive.
    // Both new shapes are genuinely new topology (not recolors of an
    // existing shape), same dark tone as the rest of the collection.
    { id: 'void_stare',    weight: 12, rarity: 'rare' },
    { id: 'jagged_slit',   weight: 10, rarity: 'rare' },
    { id: 'dot_eyes',      weight: 24, rarity: 'common' },
    { id: 'spiral',        weight: 16, rarity: 'uncommon' },
    // Same fix as radiant_glow/ninja_black/obsidian: spiral being uncommon
    // meant it could never reach rare-tier generation, since eyeShape
    // already has real rare options. A rare-tier twin sharing the identical
    // rendering keeps the look reachable at rare tier too.
    { id: 'void_spiral',   weight: 8,  rarity: 'rare' },
    { id: 'scan_line',     weight: 16, rarity: 'uncommon' },
    { id: 'bar_eyes',      weight: 16, rarity: 'uncommon' }
  ],
  eyeColor: [
    { id: 'green',   hex: '#5dff7a', weight: 25, rarity: 'common' },
    { id: 'white',   hex: '#ffffff', weight: 25, rarity: 'common' },
    { id: 'iceblue', hex: '#5cd2ff', weight: 20, rarity: 'uncommon' },
    { id: 'peach',   hex: '#ff9a5c', weight: 15, rarity: 'uncommon' },
    { id: 'amber',   hex: '#ffc233', weight: 15, rarity: 'rare' },
    { id: 'violet',  hex: '#a978ff', weight: 14, rarity: 'uncommon' },
    { id: 'rose',    hex: '#ff5fa8', weight: 12, rarity: 'uncommon' },
    { id: 'gold',    hex: '#ffe066', weight: 12, rarity: 'uncommon' },
    { id: 'cyan',    hex: '#7df9e8', weight: 10, rarity: 'rare' },
    { id: 'blood',   hex: '#ff4d4d', weight: 10, rarity: 'rare' },
    { id: 'silver',  hex: '#d8d8d8', weight: 12, rarity: 'uncommon' },
    { id: 'ember',   hex: '#ff7a3d', weight: 10, rarity: 'rare' }
  ],
  mouth: [
    { id: 'waveform', weight: 25, rarity: 'common' },
    { id: 'grin',     weight: 25, rarity: 'common' },
    { id: 'shout',    weight: 25, rarity: 'uncommon' },
    { id: 'stitched', weight: 25, rarity: 'rare' },
    { id: 'none',     weight: 12, rarity: 'rare' },
    { id: 'fangs',    weight: 16, rarity: 'rare' },
    { id: 'zipper',   weight: 12, rarity: 'rare' },
    { id: 'dot_row',       weight: 20, rarity: 'common' },
    { id: 'circuit_grid',  weight: 16, rarity: 'uncommon' }
  ],
  accessory: [
    { id: 'none',         weight: 60, rarity: 'common' },
    { id: 'scatter_dots', weight: 40, rarity: 'uncommon' },
    { id: 'scanlines',    weight: 24, rarity: 'uncommon' },
    { id: 'tears',        weight: 16, rarity: 'rare' },
    { id: 'ash_fall',     weight: 12, rarity: 'rare' }
  ]
};

// ---------- character-type (rarity tier) aware pick ----------
const TIER_FALLBACK = {
  common:   ['common', 'uncommon', 'rare'],
  uncommon: ['uncommon', 'rare', 'common'],
  rare:     ['rare', 'uncommon', 'common']
};
// v9.1: the ragged / plated bodies (tattered, armored, exosuit) were too rare to see outside 1/1s.
// The body is still rolled exactly as before; then, on its own seeded stream, about 1 in 5 plain-bodied
// pieces is swapped to one of them. Pieces that aren't swapped are unchanged, and no other trait moves.
function fixHeadColor(c, seed, index) {
  if (!c || !c.retired) return c;
  return weightedPick(mulberry32(((seed ?? 0) * 100003 + (index | 0) * 7 + 1453) >>> 0), TRAITS.headColor.filter(h => !h.retired && !BLACK_HEAD_COLORS.includes(h.id)));
}
// Split heads have a gap down the middle of the face, right where the mouth sits. Filled mouths
// (fangs, shout) float in that gap and blur into dark heads; line mouths cross it and still read as
// one mouth. So on split heads fangs / shout become a line mouth, on their own seeded roll.
const SPLIT_BLOCKED_MOUTHS = ['fangs', 'shout'];
const SPLIT_LINE_MOUTHS = ['grin', 'stitched', 'waveform', 'dot_row', 'circuit_grid'];
function fixSplitMouth(mouth, headShapeId, seed, index) {
  if (headShapeId !== 'split' || !mouth || !SPLIT_BLOCKED_MOUTHS.includes(mouth.id)) return mouth;
  return weightedPick(mulberry32(((seed ?? 0) * 100003 + (index | 0) * 7 + 1777) >>> 0), TRAITS.mouth.filter(m => SPLIT_LINE_MOUTHS.includes(m.id)));
}
function pickBuild(seed, index, lockIds) {
  const pool = lockIds && lockIds.length ? TRAITS.build.filter(b => lockIds.includes(b.id)) : TRAITS.build;
  return weightedPick(mulberry32(((seed ?? 0) * 100003 + (index | 0) * 7 + 733) >>> 0), pool.length ? pool : TRAITS.build);
}
const FEATURE_BODIES = ['tattered', 'armored', 'exosuit'];
function featureBody(body, seed, index) {
  if (!body || FEATURE_BODIES.includes(body.id)) return body;
  const r = mulberry32(((seed ?? 0) * 100003 + (index | 0) * 7 + 911) >>> 0);
  if (r() >= 0.22) return body;
  return weightedPick(r, TRAITS.body.filter(b => FEATURE_BODIES.includes(b.id)));
}
function pickByRarity(rng, pool, tier) {
  if (!tier || tier === 'any') return weightedPick(rng, pool);
  const order = TIER_FALLBACK[tier] || ['common', 'uncommon', 'rare'];
  for (const t of order) {
    const subset = pool.filter(p => p.rarity === t);
    if (subset.length) return weightedPick(rng, subset);
  }
  return weightedPick(rng, pool);
}

// Some multi-trait combinations clash visually for reasons that don't fit a
// single category pairing — each entry lists every trait that must match for
// the combo to be disallowed, plus exactly one key naming the trait that
// actually gets re-rolled when the rest line up. Originally just an
// eyeShape+mouth check (cyclops' single centered eye reads oddly under
// 'shout'); generalized to also cover combos involving headShape/eyeColor,
// and now accessory too — same shape of problem (a trait that reads fine on
// its own clashes with a specific other trait), no reason to keep it
// mouth-only.
// Black headColor + black bodyColor together is reserved for 1/1 pieces —
// this is a genuinely different kind of rule from everything in
// DISALLOWED_COMBOS below: it depends on isOneOfOne status, which that
// system has no concept of (it only ever compares already-known trait
// ids against each other). Handled as a dedicated check in the composer
// instead of forcing the shared reroll system to understand a condition
// none of its other rules need.
const BLACK_HEAD_COLORS = ['deep_black', 'obsidian'];
const BLACK_BODY_COLORS = ['black', 'ninja_black'];
// Same dark-background set already used for deep_black/obsidian's own
// contrast protection — reused here rather than redefined, since the
// same "everything reads as one indistinct black shape" risk applies.
const DARK_BACKGROUNDS_FOR_BLACK_COMBO = ['starfield', 'cemetery_black', 'blood_moon', 'eclipse', 'deep_ocean', 'toxic_haze', 'cave', 'lightning', 'houses_night', 'matte_black_stars'];

// 'static' is excluded from 1/1 pieces specifically — same kind of rule as
// the black-combo check above (depends on isOneOfOne status, not on other
// trait ids), so it gets the same dedicated-check treatment rather than
// living in DISALLOWED_COMBOS.
const ONE_OF_ONE_EXCLUDED_BACKGROUNDS = ['static'];

const DISALLOWED_COMBOS = [
  { eyeShape: 'cyclops', mouth: 'shout' },
  // 'split' head's center gap sits exactly where a centered eye/mouth would
  // go — violet's eye-glow doesn't read well against the gap's exposed
  // background there, and fangs sitting right on the gap looks disconnected.
  { headShape: 'split', eyeColor: 'violet', mouth: 'fangs' },
  // 'monitor'/'vented' are a horizontal-box silhouette 10px shorter than
  // every other headShape (halfH=118 vs the standard ry=128 bottom edge).
  // mouthMarkup now compensates for that shift so 'shout' no longer visually
  // overlaps the head/neck boundary there — but even with correct clearance,
  // 'shout' is the tallest mouth and sits closest to the edge of any mouth
  // trait, reading as visually cramped against these two shapes specifically
  // in a way the other mouths don't. Simpler to just not pair them.
  { headShape: 'monitor', mouth: 'shout' },
  { headShape: 'vented', mouth: 'shout' },
  // 'tears' is sized for the standard two-eye layout at small/medium scale —
  // at 'large' the eyes (and the head itself) are big enough that the tear
  // reads as too small/oddly placed relative to everything else on the face,
  // regardless of eyeShape. Simpler to not pair them than to make tears
  // itself size-aware for one specific trait.
  { accessory: 'tears', size: 'large' },
  // 'split' head's center gap sits right where a two-eye tear's inner edge
  // would normally read against solid head color — against the gap's
  // exposed background instead, it looks disconnected from the face rather
  // than like it's dripping from an eye.
  { accessory: 'tears', headShape: 'split' },
  // 'deep_black' (#0a0a0a) is an exact or near-exact match for these 9
  // backgrounds specifically (computed actual luminance — there's a clear
  // gap in the data between these 9, all under luminance 40, and everything
  // else, which starts at 57+) — the same class of invisible-head problem
  // that got 'onyx' removed entirely last time. Rerolling to a different
  // headColor instead of removing deep_black again keeps a true-black
  // option available for every OTHER background, where it's fine.
  { headColor: 'deep_black', background: 'starfield' },
  { headColor: 'deep_black', background: 'matte_black_stars' },
  { headColor: 'deep_black', background: 'cemetery_black' },
  { headColor: 'deep_black', background: 'blood_moon' },
  { headColor: 'deep_black', background: 'eclipse' },
  { headColor: 'deep_black', background: 'deep_ocean' },
  { headColor: 'deep_black', background: 'toxic_haze' },
  { headColor: 'deep_black', background: 'cave' },
  { headColor: 'deep_black', background: 'lightning' },
  { headColor: 'deep_black', background: 'houses_night' },
  // obsidian shares deep_black's exact hex, so it needs the identical
  // dark-background exclusion — same invisibility risk, same fix.
  { headColor: 'obsidian', background: 'starfield' },
  { headColor: 'obsidian', background: 'matte_black_stars' },
  { headColor: 'obsidian', background: 'cemetery_black' },
  { headColor: 'obsidian', background: 'blood_moon' },
  { headColor: 'obsidian', background: 'eclipse' },
  { headColor: 'obsidian', background: 'deep_ocean' },
  { headColor: 'obsidian', background: 'toxic_haze' },
  { headColor: 'obsidian', background: 'cave' },
  { headColor: 'obsidian', background: 'lightning' },
  { headColor: 'obsidian', background: 'houses_night' },
  // 'dot_eyes' (small solid dots) reads as too insignificant/glitch-looking
  // at small or medium head size — restricted to 'large' only, where the
  // proportions actually work. Both non-large sizes disallowed rather than
  // trying to scale the dot with size, since the whole point is that it
  // only looks deliberate at the larger scale.
  { eyeShape: 'dot_eyes', size: 'small' },
  { eyeShape: 'dot_eyes', size: 'medium' }
];
function rerollTraitIfClashing(rng, traitsSoFar, targetKey, currentTrait, pool, tier) {
  // A single pass isn't enough: fixing one combo's re-roll can land on a
  // value that matches a DIFFERENT combo (confirmed — a split+violet+fangs
  // re-roll landed on 'shout', which is itself disallowed with cyclops, and
  // returning immediately after the first fix never re-checked it). Loop
  // until no combo matches the current value, or give up after a few tries
  // (the rule list is short, so this converges in 1-2 passes in practice).
  for (let attempt = 0; attempt < 5; attempt++) {
    const matched = DISALLOWED_COMBOS.find(combo =>
      Object.prototype.hasOwnProperty.call(combo, targetKey) &&
      Object.entries(combo).every(([key, val]) => key === targetKey ? currentTrait.id === val : traitsSoFar[key] === val)
    );
    if (!matched) break;
    const alt = pool.filter(t => t.id !== matched[targetKey]);
    if (!alt.length) break;
    currentTrait = pickByRarity(rng, alt, tier);
  }
  return currentTrait;
}

// ---------- color helper ----------
function shade(hex, percent) {
  const num = parseInt(hex.slice(1), 16);
  let r = (num >> 16) & 0xff, g = (num >> 8) & 0xff, b = num & 0xff;
  const t = percent < 0 ? 0 : 255, p = Math.abs(percent) / 100;
  r = Math.round((t - r) * p) + r;
  g = Math.round((t - g) * p) + g;
  b = Math.round((t - b) * p) + b;
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

function hexToRgbArr(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}
function colorDistance(hexA, hexB) {
  const [r1, g1, b1] = hexToRgbArr(hexA);
  const [r2, g2, b2] = hexToRgbArr(hexB);
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}
function luma(hex) {
  const [r, g, b] = hexToRgbArr(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
// Some bodyColor/headColor + background fill pairs are close enough in RGB
// space to nearly disappear into each other (two are literally identical:
// onyx headColor vs starfield/cemetery_black backgrounds). Rather than
// chasing individual bad pairs — fragile, and breaks again every time a
// color is added — bodyMarkup/headMarkup check distance against the chosen
// background at generation time and only add a thin contrast outline when
// the shape's own fill is genuinely too close to call. Pieces with normal
// contrast are completely unaffected — this is NOT a universal outline.

// Real silhouette edge at a given y, solved from the suit/armored/exosuit
// shared quadratic bezier (P0=(282,360), control=(200,365), P1=(195,580);
// mirrored for the right side). Shared here rather than redefined per body
// shape — it was originally scoped inline just inside 'armored', which is
// exactly why 'exosuit' never got the same fix and repeated the identical
// bug (its bands used flat guessed x-coordinates that landed up to 17px
// outside the real edge, a visible line poking past the silhouette at the
// widest offender). One shared function means any body shape that needs
// this can't independently forget to use it correctly.
function bodyEdgeX(y) {
  const a = 210, b = 10, c = 360 - y;
  const t = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
  return (1 - t) * (1 - t) * 282 + 2 * (1 - t) * t * 200 + t * t * 195;
}

// ---------- body shape paths (skin/garment) ----------
function bodyMarkup(bodyId, colorHex, bgFill) {
  // Outline only when bodyColor is genuinely too close to the chosen
  // background (e.g. bone #ece0d8 vs cream background #e8e3d3 — distance 7,
  // nearly invisible) — most combos already contrast fine and stay flat,
  // exactly as before. Direction depends on the fill's own luminance
  // (lighten dark colors, darken light ones), since bodyColor spans both.
  // For SEVERE cases (distance < 15 — including literal duplicates) a
  // stroke alone isn't enough: the fill itself stays invisible against the
  // background, leaving only a thin outline — a hollow wireframe instead of
  // a solid shape. Shift the fill itself there, not just the edge; every
  // shaded/secondary tone derives from this adjusted base so they stay
  // coherent with whatever the body ends up actually being colored.
  const dist = colorDistance(colorHex, bgFill);
  const lowContrast = dist < 40;
  const baseHex = dist < 15 ? (luma(colorHex) > 128 ? shade(colorHex, -55) : shade(colorHex, 55)) : colorHex;
  const strokeAttr = lowContrast ? ` stroke="${luma(baseHex) > 128 ? shade(baseHex, -40) : shade(baseHex, 40)}" stroke-width="2"` : '';
  switch (bodyId) {
    case 'suit':
      return `<rect x="284" y="315" width="32" height="35" fill="#0a0a0a"/><path d="M 282 335 L 282 360 Q 200 365 195 580 L 405 580 Q 400 365 318 360 L 318 335 Z" fill="${baseHex}"${strokeAttr}/>`;
    case 'turtleneck':
      return `<rect x="284" y="315" width="32" height="35" fill="#0a0a0a"/><path d="M 280 327 L 280 360 Q 208 365 205 580 L 395 580 Q 392 365 320 360 L 320 327 Z" fill="${baseHex}"${strokeAttr}/>`;
    case 'tank_top':
      return `<rect x="284" y="315" width="32" height="35" fill="#0a0a0a"/><path d="M 282 335 L 282 360 Q 205 365 200 580 L 400 580 Q 395 365 318 360 L 318 335 Z" fill="${shade(baseHex, 35)}"${strokeAttr}/><path d="M 285 335 L 285 370 Q 222 375 218 580 L 382 580 Q 378 375 315 370 L 315 335 Z" fill="${shade(baseHex, -15)}"/>`;
    case 'robe':
      return `<rect x="284" y="315" width="32" height="35" fill="#0a0a0a"/><path d="M 278 335 L 278 360 Q 185 390 182 580 L 418 580 Q 415 390 322 360 L 322 335 Z" fill="${baseHex}"${strokeAttr}/>`;
    case 'hoodie':
      // Collar height matters because head shapes have different bottom
      // edges (round/boxed/etc end at y=343; monitor/vented end at y=333,
      // 10px higher) — whatever isn't covered by the head shows. The old
      // collar was ~54px tall, so that 10px difference meant monitor/vented
      // exposed a disproportionately large, disconnected-looking chunk of it.
      // Smaller collar (~21px) keeps the same 10px difference proportionally
      // minor regardless of which head shape it pairs with.
      return `<rect x="284" y="315" width="32" height="35" fill="#0a0a0a"/><path d="M 280 327 L 280 360 Q 208 365 205 580 L 395 580 Q 392 365 320 360 L 320 327 Z" fill="${baseHex}"${strokeAttr}/><path d="M 258 328 Q 300 346 342 328 L 342 340 Q 300 358 258 340 Z" fill="${shade(baseHex, -25)}"/>`;
    case 'tattered':
      return `<rect x="284" y="315" width="32" height="35" fill="#0a0a0a"/><path d="M 282 335 L 282 360 Q 200 365 195 580 L 215 565 L 235 580 L 255 562 L 275 580 L 300 560 L 325 580 L 345 562 L 365 580 L 385 565 L 405 580 Q 400 365 318 360 L 318 335 Z" fill="${baseHex}"${strokeAttr}/>`;
    case 'armored': {
      // Same suit-style silhouette, divided into panels by seam lines with
      // rivets at the corners — all derived from baseHex so the
      // severe-contrast fix (when active) still carries through
      // consistently into the panel/rivet tones.
      const panelLine = shade(baseHex, -30);
      const rivetColor = shade(baseHex, -45);

      // Real silhouette edge computed via the shared bodyEdgeX() helper —
      // used to guess this with a flat "200 + (y-360)*0.05" linear taper,
      // which is far shallower than how fast the real curve narrows right
      // below the neck — at y=410 that put the seam's start ~20px outside
      // the actual body edge, a visible line poking past the silhouette.
      const seamInset = 12; // safety margin inside the real edge, same spirit as topPlate's 8px inset
      const seams = [410, 470, 530].map(py => {
        const left = bodyEdgeX(py) + seamInset;
        const right = 600 - left; // silhouette is symmetric about cx=300
        return `<path d="M ${left.toFixed(1)} ${py} Q 300 ${py + 4} ${right.toFixed(1)} ${py}" fill="none" stroke="${panelLine}" stroke-width="3" opacity="0.6"/>`;
      }).join('');

      const rivets = [[230, 410], [370, 410], [215, 470], [385, 470], [205, 530], [395, 530]].map(([rx, ry]) =>
        `<circle cx="${rx}" cy="${ry}" r="3" fill="${rivetColor}" opacity="0.7"/>`
      ).join('');
      // Was followed by a semi-transparent trapezoid "topPlate" highlight
      // right at the collar (flaring from 60px to 136px wide between
      // y=365-405) — even at 25% opacity, its own distinct shape and
      // lighter tone read as a separate extra element sitting on top of
      // the body rather than a natural part of it. The seams + rivets
      // alone already read clearly as plated armor; removed rather than
      // trying to blend it in further.
      return `<rect x="284" y="315" width="32" height="35" fill="#0a0a0a"/><path d="M 282 335 L 282 360 Q 200 365 195 580 L 405 580 Q 400 365 318 360 L 318 335 Z" fill="${baseHex}"${strokeAttr}/>${seams}${rivets}`;
    }
    case 'exosuit': {
      // Thicker, more mechanical-reading bands than armored's thin seam
      // lines, plus visible joint studs — a heavier, more overtly robotic
      // silhouette rather than armored's plated-suit look. Bands/studs now
      // computed against the real curve (same bodyEdgeX() helper armored
      // uses) instead of fixed guessed coordinates — the guesses put the
      // top band's start ~17px outside the actual silhouette, a visible
      // stray line poking past the body's left edge.
      const jointColor = shade(baseHex, -35);
      const bandInset = 12, bandHalfHeight = 4.5;
      const bands = [410, 470, 530].map(py => {
        // The real curve edge shifts slightly across the band's own 9px
        // height (narrowest at the top, since the silhouette narrows
        // toward the neck as y decreases) — computing at the band's
        // vertical center underestimated the required inset by up to 2px
        // at the top-left corner. Using the top (py-bandHalfHeight, the
        // most restrictive point in the band's span) instead.
        const left = bodyEdgeX(py - bandHalfHeight) + bandInset;
        const right = 600 - left;
        return `<rect x="${left.toFixed(1)}" y="${py - bandHalfHeight}" width="${(right - left).toFixed(1)}" height="9" fill="${jointColor}"/>`;
      }).join('');
      const studs = [410, 474].map(py => {
        const left = bodyEdgeX(py - bandHalfHeight) + bandInset + 25;
        const right = 600 - left;
        return `<circle cx="${left.toFixed(1)}" cy="${py + 4}" r="6" fill="${jointColor}"/><circle cx="${right.toFixed(1)}" cy="${py + 4}" r="6" fill="${jointColor}"/>`;
      }).join('');
      return `<rect x="284" y="315" width="32" height="35" fill="#0a0a0a"/><path d="M 282 335 L 282 360 Q 200 365 195 580 L 405 580 Q 400 365 318 360 L 318 335 Z" fill="${baseHex}"${strokeAttr}/>${bands}${studs}`;
    }
    default:
      return '';
  }
}

// ---------- head shape + color ----------
function headMarkup(shapeId, colorHex, rng, bgFill) {
  const cx = 300, cy = 215, rx = 118, ry = 128;
  // headColor is always a dark hex, and a few backgrounds are equally dark
  // — 'onyx' (#0a0a0a) used to be an exact match for 'starfield'/
  // 'cemetery_black' (also #0a0a0a), forcing a lightened substitute that
  // looked washed-out rather than the intended dark tone; removed rather
  // than kept correcting for it. Other headColor/background pairs can still
  // land close enough to need the same treatment, so the logic stays.
  // For SEVERE cases (distance < 15) a
  // stroke alone isn't enough: the fill itself stays invisible against the
  // background, leaving only a thin outline visible — a hollow wireframe
  // instead of a solid head. The fill itself shifts there, not just the
  // edge; lightened since headColor is always dark, so it still reads
  // against dark backgrounds. Most combos already contrast fine and stay flat.
  const dist = colorDistance(colorHex, bgFill);
  const lowContrast = dist < 40;
  const baseHex = dist < 15 ? shade(colorHex, 55) : colorHex;
  const strokeAttr = lowContrast ? ` stroke="${shade(baseHex, 35)}" stroke-width="2"` : '';
  switch (shapeId) {
    case 'boxed':
      return `<rect x="${cx - rx}" y="${cy - ry}" width="${rx * 2}" height="${ry * 2}" rx="22" fill="${baseHex}"${strokeAttr}/>`;
    case 'monitor': {
      // horizontal-box look: wider than tall, unlike every other headShape
      // (which are taller-than-wide or square) — reads as a CRT/screen head.
      const halfW = 145, halfH = 118, rxCorner = 20;
      return `<rect x="${cx - halfW}" y="${cy - halfH}" width="${halfW * 2}" height="${halfH * 2}" rx="${rxCorner}" fill="${baseHex}"${strokeAttr}/>`;
    }
    case 'split': {
      // The two halves are each shifted AWAY from center, leaving a real
      // 28px gap with nothing drawn there — since body (including the black
      // neck rect) is drawn before the head, that gap exposed the neck rect
      // and raw background straight through the middle of the face. A full
      // ellipse drawn first, filled with the actual background color, covers
      // exactly that gap (the two halves cover everything else identically
      // to before) — reads as a genuine hole through to the background
      // instead of exposing the neck/body construction underneath.
      const gap = 18; // 14 originally; +4 per side because the print outline now eats into the gap
      // no plug here: composeFreqo clips the neck/body out of the gap instead, so nothing shows
      // through and no outline bridges the split
      // contrast stroke only on the outer curves, not down the straight inner edges (that read as a stray line in the neck)
      const L = `M ${cx} ${cy - ry} A ${rx} ${ry} 0 0 0 ${cx} ${cy + ry}`, R = `M ${cx} ${cy - ry} A ${rx} ${ry} 0 0 1 ${cx} ${cy + ry}`;
      const edge = strokeAttr ? `<path d="${L}" fill="none"${strokeAttr} transform="translate(-${gap},0)"/><path d="${R}" fill="none"${strokeAttr} transform="translate(${gap},0)"/>` : '';
      return `<g data-split="1"><path d="${L} Z" fill="${baseHex}" transform="translate(-${gap},0)"/><path d="${R} Z" fill="${baseHex}" transform="translate(${gap},0)"/>${edge}</g>`;
    }
    case 'cracked': {
      const topY = cy - ry, stopY = cy - 60;
      const pts = [[cx, topY]];
      const steps = 3;
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const y = topY + t * (stopY - topY);
        const x = cx + Math.round((rng() - 0.5) * 50);
        pts.push([x, y]);
      }
      pts.push([cx + Math.round((rng() - 0.5) * 20), stopY]);
      const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ');
      const chinX = cx + Math.round((rng() - 0.5) * 40);
      const dChin = `M ${chinX - 10} ${cy + ry - 8} L ${chinX} ${cy + ry} L ${chinX + 10} ${cy + ry - 8}`;
      let chips = '';
      for (let i = 0; i < 3; i++) {
        const side = rng() < 0.5 ? -1 : 1;
        const px = cx + side * (40 + Math.round(rng() * 50));
        const py = topY + Math.round(rng() * (stopY - topY));
        chips += `<circle cx="${px}" cy="${py}" r="3" fill="#ffffff" opacity="0.4"/>`;
      }
      return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${baseHex}"${strokeAttr}/><path d="${d}" fill="none" stroke="#ffffff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" opacity="0.85"/><path d="${dChin}" fill="none" stroke="#ffffff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" opacity="0.7"/>${chips}`;
    }
    case 'antenna': {
      const rodTopY = cy - ry - 38;
      return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${baseHex}"${strokeAttr}/><g data-ant="1"><line x1="${cx}" y1="${cy - ry}" x2="${cx}" y2="${rodTopY}" stroke="${baseHex}" stroke-width="6" stroke-linecap="round"/><circle cx="${cx}" cy="${rodTopY}" r="9" fill="${baseHex}"${strokeAttr}/></g>`;
    }
    case 'vented': {
      // same horizontal-box footprint as 'monitor', plus a grille of thin
      // horizontal vent lines near the top — CRT/speaker-grille detail.
      const halfW = 145, halfH = 118, rxCorner = 20;
      const ventColor = shade(baseHex, -25);
      let vents = '';
      for (let i = 0; i < 4; i++) {
        const y = cy - 95 + i * 11;
        vents += `<rect x="${cx - 110}" y="${y}" width="220" height="4" rx="2" fill="${ventColor}" opacity="0.6"/>`;
      }
      return `<rect x="${cx - halfW}" y="${cy - halfH}" width="${halfW * 2}" height="${halfH * 2}" rx="${rxCorner}" fill="${baseHex}"${strokeAttr}/>${vents}`;
    }
    case 'round':
    default:
      return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${baseHex}"${strokeAttr}/>`;
  }
}

// ---------- eyes ----------
// opts: { animate, rng, headColor }  — animate adds inline SMIL (inscription-safe,
// no JS/CSS). Timing is seeded off rng so no two pieces move in sync. When animate
// is false the output is byte-identical to the original static markup.
function eyesMarkup(shapeId, colorHex, eyeR, glowR, opts) {
  const cxL = 249, cxR = 351;
  // The eye row normally sits a bit above the head's vertical center (200,
  // vs the head's own center at 215) to leave room for a mouth below it. With
  // no mouth, that empty space below makes the eye(s) look too high/off-
  // balance — recenter on the head's actual middle instead.
  const noMouth = !!(opts && opts.noMouth);
  const cy = noMouth ? 215 : 200;
  const animate = opts && opts.animate;
  const rng = (opts && opts.rng) || null;
  const headColor = (opts && opts.headColor) || '#0a0a0a';

  // seeded helper: value in [lo, hi], or 0.5 mid when no rng (keeps determinism testable)
  const rnd = (lo, hi) => lo + ((rng ? rng() : 0.5) * (hi - lo));
  const f2 = n => Number(n).toFixed(2);
  // both eyes close together, whatever the piece
  let lidAt = null;
  const lids = (art, x, y, reach, r, ph) => { if (lidAt === null) lidAt = (+ph) / 4; return lidPose(0, lidAt, art) + lidPose(0.5, lidAt, lidHalf(art, [[x, y, reach]])) + lidPose(1, lidAt, lidShut(x, y, r, colorHex, Math.max(3.5, eyeR * 0.2))); };

  let body;

  if (shapeId === 'round_glow' || shapeId === 'radiant_glow') {
    body = [cxL, cxR].map(cx => {
      let glowAnim = '', bph = 0;
      if (animate) {
        // breathing pulse: the two glow rings swell/fade. Per-eye phase offset so
        // the pair doesn't pulse in lockstep.
        const dur = f2(rnd(2.6, 4.2));
        const phase = f2(rnd(0, 1.5));
        glowAnim = `<animate attributeName="opacity" values="0.15;0.32;0.15" dur="${dur}s" begin="-${phase}s" repeatCount="indefinite"/>`;
        rnd(); bph = rnd(0, 4); // (draw kept)
      }
      const outerAnim = animate ? glowAnim : '';
      const innerAnim = animate ? glowAnim.replace('0.15;0.32;0.15', '0.25;0.45;0.25') : '';
      const eyeball = `<circle cx="${cx}" cy="${cy}" r="${eyeR}" fill="${colorHex}"/><circle cx="${cx}" cy="${cy}" r="${Math.round(eyeR * 0.3)}" fill="#0a0a0a"/>`;
      const art = `<circle cx="${cx}" cy="${cy}" r="${glowR[1]}" fill="${colorHex}" opacity="0.15">${outerAnim}</circle>`
           + `<circle cx="${cx}" cy="${cy}" r="${glowR[0]}" fill="${colorHex}" opacity="0.25">${innerAnim}</circle>`
           + eyeball;
      return animate ? lids(art, cx, cy, glowR[1] + 2, eyeR, bph) : art;
    }).join('');
  }
  else if (shapeId === 'glitch') {
    // a stack of horizontal scan bars instead of a literal eye, each with a
    // faint red/cyan chromatic-aberration ghost offset to either side — the
    // classic glitch-image look. Stagger pattern is fixed (not seeded) so it
    // reads consistently across pieces, varied only by eyeColor/headColor/size.
    const offsets = [-6, 8, -3, 5];
    body = [cxL, cxR].map(cx => {
      const barH = Math.max(5, Math.round(eyeR * 0.32));
      const barW = Math.round(eyeR * 1.7);
      let bars = '';
      offsets.forEach((off, i) => {
        const y = cy - (offsets.length - 1) * barH / 2 + i * barH;
        const x = cx - barW / 2 + off;
        bars += `<rect x="${(x - 3).toFixed(1)}" y="${(y - barH / 2).toFixed(1)}" width="${barW}" height="${Math.max(2, barH - 1)}" fill="#ff3b3b" opacity="0.3"/>`;
        bars += `<rect x="${(x + 3).toFixed(1)}" y="${(y - barH / 2).toFixed(1)}" width="${barW}" height="${Math.max(2, barH - 1)}" fill="#3bdfff" opacity="0.3"/>`;
        bars += `<rect x="${x.toFixed(1)}" y="${(y - barH / 2).toFixed(1)}" width="${barW}" height="${Math.max(2, barH - 1)}" fill="${colorHex}"/>`;
      });
      let jitter = '';
      if (animate) {
        // signal jitter: holds still, then a quick sideways jump-and-settle —
        // distinctly different motion from a smooth pulse/dilate, reads as
        // a dropped frame rather than breathing.
        const dur = f2(rnd(2.5, 4.5));
        const phase = f2(rnd(0, 2));
        jitter = `<animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;0 0;7 0;-5 0;2 0;0 0;0 0" keyTimes="0;0.55;0.58;0.61;0.64;0.67;1" dur="${dur}s" begin="-${phase}s" repeatCount="indefinite"/>`;
      }
      return `<g>${jitter}${bars}</g>`;
    }).join('');
  }
  else if (shapeId === 'cyclops') {
    // single dominant eye, centered. Previously nudged DOWN 8px to clear the
    // 'open' headShape's top notch — that shape no longer exists (replaced
    // by monitor/vented), so that's reverted. Instead nudged UP 10px and
    // scaled down slightly (1.5x -> 1.3x), because at medium/large sizes the
    // eye's bottom edge was crowding or literally overlapping the 'shout'
    // mouth (the tallest mouth shape, reaching up to y=261) — confirmed
    // overlap of 7px at 'large'. This keeps 19-40px of clearance from shout
    // (and therefore every other, shorter mouth) at every size, while still
    // leaving 136px+ of margin above any current headShape's top edge.
    const cx = 300;
    const eyeCy = noMouth ? cy : cy - 10;
    const bigR = Math.round(eyeR * 1.3);
    const bigGlow = glowR;
    let glowAnim = '', bph = 0;
    if (animate) {
      const dur = f2(rnd(2.6, 4.2));
      glowAnim = `<animate attributeName="opacity" values="0.15;0.32;0.15" dur="${dur}s" repeatCount="indefinite"/>`;
      rnd(); bph = rnd(0, 4); // (draw kept)
    }
    const innerAnim = animate ? glowAnim.replace('0.15;0.32;0.15', '0.25;0.45;0.25') : '';
    const eyeball = `<circle cx="${cx}" cy="${eyeCy}" r="${bigR}" fill="${colorHex}"/><circle cx="${cx}" cy="${eyeCy}" r="${Math.round(bigR * 0.3)}" fill="#0a0a0a"/>`;
    body = `<circle cx="${cx}" cy="${eyeCy}" r="${bigGlow[1]}" fill="${colorHex}" opacity="0.15">${animate ? glowAnim : ''}</circle>`
         + `<circle cx="${cx}" cy="${eyeCy}" r="${bigGlow[0]}" fill="${colorHex}" opacity="0.25">${innerAnim}</circle>`
         + eyeball;
    if (animate) body = lids(body, cx, eyeCy, Math.max(bigR, bigGlow[1]) + 2, bigR, bph);
  }
  else if (shapeId === 'x_dead') {
    const w = Math.round(eyeR * 0.8), sw = Math.round(eyeR * 0.32);
    // animated: both Xs blink together, now and then
    // (same number of seeded draws as before, so every other animation on the piece keeps its timing)
    let blinkAt = 0;
    body = [cxL, cxR].map((cx, k) => {
      const xs = `<line x1="${cx - w}" y1="${cy - w}" x2="${cx + w}" y2="${cy + w}" stroke="${colorHex}" stroke-width="${sw}" stroke-linecap="round"/>`
           + `<line x1="${cx + w}" y1="${cy - w}" x2="${cx - w}" y2="${cy + w}" stroke="${colorHex}" stroke-width="${sw}" stroke-linecap="round"/>`;
      if (!animate) return `<g opacity="1">${xs}</g>`;
      rnd(); const ph = rnd(0, 3);
      if (!k) blinkAt = ph / 3 * 4;
      return lids(xs, cx, cy, w + sw, eyeR, blinkAt);
    }).join('');
  }
  else if (shapeId === 'void_stare') {
    // Inverse of round_glow: solid black voids with just a thin colored rim
    // catching the light, instead of a filled glowing eye. Same two-eye
    // layout/positioning as every non-cyclops shape, genuinely different
    // read (absence instead of light).
    body = [cxL, cxR].map(cx => {
      let pulse = '';
      if (animate) {
        const dur = f2(rnd(3, 5));
        const phase = f2(rnd(0, 2));
        pulse = `<animate attributeName="opacity" values="0.5;0.95;0.5" dur="${dur}s" begin="-${phase}s" repeatCount="indefinite"/>`;
      }
      return `<circle cx="${cx}" cy="${cy}" r="${eyeR}" fill="#050505"/>`
           + `<circle cx="${cx}" cy="${cy}" r="${eyeR}" fill="none" stroke="${colorHex}" stroke-width="2.5" opacity="0.8">${pulse}</circle>`;
    }).join('');
  }
  else if (shapeId === 'jagged_slit') {
    // an angular lightning-bolt-shaped slit, distinct topology from every
    // other shape (circles, ellipses, bars, an X, a single dot) —
    // sharp/aggressive rather than round or soft.
    const w = eyeR;
    body = [cxL, cxR].map(cx => {
      let flicker = '';
      if (animate) {
        const dur = f2(rnd(2, 3.5));
        const phase = f2(rnd(0, 2));
        flicker = `<animate attributeName="opacity" values="1;1;0.3;1" keyTimes="0;0.7;0.76;0.82" dur="${dur}s" begin="-${phase}s" repeatCount="indefinite"/>`;
      }
      const d = `M ${cx - w} ${cy + w * 0.3} L ${cx - w * 0.3} ${cy - w * 0.4} L ${cx + w * 0.1} ${cy + w * 0.2} L ${cx + w} ${cy - w * 0.3}`;
      return `<path d="${d}" fill="none" stroke="${colorHex}" stroke-width="${Math.round(eyeR * 0.32)}" stroke-linecap="round" stroke-linejoin="round">${flicker}</path>`;
    }).join('');
  }
  else if (shapeId === 'dot_eyes') {
    // simple small solid dots — minimal, blank stare, deliberately the
    // plainest shape in the whole set (a common-tier anchor, not another
    // elaborate design).
    const r = Math.round(eyeR * 0.35);
    body = [cxL, cxR].map(cx => {
      const dot = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${colorHex}"/>`;
      if (!animate) return dot;
      rnd(); const ph = rnd(0, 3); // (draws kept)
      return lids(dot, cx, cy, r + 2, r * 1.3, ph / 3 * 4);
    }).join('');
  }
  else if (shapeId === 'spiral' || shapeId === 'void_spiral') {
    // hypnotic swirl, traced as a spiral path rather than filled — the only
    // shape in the set built from a mathematically generated curve instead
    // of primitive circles/rects/lines.
    body = [cxL, cxR].map(cx => {
      let spin = '';
      if (animate) {
        const dur = f2(rnd(3, 6));
        spin = `<animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="${dur}s" repeatCount="indefinite"/>`;
      }
      let path = `M ${cx} ${cy}`;
      const turns = 2.5, steps = 24;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps, ang = t * turns * Math.PI * 2, r = t * eyeR;
        path += ` L ${(cx + Math.cos(ang) * r).toFixed(1)} ${(cy + Math.sin(ang) * r).toFixed(1)}`;
      }
      return `<g>${spin}<path d="${path}" fill="none" stroke="${colorHex}" stroke-width="2.5" stroke-linecap="round"/></g>`;
    }).join('');
  }
  else if (shapeId === 'scan_line') {
    // a thin horizontal glowing bar per eye — simplest possible
    // "eye" reduced to a single scan indicator, distinct from glitch's
    // multi-bar stack.
    body = [cxL, cxR].map(cx => {
      let sweep = '';
      if (animate) {
        const dur = f2(rnd(2, 3.5));
        sweep = `<animate attributeName="opacity" values="0.6;1;0.6" dur="${dur}s" repeatCount="indefinite"/>`;
      }
      return `<rect x="${cx - eyeR}" y="${cy - 3}" width="${eyeR * 2}" height="6" rx="3" fill="${colorHex}">${sweep}</rect>`;
    }).join('');
  }
  else {
    // bar_eyes: two short vertical bars per eye position (an "II" look) —
    // the only shape built from paired parallel bars rather than a single
    // unified form per eye.
    const barW = Math.round(eyeR * 0.22), barH = Math.round(eyeR * 0.9), gap = Math.round(eyeR * 0.35);
    body = [cxL, cxR].map(cx => {
      let flicker = '';
      if (animate) {
        const dur = f2(rnd(3, 5));
        const phase = f2(rnd(0, 2));
        flicker = `<animate attributeName="opacity" values="1;1;0.2;1" keyTimes="0;0.85;0.9;1" dur="${dur}s" begin="-${phase}s" repeatCount="indefinite"/>`;
      }
      return `<g opacity="1">${flicker}`
           + `<rect x="${(cx - gap / 2 - barW).toFixed(1)}" y="${(cy - barH / 2).toFixed(1)}" width="${barW}" height="${barH}" rx="${Math.round(barW / 2)}" fill="${colorHex}"/>`
           + `<rect x="${(cx + gap / 2).toFixed(1)}" y="${(cy - barH / 2).toFixed(1)}" width="${barW}" height="${barH}" rx="${Math.round(barW / 2)}" fill="${colorHex}"/>`
           + `</g>`;
    }).join('');
  }

  // Animation is intentionally confined to the eye elements themselves (glow,
  // spark, pupil, signal). No overlay rects on the head — earlier versions drew
  // head-colored "eyelid" rects that poked outside round heads and read as a box
  // flashing on the forehead. The per-shape idle motion above is the whole effect.
  return body;
}

// ---------- mouth ----------
function mouthMarkup(mouthId, headShapeId) {
  const cx = 300;
  // Every other headShape (round/boxed/split/cracked/antenna) has its
  // bottom edge at cy+128=343. 'monitor' and 'vented' are a genuinely
  // different silhouette — a horizontal box with halfH=118, bottom edge
  // at only 333 — 10px shorter, with nothing here ever compensating for
  // it. The mouth's own vertical anchor was a flat cy=295 regardless of
  // headShape, so every mouth trait quietly lost exactly that 10px of
  // clearance under monitor/vented specifically. Most mouths had enough
  // margin to spare that it didn't show; 'shout' (the tallest, ry=34)
  // only had 11px of margin to begin with, so it dropped to ~1px —
  // visually indistinguishable from touching the head's bottom edge,
  // reading as if it were sitting on the neck/collar below. Shifting the
  // whole mouth up by that same 10px under monitor/vented restores the
  // identical clearance every other headShape already has, for every
  // mouth trait, not just a special-case patch for 'shout' alone.
  const cy = (headShapeId === 'monitor' || headShapeId === 'vented') ? 285 : 295;
  if (mouthId === 'waveform') {
    // jagged oscilloscope trace across the mouth instead of a blank shape
    const pts = [[-50, 0], [-38, -10], [-26, 8], [-14, -14], [-2, 12], [10, -8], [22, 14], [34, -10], [46, 4], [50, 0]];
    const d = pts.map(([dx, dy], i) => `${i === 0 ? 'M' : 'L'} ${cx + dx} ${cy + dy}`).join(' ');
    return `<path d="${d}" fill="none" stroke="#7df9e8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  if (mouthId === 'grin') {
    let out = `<rect x="${cx - 42}" y="${cy - 15}" width="84" height="30" rx="3" fill="#fff"/><line x1="${cx - 42}" y1="${cy}" x2="${cx + 42}" y2="${cy}" stroke="#1a1a1a" stroke-width="3"/>`;
    for (let i = -28; i <= 28; i += 14) out += `<line x1="${cx + i}" y1="${cy - 15}" x2="${cx + i}" y2="${cy + 15}" stroke="#1a1a1a" stroke-width="3"/>`;
    return out;
  }
  if (mouthId === 'shout') return `<ellipse cx="${cx}" cy="${cy + 3}" rx="26" ry="34" fill="#000"/><ellipse cx="${cx}" cy="${cy + 3}" rx="20" ry="28" fill="#1f1f1f"/>`;
  if (mouthId === 'none') return '';
  if (mouthId === 'fangs') {
    return `<ellipse cx="${cx}" cy="${cy + 3}" rx="30" ry="22" fill="#1a1a1a"/><path d="M ${cx - 16} ${cy - 9} L ${cx - 10} ${cy + 9} L ${cx - 4} ${cy - 9} Z" fill="#fff"/><path d="M ${cx + 4} ${cy - 9} L ${cx + 10} ${cy + 9} L ${cx + 16} ${cy - 9} Z" fill="#fff"/>`;
  }
  if (mouthId === 'zipper') {
    let out = `<line x1="${cx}" y1="${cy - 20}" x2="${cx}" y2="${cy + 20}" stroke="#9a9a9a" stroke-width="3"/>`;
    for (let i = -16; i <= 16; i += 8) out += `<line x1="${cx - 6}" y1="${cy + i}" x2="${cx + 6}" y2="${cy + i}" stroke="#9a9a9a" stroke-width="2"/>`;
    out += `<rect x="${cx - 5}" y="${cy + 18}" width="10" height="8" rx="2" fill="#9a9a9a"/>`;
    return out;
  }
  if (mouthId === 'stitched') {
    let out = `<line x1="${cx - 48}" y1="${cy}" x2="${cx + 48}" y2="${cy}" stroke="#fff" stroke-width="4" opacity="0.9"/>`;
    [-34, -12, 10, 32].forEach(i => out += `<line x1="${cx + i}" y1="${cy - 11}" x2="${cx + i - 4}" y2="${cy + 11}" stroke="#fff" stroke-width="3" opacity="0.9"/>`);
    return out;
  }
  if (mouthId === 'circuit_grid') {
    // A fixed 2x5 grid of small squares — a QR/LED-matrix fragment look,
    // distinct from zipper's single vertical seam and stitched's crossing
    // lines. Compact enough to sit well within every headShape/eyeShape's
    // existing clearance without needing its own offset math anywhere.
    const cols = 5, rows = 2, cellSize = 8, gapSize = 3;
    const totalW = cols * cellSize + (cols - 1) * gapSize;
    const totalH = rows * cellSize + (rows - 1) * gapSize;
    const startX = cx - totalW / 2, startY = cy - totalH / 2;
    let out = '';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        out += `<rect x="${(startX + c * (cellSize + gapSize)).toFixed(1)}" y="${(startY + r * (cellSize + gapSize)).toFixed(1)}" width="${cellSize}" height="${cellSize}" fill="#ffffff" opacity="0.9"/>`;
      }
    }
    return out;
  }
  if (mouthId === 'dot_row') {
    // A single horizontal row of small dots — simpler and flatter than
    // circuit_grid's 2-row block, a plain "..." read rather than a grid.
    const n = 6, spacing = 14, r = 2.2;
    const startX = cx - (n - 1) * spacing / 2;
    let out = '';
    for (let i = 0; i < n; i++) out += `<circle cx="${(startX + i * spacing).toFixed(1)}" cy="${cy}" r="${r}" fill="#ffffff" opacity="0.85"/>`;
    return out;
  }
  return '';
}

// ---------- background texture overlays ----------
function backgroundOverlay(rng, pattern) {
  let out = '';
  if (pattern === 'cloud') {
    for (let i = 0; i < 5; i++) { const rx = 35 + Math.round(rng() * 32); out += `<ellipse cx="${Math.round(rng() * 600)}" cy="${Math.round(rng() * 160)}" rx="${rx}" ry="${Math.round(rx * 0.5)}" fill="#ffffff" opacity="0.35"/>`; }
  }
  else if (pattern === 'stars') {
    for (let i = 0; i < 35; i++) out += `<circle cx="${Math.round(rng() * 600)}" cy="${Math.round(rng() * 250)}" r="${(rng() * 1.5 + 0.5).toFixed(1)}" fill="#ffffff" opacity="${(rng() * 0.5 + 0.35).toFixed(2)}"/>`;
  }
  else if (pattern === 'matte_stars') {
    // Real 4-point sparkle shapes (a concave diamond path, not a plain
    // dot) spread across the ENTIRE canvas height, not just the top —
    // genuinely different from starfield's soft dot-scatter, a bolder and
    // more graphic "night sky" look.
    for (let i = 0; i < 14; i++) {
      const cx = Math.round(rng() * 600), cy = Math.round(rng() * 600);
      const s = 4 + rng() * 5;
      const op = (0.5 + rng() * 0.4).toFixed(2);
      out += `<path d="M ${cx} ${cy - s} Q ${cx} ${cy} ${cx + s} ${cy} Q ${cx} ${cy} ${cx} ${cy + s} Q ${cx} ${cy} ${cx - s} ${cy} Q ${cx} ${cy} ${cx} ${cy - s} Z" fill="#ffffff" opacity="${op}"/>`;
    }
    for (let i = 0; i < 10; i++) out += `<circle cx="${Math.round(rng() * 600)}" cy="${Math.round(rng() * 600)}" r="${(rng() * 0.8 + 0.3).toFixed(1)}" fill="#ffffff" opacity="${(rng() * 0.25 + 0.15).toFixed(2)}"/>`;
  }
  else if (pattern === 'rain') {
    for (let i = 0; i < 24; i++) {
      const x = rng() * 600, y = rng() * 600, len = 14 + rng() * 10;
      out += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x - len * 0.3).toFixed(1)}" y2="${(y + len).toFixed(1)}" stroke="#cfe0ee" stroke-width="1.4" opacity="${(0.25 + rng() * 0.3).toFixed(2)}"/>`;
    }
  }
  else if (pattern === 'lightning') {
    // Margin widened again — 25px against monitor/vented wasn't visually
    // convincing at a glance even though it never literally touched. Now
    // 40px clear of the widest current headShape, and the START position is
    // drawn from comfortably inside that safe zone (20-100 / 500-580)
    // instead of a wide range that often got clamped down to the boundary —
    // less pinning against the limit, more natural-looking spread overall.
    const side = rng() < 0.5 ? -1 : 1;
    const safeLimit = side < 0 ? 115 : 485; // 40px clear of monitor/vented (155/445)
    let x = side < 0 ? (20 + rng() * 80) : (580 - rng() * 80);
    const y0 = 20;
    let d = `M ${x} ${y0}`;
    for (let i = 1; i <= 5; i++) {
      const ny = y0 + i * ((280 - y0) / 5);
      x += Math.round((rng() - 0.5) * 40);
      x = side < 0 ? Math.min(x, safeLimit) : Math.max(x, safeLimit);
      d += ` L ${x} ${ny}`;
    }
    out += `<path d="${d}" fill="none" stroke="#fff7b0" stroke-width="7" stroke-linejoin="round" opacity="0.25"/><path d="${d}" fill="none" stroke="#fffbe0" stroke-width="3" stroke-linejoin="round" opacity="0.9"/>`;
  }
  else if (pattern === 'houses') {
    // Contained within frame: starts at x=4 (so the first roof's 4px
    // overhang lands exactly at the left edge, not off-canvas) and clamps
    // the last building's width so its roof overhang never crosses x=600.
    let x = 4;
    while (x < 600) {
      let w = 50 + rng() * 40, h = 40 + rng() * 50, roofH = 18 + rng() * 14;
      if (x + w + 4 > 600) w = 600 - x - 4;
      if (w < 14) break;
      out += `<rect x="${x.toFixed(1)}" y="${(580 - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="#1a1410" opacity="0.85"/>`;
      out += `<path d="M ${(x - 4).toFixed(1)} ${(580 - h).toFixed(1)} L ${(x + w / 2).toFixed(1)} ${(580 - h - roofH).toFixed(1)} L ${(x + w + 4).toFixed(1)} ${(580 - h).toFixed(1)} Z" fill="#1a1410" opacity="0.85"/>`;
      if (rng() < 0.6) out += `<rect x="${(x + w * 0.3).toFixed(1)}" y="${(580 - h * 0.6).toFixed(1)}" width="${Math.max(6, w * 0.18).toFixed(1)}" height="${Math.max(6, h * 0.18).toFixed(1)}" fill="#ffce8a" opacity="0.8"/>`;
      x += w + 6 + rng() * 14;
    }
  }
  else if (pattern === 'cemetery') {
    // Contained within frame: starts at x=0, clamps the last headstone/cross
    // width so it never crosses x=600 (no overhang beyond the base width here,
    // unlike houses' roof, so a straightforward clamp is enough).
    let x = 0;
    while (x < 600) {
      let w = 22 + rng() * 14, h = 36 + rng() * 26;
      if (x + w > 600) w = 600 - x;
      if (w < 10) break;
      if (rng() < 0.3) {
        const cx = x + w / 2;
        out += `<rect x="${(cx - 3).toFixed(1)}" y="${(580 - h).toFixed(1)}" width="6" height="${h.toFixed(1)}" fill="#1c1c1c" opacity="0.85"/>`;
        out += `<rect x="${(cx - w / 2).toFixed(1)}" y="${(580 - h * 0.65).toFixed(1)}" width="${w.toFixed(1)}" height="6" fill="#1c1c1c" opacity="0.85"/>`;
      } else {
        out += `<path d="M ${x.toFixed(1)} 580 L ${x.toFixed(1)} ${(580 - h + 10).toFixed(1)} Q ${(x + w / 2).toFixed(1)} ${(580 - h).toFixed(1)} ${(x + w).toFixed(1)} ${(580 - h + 10).toFixed(1)} L ${(x + w).toFixed(1)} 580 Z" fill="#1c1c1c" opacity="0.85"/>`;
      }
      x += w + 14 + rng() * 18;
    }
    out += `<rect x="0" y="500" width="600" height="40" fill="#cfd6d2" opacity="0.12"/>`;
  }
  else if (pattern === 'snow') {
    out += `<rect x="0" y="555" width="600" height="45" fill="#f3f6f8" opacity="0.9"/>`;
    for (let i = 0; i < 28; i++) {
      const x = Math.round(rng() * 600), y = Math.round(rng() * 560);
      out += `<circle cx="${x}" cy="${y}" r="${(1 + rng() * 2.5).toFixed(1)}" fill="#ffffff" opacity="${(0.55 + rng() * 0.4).toFixed(2)}"/>`;
    }
  }
  else if (pattern === 'beach') {
    // Sun moved up and into the corners (was cy=90, r=40, x:90-130/470-510) —
    // that overlapped the wider monitor/vented/split head shapes. New
    // position clears every current headShape with 27px+ margin.
    // the same distance from the side edge and the top, like every Gen 1 moon and sun (same two draws as before)
    const sunLeft = rng() < 0.5, sunD = 46 + rng() * 8, sunX = sunLeft ? sunD : 600 - sunD;
    out += `<circle cx="${sunX.toFixed(1)}" cy="${sunD.toFixed(1)}" r="30" fill="#ffd27a"/><rect x="0" y="470" width="600" height="50" fill="#3f8fb0"/>`;
    for (let i = 0; i < 3; i++) { const wy = 478 + i * 12; out += `<path d="M 0 ${wy} Q 60 ${wy - 6} 120 ${wy} T 240 ${wy} T 360 ${wy} T 480 ${wy} T 600 ${wy}" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.5"/>`; }
    out += `<rect x="0" y="520" width="600" height="60" fill="#e8d3a0"/>`;
  }
  else if (pattern === 'abandoned_city') {
    // Contained within frame: starts at x=0, clamps the last building's
    // width so it never crosses x=600 (the jagged roofline stays within
    // [x, x+w], no overhang beyond the base width).
    let x = 0;
    while (x < 600) {
      let w = 34 + rng() * 26, h = 90 + rng() * 110, topY = 580 - h, jag = 8 + rng() * 14;
      if (x + w > 600) w = 600 - x;
      if (w < 16) break;
      out += `<path d="M ${x.toFixed(1)} 580 L ${x.toFixed(1)} ${(topY + jag).toFixed(1)} L ${(x + w * 0.3).toFixed(1)} ${topY.toFixed(1)} L ${(x + w * 0.6).toFixed(1)} ${(topY + jag * 0.6).toFixed(1)} L ${(x + w).toFixed(1)} ${(topY + jag * 1.4).toFixed(1)} L ${(x + w).toFixed(1)} 580 Z" fill="#15140f" opacity="0.82"/>`;
      if (rng() < 0.5) {
        let winX = x + w * 0.2 + rng() * w * 0.4, winW = 6 + rng() * 6;
        if (winX + winW > x + w) winW = (x + w) - winX; // stay within the building's own bounds, not just the canvas
        if (winW > 2) out += `<rect x="${winX.toFixed(1)}" y="${(topY + jag * 2 + rng() * (h * 0.4)).toFixed(1)}" width="${winW.toFixed(1)}" height="${(8 + rng() * 8).toFixed(1)}" fill="#000000" opacity="0.6"/>`;
      }
      x += w + 14 + rng() * 16;
    }
    for (let i = 0; i < 5; i++) { const rx = Math.round(rng() * 600), ry = 560 + Math.round(rng() * 15), rr = 6 + rng() * 10; out += `<ellipse cx="${rx}" cy="${ry}" rx="${rr.toFixed(1)}" ry="${(rr * 0.5).toFixed(1)}" fill="#1a1812" opacity="0.5"/>`; }
  }
  else if (pattern === 'cave') {
    for (let i = 0; i < 6; i++) {
      const x = rng() < 0.5 ? rng() * 150 : 450 + rng() * 150, w = 18 + rng() * 22, len = 30 + rng() * 70;
      out += `<path d="M ${(x - w / 2).toFixed(1)} 0 L ${x.toFixed(1)} ${len.toFixed(1)} L ${(x + w / 2).toFixed(1)} 0 Z" fill="#0d0805" opacity="0.85"/>`;
    }
    out += `<path d="M 0 0 L 60 0 L 30 250 L 0 600 Z" fill="#120c08" opacity="0.7"/><path d="M 600 0 L 540 0 L 570 280 L 600 600 Z" fill="#120c08" opacity="0.7"/>`;
    for (let i = 0; i < 12; i++) { const gx = rng() * 600, gy = 100 + rng() * 450; out += `<circle cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="${(1 + rng() * 1.5).toFixed(1)}" fill="#7fd6e0" opacity="${(0.4 + rng() * 0.4).toFixed(2)}"/>`; }
    out += `<rect x="0" y="560" width="600" height="40" fill="#0d0805" opacity="0.6"/>`;
  }
  else if (pattern === 'desert') {
    // Sun moved up and into the corners — same overlap issue beach had:
    // old position (x:90-130/470-510, r=36) clipped into monitor/vented heads.
    // the same distance from the side edge and the top, like every Gen 1 moon and sun (same two draws as before)
    const sunLeft = rng() < 0.5, sunD = 46 + rng() * 8, sunX = sunLeft ? sunD : 600 - sunD;
    out += `<circle cx="${sunX.toFixed(1)}" cy="${sunD.toFixed(1)}" r="30" fill="#fff2c0" opacity="0.9"/><path d="M 0 520 Q 150 480 300 510 T 600 500 L 600 600 L 0 600 Z" fill="#c98f4a"/><path d="M 0 560 Q 200 530 400 555 T 600 545 L 600 600 L 0 600 Z" fill="#b97c3a" opacity="0.85"/>`;
    const cx = rng() < 0.5 ? 60 + rng() * 30 : 510 + rng() * 30, h = 50 + rng() * 30;
    out += `<rect x="${(cx - 6).toFixed(1)}" y="${(560 - h).toFixed(1)}" width="12" height="${h.toFixed(1)}" rx="5" fill="#3a5a32"/><rect x="${(cx - 18).toFixed(1)}" y="${(560 - h * 0.6).toFixed(1)}" width="14" height="9" rx="4" fill="#3a5a32"/><rect x="${(cx + 6).toFixed(1)}" y="${(560 - h * 0.75).toFixed(1)}" width="14" height="9" rx="4" fill="#3a5a32"/>`;
  }
  else if (pattern === 'forest') {
    // Contained within frame: starts at x=0, clamps the last tree's width
    // so it never crosses x=600 (canopy/trunk stay within [x, x+w]).
    let x = 0;
    while (x < 600) {
      let w = 30 + rng() * 30, h = 80 + rng() * 100, baseY = 580;
      if (x + w > 600) w = 600 - x;
      if (w < 12) break;
      out += `<rect x="${(x + w * 0.4).toFixed(1)}" y="${(baseY - h * 0.15).toFixed(1)}" width="${(w * 0.2).toFixed(1)}" height="${(h * 0.15).toFixed(1)}" fill="#1a140d" opacity="0.8"/><path d="M ${x.toFixed(1)} ${(baseY - h * 0.15).toFixed(1)} L ${(x + w / 2).toFixed(1)} ${(baseY - h).toFixed(1)} L ${(x + w).toFixed(1)} ${(baseY - h * 0.15).toFixed(1)} Z" fill="#16241a" opacity="0.85"/>`;
      x += w * 1.0 + rng() * 18;
    }
  }
  else if (pattern === 'swamp') {
    // Contained within frame: starts at x=0, clamps the last reed's width
    // so it never crosses x=600.
    let x = 0;
    while (x < 600) {
      const h = 40 + rng() * 60;
      let w = 4 + rng() * 4;
      if (x + w > 600) w = 600 - x;
      if (w < 2) break;
      out += `<rect x="${x.toFixed(1)}" y="${(580 - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="#1f2a16" opacity="0.7"/>`;
      x += 16 + rng() * 24;
    }
    out += `<rect x="0" y="540" width="600" height="60" fill="#26331c" opacity="0.5"/>`;
    for (let i = 0; i < 4; i++) {
      const y = 100 + i * 90 + rng() * 30;
      out += `<rect x="0" y="${y.toFixed(1)}" width="600" height="20" fill="#ffffff" opacity="${(0.05 + rng() * 0.06).toFixed(2)}"/>`;
    }
  }
  else if (pattern === 'static') {
    // 140 individual speckles was the single heaviest piece of markup in the
    // whole engine (~12KB average just for this background, vs ~4.5KB overall
    // average) — it's what made generating large supplies slow/heavy. A small
    // tileable pattern gives the same TV-static density from a handful of
    // elements instead of 140. The tile's contents are still seeded per piece
    // (via rng) so each 'static' piece keeps a distinct noise texture, just
    // built from a repeating tile rather than one element per speck.
    const tileSize = 50 + Math.round(rng() * 20);
    const n = 6 + Math.floor(rng() * 5);
    let speckles = '';
    for (let i = 0; i < n; i++) {
      const x = Math.round(rng() * tileSize), y = Math.round(rng() * tileSize);
      const w = 4 + Math.round(rng() * 10), h = 1 + Math.round(rng() * 3);
      speckles += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ffffff" opacity="${(0.15 + rng() * 0.35).toFixed(2)}"/>`;
    }
    // id drawn from this piece's own rng stream (not a global counter) so the
    // whole function stays deterministic — same seed+index always reproduces
    // the same svg, including this id. Two draws over a combined ~1e12 space
    // keeps collisions negligible even across very large batches.
    const patId = 'stp' + Math.floor(rng() * 1e6) + '_' + Math.floor(rng() * 1e6);
    out += `<defs><pattern id="${patId}" width="${tileSize}" height="${tileSize}" patternUnits="userSpaceOnUse">${speckles}</pattern></defs><rect width="600" height="600" fill="url(#${patId})"/>`;
    for (let i = 0; i < 3; i++) {
      const y = Math.round(rng() * 600);
      out += `<rect x="0" y="${y}" width="600" height="3" fill="#ffffff" opacity="0.2"/>`;
    }
  }
  else if (pattern === 'eclipse') {
    // Sun sits in the far top-left corner, smaller and tucked in tighter than
    // before — the previous position (and radius) cleared the head shapes
    // that existed at the time, but overlapped the wider monitor/vented heads
    // added afterward. Re-verified against every current headShape's actual
    // bounding box; this clears all of them with 27px+ margin.
    // the same distance from the left edge and the top (two draws kept so nothing else shifts)
    const sunX = 46 + rng() * 8; rng();
    const sunY = sunX;
    out += `<circle cx="${sunX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="28" fill="none" stroke="#ffd27a" stroke-width="4" opacity="0.9"/><circle cx="${sunX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="23" fill="#05050a"/>`;
    for (let i = 0; i < 25; i++) out += `<circle cx="${Math.round(rng() * 600)}" cy="${Math.round(rng() * 280)}" r="${(rng() * 1.2 + 0.4).toFixed(1)}" fill="#ffffff" opacity="${(rng() * 0.4 + 0.2).toFixed(2)}"/>`;
  }
  else if (pattern === 'blood_moon') {
    // The moon circle itself got per-piece color variation last round, but
    // the CANVAS FILL underneath it (#1a0505) comes straight from the trait
    // table as a static hex — that's set once, before backgroundOverlay()
    // even runs, and rng never touches it. Every blood_moon piece had the
    // literal identical base tone, which is what actually reads as "the
    // background is always just red" — the moon color varying wasn't
    // enough to fix that on its own.
    //
    // headMarkup/bodyMarkup's contrast-safety check receives the STATIC
    // background.fill, not whatever this overlay draws — a full-opacity
    // replacement tint here would let the real rendered color drift by
    // 100+ units of distance from what that safety check believes the
    // background is, silently reintroducing exactly the invisible-head
    // risk that system exists to prevent. Kept to a tight shade range and
    // partial opacity instead: real, visible per-piece variation, without
    // the perceived base color drifting far enough from the static value
    // to make the existing safety math meaningfully wrong.
    const baseTint = shade('#1a0505', rng() * 16 - 8);
    out += `<rect width="600" height="600" fill="${baseTint}" opacity="0.5"/>`;
    // Was ranging x=40-100, y=38-52 — close to the corner but drifting
    // noticeably toward center at the high end of that range. Tightened to
    // sit consistently in the far corner (still with a little organic
    // jitter, not perfectly fixed) — moving further INTO the corner only
    // increases clearance from the head, which is centered, so this stays
    // within the same safe-placement guarantee as before, just more so.
    // The core fill was also a single hardcoded red regardless of rng,
    // reading as "the same moon every time" — shaded per-piece now for
    // real variation, same technique used throughout the rest of the file.
    // placed fully inside the frame with margin (it used to sit on the corner, half cut off); this stays inside the
    // corner zone the eclipse sun was checked against for every head shape
    // the same distance from the left edge and the top edge, so it sits evenly in the corner (two draws kept so
    // nothing else in the piece shifts)
    const moonX = 46 + rng() * 8; rng();
    const moonY = moonX;
    const moonColor = shade('#8a1414', rng() * 30 - 15);
    out += `<circle cx="${moonX.toFixed(1)}" cy="${moonY.toFixed(1)}" r="30" fill="${moonColor}" opacity="0.18"/>`;
    out += `<circle cx="${moonX.toFixed(1)}" cy="${moonY.toFixed(1)}" r="23" fill="${moonColor}" opacity="0.9"/>`;
    for (let i = 0; i < 18; i++) out += `<circle cx="${Math.round(rng() * 600)}" cy="${Math.round(rng() * 320)}" r="${(rng() * 1.1 + 0.4).toFixed(1)}" fill="#ff6b6b" opacity="${(rng() * 0.3 + 0.1).toFixed(2)}"/>`;
  }
  else if (pattern === 'toxic_haze') {
    for (let i = 0; i < 6; i++) {
      const y = 80 + i * 80 + rng() * 30, h = 30 + rng() * 20;
      out += `<rect x="0" y="${y.toFixed(1)}" width="600" height="${h.toFixed(1)}" fill="#7fff6b" opacity="${(0.06 + rng() * 0.08).toFixed(2)}"/>`;
    }
    for (let i = 0; i < 12; i++) out += `<circle cx="${Math.round(rng() * 600)}" cy="${Math.round(rng() * 600)}" r="${(1 + rng() * 2).toFixed(1)}" fill="#9fff8a" opacity="${(0.15 + rng() * 0.2).toFixed(2)}"/>`;
  }
  else if (pattern === 'deep_ocean') {
    for (let i = 0; i < 12; i++) {
      const x = Math.round(rng() * 600), y = Math.round(rng() * 600), r = 2 + rng() * 5;
      out += `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="none" stroke="#3a7ca8" stroke-width="1" opacity="${(0.2 + rng() * 0.25).toFixed(2)}"/>`;
    }
    for (let i = 0; i < 3; i++) {
      const y = 100 + i * 180 + rng() * 40;
      out += `<path d="M 0 ${y.toFixed(1)} Q 150 ${(y - 15).toFixed(1)} 300 ${y.toFixed(1)} T 600 ${y.toFixed(1)}" fill="none" stroke="#2a5a7f" stroke-width="2" opacity="0.2"/>`;
    }
  }
  return out;
}

// ---------- accessories ----------
function accessoryMarkup(rng, accId, eyeCtx) {
  if (accId === 'scatter_dots') {
    let out = '';
    const n = 5 + Math.floor(rng() * 4);
    for (let i = 0; i < n; i++) out += `<circle cx="${Math.round(rng() * 480 + 60)}" cy="${Math.round(rng() * 480 + 30)}" r="2" fill="#fff" opacity="0.7"/>`;
    return out;
  }
  if (accId === 'ash_fall') {
    // Full-canvas coverage (not clamped to the body-centered box scatter_dots
    // uses) and dark/ember-toned instead of white — falling soot rather than
    // scattered highlight flecks, a genuinely different read even though the
    // underlying construction (scattered small circles) is similar.
    let out = '';
    const n = 10 + Math.floor(rng() * 8);
    for (let i = 0; i < n; i++) {
      const x = Math.round(rng() * 600), y = Math.round(rng() * 600), r = 1 + rng() * 2;
      out += `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="#4a3f38" opacity="${(0.35 + rng() * 0.35).toFixed(2)}"/>`;
    }
    return out;
  }
  if (accId === 'scanlines') {
    // identical visual to repeating <rect> every 8px, but as one pattern tile
    // instead of ~75 literal rects — same look at a fraction of the bytes.
    // Per-piece unique pattern id (cheap, harmless if it ever collided since
    // the content is identical regardless) so this stays well-formed when
    // hundreds of these sit side by side in one HTML document (the gallery
    // grid), where duplicate ids are invalid.
    const pid = 'sl' + Math.floor(rng() * 1e6);
    return `<defs><pattern id="${pid}" width="600" height="8" patternUnits="userSpaceOnUse"><rect x="0" y="4" width="600" height="2" fill="#000000" opacity="0.12"/></pattern></defs><rect x="0" y="0" width="600" height="600" fill="url(#${pid})"/>`;
  }
  if (accId === 'tears') {
    // Was hardcoded to ±51px either side of center (300), which is exactly
    // right for the standard two-eye layout (eyes at 249/351) but puts the
    // tear well off to the side of 'cyclops' — a single eye centered at
    // x=300 — instead of underneath it. Center-align for cyclops instead of
    // reusing the two-eye offset.
    const isCyclops = eyeCtx && eyeCtx.eyeShape === 'cyclops';
    const side = rng() < 0.5 ? -1 : 1;
    const tx = isCyclops ? 300 : 300 + side * 51;

    // Was ALSO a flat ty=230 for every non-cyclops case, which assumed one
    // specific eye shape's bottom edge and one specific cy — wrong on two
    // counts: (1) noMouth shifts cy from 200 to 215 (15px) and this never
    // accounted for it, and (2) every eyeShape has a different actual
    // vertical extent below cy — hollow_socket's outer ellipse alone reaches
    // eyeR+10, taller than the flat 230 constant assumed, so the tear started
    // partway INSIDE the socket instead of below it (confirmed: at
    // size=medium with a mouth present, eye bottom = 200+42 = 242, twelve
    // pixels below where the tear used to start). round_glow's faint outer
    // glow ring reaches even further (glowR[1], which is exactly eyeR+14 at
    // every defined size — verified against the actual size trait
    // definitions rather than assumed). Computing the real bottom edge per
    // shape, the same way cyclops already got fixed, instead of one guess
    // reused for every shape.
    const cy = (eyeCtx && eyeCtx.noMouth) ? 215 : 200;
    const eyeR = (eyeCtx && eyeCtx.eyeR) || 32;
    let bottomOffset;
    if (isCyclops) {
      const eyeCy = (eyeCtx && eyeCtx.noMouth) ? cy : cy - 10;
      bottomOffset = Math.round(eyeR * 1.3) + (eyeCy - cy); // fold cyclops's own cy shift into the offset from the shared cy below
    } else if (!eyeCtx || !eyeCtx.eyeShape || eyeCtx.eyeShape === 'round_glow' || eyeCtx.eyeShape === 'radiant_glow') {
      bottomOffset = eyeR + 14; // outer glow ring radius (glowR[1]), verified == eyeR+14 at every defined size
    } else if (eyeCtx.eyeShape === 'glitch') {
      const barH = Math.max(5, Math.round(eyeR * 0.32));
      bottomOffset = Math.round(1.5 * barH); // 4 stacked bars, half-span below center
    } else if (eyeCtx.eyeShape === 'x_dead') {
      bottomOffset = Math.round(eyeR * 0.8); // X shape's own half-width, which also sets its vertical reach
    } else if (eyeCtx.eyeShape === 'void_stare') {
      bottomOffset = eyeR + 3; // solid circle radius plus its rim stroke overhang
    } else if (eyeCtx.eyeShape === 'jagged_slit') {
      bottomOffset = Math.round(eyeR * 0.6); // path amplitude (0.4) plus half the stroke width (0.16), rounded up slightly for safety
    } else if (eyeCtx.eyeShape === 'dot_eyes') {
      bottomOffset = Math.round(eyeR * 0.35) + 3; // dot radius plus a small gap
    } else if (eyeCtx.eyeShape === 'spiral' || eyeCtx.eyeShape === 'void_spiral') {
      bottomOffset = eyeR; // spiral's own max radius
    } else if (eyeCtx.eyeShape === 'scan_line') {
      bottomOffset = 6; // half the bar's height plus a small gap
    } else if (eyeCtx.eyeShape === 'bar_eyes') {
      bottomOffset = Math.round(eyeR * 0.45) + 3; // half the bar height plus a small gap
    } else {
      bottomOffset = eyeR + 14; // unrecognized shape (future-proofing) — fall back to the tallest known case rather than the shortest, so a new shape added later overshoots safely instead of overlapping
    }
    const ty = cy + bottomOffset + 6;

    return `<path d="M ${tx} ${ty} Q ${tx - 6} ${ty + 18} ${tx} ${ty + 26} Q ${tx + 6} ${ty + 18} ${tx} ${ty} Z" fill="#bcd9ff" opacity="0.8"/>`;
  }
  return '';
}

// ---------- main composer ----------
// opts (optional): { animate: boolean } — when true, eyes get inscription-safe
// SMIL animation. Animation timing uses a SEPARATE seeded stream so toggling it
// never changes which traits are picked (the art stays identical, only motion is added).

// ---------- v9 "riso print" finish ----------
// Turns the flat vector parts into a hand-printed character: each piece gets its own head tilt,
// head size, body build and a bigger face (separate seeded stream, so traits never change),
// then a wobbly ink outline, halftone shading, a slightly mis-registered second ink layer,
// a soft cast shadow and paper grain over the whole print.

// ---------- living background (animate on) ----------
// Added only to the animated variant, so the still art is byte-identical. Small dots / stars twinkle,
// soft clouds and haze drift, and an ambient layer (a slow drifting light and a few rising motes)
// sits behind the character. Timing comes from its own seeded stream, so no trait ever moves.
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
// the eyes with their top half hidden by a still, softly arched clip. The id is named after the shape it holds, so it
// means the same thing in every copy on a page. eyes: [x, y, reach, keepWhole]
function lidHalf(body, eyes) {
  const n = (v) => (+v).toFixed(1);
  const d = eyes.map(([x, y, R, keep]) => { const top = keep ? y - R : y, k = keep ? 0 : R * 0.18; return `M${n(x - R)},${n(top + k)} Q${n(x)},${n(top - k)} ${n(x + R)},${n(top + k)} V${n(y + R + 4)} H${n(x - R)} Z`; }).join(' ');
  const id = 'lh' + d.replace(/[^\d]+/g, '_');
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${body}</g>`;
}

function liveBg(m, seed, index, hints) {
  hints = hints || {};
  const r = mulberry32((((seed ?? 0) * 7717) + (index | 0) * 313 + 9) >>> 0);
  let tw = 0, dr = 0, fl = 0, rn = 0;
  const num = (a, k) => { const x = new RegExp('\\b' + k + '="(-?[\\d.]+)"').exec(a); return x ? +x[1] : NaN; };
  const op = (a) => { const o = num(a, 'opacity'); return isNaN(o) ? 1 : o; };
  const lum = (h) => { const n = parseInt(h.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
  const t = (v) => v.toFixed(2);
  // dots / stars twinkle (or drift down as snow); moons, suns and halos breathe
  m = m.replace(/<circle\b([^>]*?)\/>/g, (all, a) => {
    const rad = num(a, 'r'), o = op(a);
    if (isNaN(rad)) return all;
    if (rad <= 4.5 && !hints.noTwinkle) {
      if (tw >= 80) return all;
      tw++;
      const d = 1.8 + r() * 3, b = r() * 6;
      if (hints.fall) {
        const fd = 5 + r() * 5, fx = (r() - 0.5) * 30;
        return `<circle${a}><animateTransform attributeName="transform" type="translate" values="0 -60;${t(fx)} 60" dur="${t(fd)}s" begin="-${t(b)}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;${o};${o};0" keyTimes="0;0.15;0.85;1" dur="${t(fd)}s" begin="-${t(b)}s" repeatCount="indefinite"/></circle>`;
      }
      return `<circle${a}><animate attributeName="opacity" values="${o};${t(o * 0.2)};${o}" dur="${t(d)}s" begin="-${t(b)}s" repeatCount="indefinite"/></circle>`;
    }
    if (rad >= 12 && rad <= 80) {
      return `<circle${a}><animate attributeName="r" values="${rad};${t(rad * 1.06)};${rad}" dur="${t(3.5 + r() * 2.5)}s" begin="-${t(r() * 3)}s" repeatCount="indefinite"/></circle>`;
    }
    return all;
  });
  // soft clouds / haze / fog drift
  m = m.replace(/<ellipse\b([^>]*?)\/>/g, (all, a) => {
    if (op(a) > 0.6 || dr >= 20) return all;
    dr++;
    const dx = Math.round((10 + r() * 22) * (r() < 0.5 ? -1 : 1));
    return `<ellipse${a}><animateTransform attributeName="transform" type="translate" values="0 0;${dx} 0;0 0" dur="${t(12 + r() * 14)}s" begin="-${t(r() * 10)}s" repeatCount="indefinite"/></ellipse>`;
  });
  // small lit windows flicker now and then
  m = m.replace(/<rect\b([^>]*?)\/>/g, (all, a) => {
    const w = num(a, 'width'), h = num(a, 'height'), f = /\bfill="(#[0-9a-fA-F]{6})"/.exec(a);
    if (!(w <= 26 && h <= 26) || !f || lum(f[1]) < 140 || fl >= 30) return all;
    fl++;
    const o = op(a), k = 0.3 + r() * 0.5;
    return `<rect${a}><animate attributeName="opacity" values="${o};${o};${t(o * 0.2)};${o};${t(o * 0.35)};${o};${o}" keyTimes="0;${t(k)};${t(k + 0.03)};${t(k + 0.06)};${t(k + 0.09)};${t(k + 0.12)};1" dur="${t(4 + r() * 6)}s" repeatCount="indefinite"/></rect>`;
  });
  // rain streaks fall
  m = m.replace(/<line\b([^>]*?)\/>/g, (all, a) => {
    if (rn >= 60) return all;
    rn++;
    const o = op(a), d = 0.7 + r() * 0.5, b = r() * 2;
    return `<line${a}><animateTransform attributeName="transform" type="translate" values="9 -40;-9 40" dur="${t(d)}s" begin="-${t(b)}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;${o};${o};0" keyTimes="0;0.2;0.8;1" dur="${t(d)}s" begin="-${t(b)}s" repeatCount="indefinite"/></line>`;
  });
  // rolling waves (smooth T-curves) sway sideways
  m = m.replace(/<path\b([^>]*?\bd="[^"]*\bT [^"]*"[^>]*?)\/>/g, (all, a) =>
    `<path${a}><animateTransform attributeName="transform" type="translate" values="0 0;-28 2;0 0" dur="${t(4.5 + r() * 3)}s" begin="-${t(r() * 4)}s" repeatCount="indefinite"/></path>`);
  // lightning: the bolt strikes, flickers and fades
  if (hints.flash) m = `<g opacity="0.08"><animate attributeName="opacity" values="0.08;0.08;1;0.25;1;0.08;0.08" keyTimes="0;0.55;0.57;0.6;0.63;0.72;1" dur="${t(4 + r() * 3)}s" repeatCount="indefinite"/>${m}</g>`;
  return m;
}
function ambientBg(x, y, w, h, uid, seed, index) {
  const r = mulberry32((((seed ?? 0) * 9907) + (index | 0) * 211 + 3) >>> 0);
  const id = 'amb' + String(uid).replace(/\W/g, '');
  // (the drifting soft light was removed: on dark scenes it read as a white glow around the head)
  let s = ''; r();
  for (let i = 0; i < 9; i++) {
    const cx = x + r() * w, cy = y + h * (0.55 + r() * 0.45), rise = h * (0.45 + r() * 0.4), d = (7 + r() * 7).toFixed(1), b = (r() * 12).toFixed(1);
    s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(w * (0.003 + r() * 0.003)).toFixed(2)}" fill="#ffffff" opacity="0">`
      + `<animate attributeName="opacity" values="0;0.45;0" dur="${d}s" begin="-${b}s" repeatCount="indefinite"/>`
      + `<animateTransform attributeName="transform" type="translate" values="0 0;${(r() * 30 - 15).toFixed(1)} ${(-rise).toFixed(1)}" dur="${d}s" begin="-${b}s" repeatCount="indefinite"/></circle>`;
  }
  return s;
}

// v9.6 scene motion (animate on): every Gen 1 background gets its own movement on top of liveBg's
// twinkles and drifts. Own seeded stream; the still art is unchanged.
// The still art runs the whole scene through the 'vv' colour lift (saturate 1.22, then slope 1.09 /
// intercept -0.03). Live layers drawn outside that filter get the same lift baked into their colours,
// so animate on and off look identical without filtering every animation frame.
function vividHex(h) {
  const n = parseInt(h.slice(1), 16), R = (n >> 16) / 255, G = ((n >> 8) & 255) / 255, B = (n & 255) / 255, S = 1.22;
  const m = [[0.213 + 0.787 * S, 0.715 - 0.715 * S, 0.072 - 0.072 * S], [0.213 - 0.213 * S, 0.715 + 0.285 * S, 0.072 - 0.072 * S], [0.213 - 0.213 * S, 0.715 - 0.715 * S, 0.072 + 0.928 * S]];
  const ch = (row) => Math.max(0, Math.min(255, Math.round(((row[0] * R + row[1] * G + row[2] * B) * 1.09 - 0.03) * 255)));
  return '#' + m.map(ch).map((v) => v.toString(16).padStart(2, '0')).join('');
}
function vivid(markup) { return markup.replace(/#[0-9a-fA-F]{6}\b/g, vividHex); }
function sceneMotion(pattern, overlay, seed, index) {
  const r = mulberry32((((seed ?? 0) * 6151) + (index | 0) * 97 + 41) >>> 0), t = (v) => v.toFixed(2);
  const sway = (m, amt, dur) => `<g transform="translate(0 580)"><g><animateTransform attributeName="transform" type="skewX" values="0;${amt};0;${-amt};0" dur="${t(dur)}s" repeatCount="indefinite"/><g transform="translate(0 -580)">${m}</g></g></g>`;
  const fog = (n, y0, col, op) => { let f = ''; for (let i = 0; i < n; i++) { const cx = r() * 600, cy = y0 + r() * 40, rx = 90 + r() * 80; f += `<ellipse cx="${t(cx)}" cy="${t(cy)}" rx="${t(rx)}" ry="${t(12 + r() * 10)}" fill="${col}" opacity="${op}"><animateTransform attributeName="transform" type="translate" values="-60 0;60 0;-60 0" dur="${t(14 + r() * 10)}s" begin="-${t(r() * 10)}s" repeatCount="indefinite"/></ellipse>`; } return f; };
  const rise = (n, col, y0, y1, rmax) => { let f = ''; for (let i = 0; i < n; i++) { const x = r() * 600, d = 4 + r() * 5, b = r() * 8; f += `<circle cx="${t(x)}" cy="${t(y0)}" r="${t(1.5 + r() * rmax)}" fill="none" stroke="${col}" stroke-width="1.5" opacity="0"><animate attributeName="opacity" values="0;0.7;0" dur="${t(d)}s" begin="-${t(b)}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;${t((r() - 0.5) * 20)} ${t(y1 - y0)}" dur="${t(d)}s" begin="-${t(b)}s" repeatCount="indefinite"/></circle>`; } return f; };
  switch (pattern) {
    case 'lightning': {
      // crackling spark: dim between strikes, then a burst of crisp strobe flashes; two jittered copies
      // of the bolt flicker on alternate frames so it jumps and crackles, and the sky lights up with it
      const d = t(2.2 + r() * 1.4);
      const kt = 'keyTimes="0;0.5;0.53;0.56;0.6;0.63;0.67;0.7;0.76;1"';
      const strobe = (vals) => `<animate attributeName="opacity" values="${vals}" ${kt} dur="${d}s" calcMode="discrete" repeatCount="indefinite"/>`;
      return `<rect width="600" height="600" fill="#e8e4ff" opacity="0">${strobe('0;0;0.3;0.05;0.24;0;0.18;0;0;0')}</rect>`
        + `<g opacity="0.25">${strobe('0.25;0.25;1;0.15;1;0.3;1;0.2;0.25;0.25')}${overlay}</g>`
        + `<g transform="translate(-5 3)" opacity="0">${strobe('0;0;0;0.9;0;0.8;0;0.7;0;0')}${overlay}</g>`
        + `<g transform="translate(4 -2)" opacity="0">${strobe('0;0;0.6;0;0.9;0;0.5;0;0;0')}${overlay}</g>`;
    }
    case 'forest': return sway(overlay, 2.2, 4 + r() * 2) + fog(3, 540, '#b8c8b8', 0.12);
    case 'swamp': return sway(overlay, 1.6, 5 + r() * 2) + rise(7, '#9fbf7a', 560, 470, 3) + fog(3, 530, '#7f9a6a', 0.14);
    case 'desert': return sway(overlay, 1.4, 5 + r() * 2) + `<g opacity="0.18"><animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0" dur="1.6s" repeatCount="indefinite"/><rect y="470" width="600" height="6" fill="#fff6d8"/><rect y="500" width="600" height="4" fill="#fff6d8"/></g>`;
    case 'cemetery': return overlay + fog(4, 535, '#d8e0dc', 0.16) + rise(4, '#e8f0ec', 520, 380, 4);
    case 'abandoned_city': case 'houses': return overlay + fog(3, 545, '#d0c8c0', 0.1);
    case 'cave': { let drips = ''; for (let i = 0; i < 6; i++) { const x = 40 + r() * 520, d = 2.5 + r() * 2.5, b = r() * 4; drips += `<ellipse cx="${t(x)}" cy="40" rx="2" ry="3.2" fill="#9ec4d8" opacity="0"><animate attributeName="opacity" values="0;0.85;0.85;0" keyTimes="0;0.1;0.9;1" dur="${t(d)}s" begin="-${t(b)}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;0 520" calcMode="spline" keySplines="0.5 0 1 1" dur="${t(d)}s" begin="-${t(b)}s" repeatCount="indefinite"/></ellipse>`; } return overlay + drips; }
    case 'deep_ocean': return overlay + rise(10, '#8fd0ff', 600, 80, 4);
    case 'static': return `<g><animateTransform attributeName="transform" type="translate" values="0 0;3 -2;-2 1;1 3;-3 -1;0 0" dur="0.6s" calcMode="discrete" repeatCount="indefinite"/>${overlay}</g>`;
    case 'beach': return overlay;
    default: return overlay;
  }
}

// live face marks: the mouth and tears come alive, each in its own way, eased and unhurried
function liveFaceMarks(p, r) {
  const fx = (v) => (+v).toFixed(2), cx = 300, cy = p.mouthCy || 295, ph = fx(r() * 3);
  const ez = (n) => Array(n - 1).fill('0.45 0 0.55 1').join(';');
  const sc = (vals, keys, dur) => `<g transform="translate(${cx} ${cy})"><g><animateTransform attributeName="transform" type="scale" values="${vals}" keyTimes="${keys}" calcMode="spline" keySplines="${ez(vals.split(';').length)}" dur="${dur}s" begin="-${ph}s" repeatCount="indefinite"/><g transform="translate(${-cx} ${-cy})">`;
  let m = p.mouth || '';
  const id = p.mouthId;
  if (id === 'waveform') {                                                                                                          // the trace changes shape like a live signal
    const xs = [-50, -38, -26, -14, -2, 10, 22, 34, 46, 50], frames = [];
    for (let k = 0; k < 4; k++) frames.push(xs.map((dx, i) => `${i ? 'L' : 'M'} ${cx + dx} ${fx(cy + (i === 0 || i === xs.length - 1 ? 0 : (r() - 0.5) * 30))}`).join(' '));
    frames[0] = (m.match(/ d="([^"]*)"/) || [])[1] || frames[0]; // starts and ends on the still shape
    frames.push(frames[0]);
    m = m.replace('/>', `><animate attributeName="d" values="${frames.join(';')}" keyTimes="0;.25;.5;.75;1" calcMode="spline" keySplines="${ez(5)}" dur="${fx(2.4 + r() * 1.2)}s" begin="-${ph}s" repeatCount="indefinite"/></path>`);
  }
  else if (id === 'grin' || id === 'fangs') m = sc('1 1;1 1;1 .82;1 1;1 1', '0;.55;.68;.8;1', fx(3 + r() * 1.5)) + m + '</g></g></g>';   // a clench now and then
  else if (id === 'shout') m = sc('1 1;1.06 1.14;1 1', '0;.5;1', fx(2 + r())) + m + '</g></g></g>';                                     // the shout swells
  else if (id === 'zipper') m = `<g><animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -2;0 0" keyTimes="0;.6;.75;1" calcMode="spline" keySplines="${ez(4)}" dur="${fx(3 + r())}s" begin="-${ph}s" repeatCount="indefinite"/>${m}</g>`;
  else if (id === 'stitched') m = `<g><animateTransform attributeName="transform" type="rotate" values="-3 ${cx} ${cy};3 ${cx} ${cy};-3 ${cx} ${cy}" keyTimes="0;.5;1" calcMode="spline" keySplines="${ez(3)}" dur="${fx(3.5 + r() * 1.5)}s" begin="-${ph}s" repeatCount="indefinite"/>${m}</g>`;
  else if (id === 'dot_row' || id === 'circuit_grid') {                                                                                // the dots / cells light up in a slow running wave
    let i = 0; const dur = fx(2.4 + r() * 1.2), n = id === 'dot_row' ? 6 : 5;
    m = m.replace(/<(circle|rect) ([^>]*?)\/>/g, (all, tag, at) => { const k = (i++) % n; return `<${tag} ${at}><animate attributeName="opacity" values=".9;.25;.9" keyTimes="0;.5;1" calcMode="spline" keySplines="${ez(3)}" dur="${dur}s" begin="-${fx(+ph + (n - k) * dur / n)}s" repeatCount="indefinite"/></${tag}>`; });
  }
  // tears slide down a little and fade, then well up again
  const t = p.tears ? `<g><animateTransform attributeName="transform" type="translate" values="0 -4;0 8" dur="${fx(2.2 + r())}s" begin="-${ph}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.2;.75;1" dur="${fx(2.2 + r())}s" begin="-${ph}s" repeatCount="indefinite"/>${p.tears}</g>` : '';
  return `<g transform="translate(0 -8)">${m}</g>${t}`;
}

// live body movement: the whole figure moves gently from its base (the head's own movement rides on top).
// One of: breathe, sway, stretch, lean, shuffle; eased, slow and small. The figure is cropped at the bottom of the
// canvas, so every move keeps that base edge planted (skew and scale from the base, never rotate or lift). Same { open, close } shape as liveHeadMove.
var LIVE_BODY_MOVES = ['breathe', 'sway', 'stretch', 'lean', 'shuffle'];
function liveBodyMove(r, px, py, neckY) {
  const kind = LIVE_BODY_MOVES[Math.floor(r() * LIVE_BODY_MOVES.length)], ph = (r() * 3).toFixed(2), fx = (v) => (+v).toFixed(2);
  const ez = (n) => Array(n - 1).fill('0.45 0 0.55 1').join(';');
  const an = (type, vals, keys, dur) => `<animateTransform attributeName="transform" type="${type}" values="${vals.join(';')}" keyTimes="${keys}" calcMode="spline" keySplines="${ez(vals.length)}" dur="${dur}s" begin="-${ph}s" repeatCount="indefinite"/>`;
  const at = (inner) => `<g transform="translate(${fx(px)} ${fx(py)})"><g>${inner}<g transform="translate(${fx(-px)} ${fx(-py)})">`;
  const a = 1.2 + r() * 1.3, d = fx(3.5 + r() * 2.5), h = py - (neckY == null ? py : neckY);
  // each move: its transform values, plus where that puts the top of the neck (so the head can follow without being skewed)
  let type, vals, neck, keys, dur;
  const tan = (deg) => Math.tan(deg * Math.PI / 180);
  switch (kind) {
    case 'breathe': { const sy = 1 + a * 0.016; type = 'scale'; vals = ['1 1', `${fx(1 + a * 0.008)} ${fx(sy)}`, '1 1']; neck = ['0 0', `0 ${fx(-h * (sy - 1))}`, '0 0']; keys = '0;.45;1'; dur = d; break; } // chest rises and falls
    case 'sway': { const v = [-a * 1.6, a * 1.6, -a * 1.6]; type = 'skewX'; vals = v.map(fx); neck = v.map(t => `${fx(-h * tan(t))} 0`); keys = '0;.5;1'; dur = d; break; } // rocks over a planted base
    case 'stretch': { const sy = 1 + a * 0.022; type = 'scale'; vals = ['1 1', `${fx(1 - a * 0.006)} ${fx(sy)}`, '1 1', '1 1']; neck = ['0 0', `0 ${fx(-h * (sy - 1))}`, '0 0', '0 0']; keys = '0;.3;.6;1'; dur = fx(2.4 + r()); break; } // a springy little stretch up
    case 'lean': { const v = [0, -a * 2, -a * 2, a * 2, a * 2, 0]; type = 'skewX'; vals = v.map(fx); neck = v.map(t => `${fx(-h * tan(t))} 0`); keys = '0;.15;.4;.55;.8;1'; dur = fx(6 + r() * 3); break; } // leans one way, holds, then the other
    default: { type = 'translate'; vals = ['0 0', `${fx(-3 - a)} 0`, `${fx(3 + a)} 0`, '0 0']; neck = vals; keys = '0;.3;.7;1'; dur = fx(4 + r() * 2); break; } // shuffles side to side
  }
  // in and out: on top of the side-to-side moves, the figure slowly comes a little toward the viewer and
  // back (a gentle scale from its base), on its own slower rhythm. Breathe already does this.
  let io = '', ioClose = '', ioFollow = '', ioFollowClose = '';
  if (kind !== 'breathe') {
    const z = 1 + 0.018 + r() * 0.012, iod = fx(5 + r() * 3);
    io = at(an('scale', ['1 1', `${fx(z)} ${fx(z)}`, '1 1'], '0;.5;1', iod)); ioClose = '</g></g></g>';
    ioFollow = `<g>${an('translate', ['0 0', `0 ${fx(-h * (z - 1))}`, '0 0'], '0;.5;1', iod)}<g>`; ioFollowClose = '</g></g>';
  }
  return {
    kind,
    open: `<g data-body="${kind}">` + io + at(an(type, vals, keys, dur)), close: '</g></g></g>' + ioClose + '</g>',
    // the head rides on the neck: it moves with the neck top but keeps its own shape and its own movement
    follow: { open: `<g data-follow="${kind}">${ioFollow}${an('translate', neck, keys, dur)}<g>`, close: '</g>' + ioFollowClose + '</g>' }
  };
}

function composeFreqo(p, seed, index) {
  const r = mulberry32(((seed ?? 0) * 7919 + (index | 0) * 104729 + 77) >>> 0);
  const uid = 'd' + (seed ?? 0) + '_' + index;
  const tilt = ((r() - 0.5) * 9).toFixed(2);              // head cocked left / right
  const headScale = (0.94 + r() * 0.14).toFixed(3);          // small-headed to big-headed
  const bodyScaleX = (p.wide ? 1.18 + r() * 0.08 : 0.86 + r() * 0.26).toFixed(3); // lanky to stocky; 'wide' build is a broad bell
  const slouch = ((r() - 0.5) * (p.wide ? 6 : 18)).toFixed(1);              // body drifts off-centre a little
  const faceScale = 1.1;                                    // eyes + mouth drawn bigger; anchored at the mouth line so the mouth never slides toward the chin
  const INKS = ['#ff48b0', '#0078bf', '#00a95c', '#ff6c2f', '#765ba7', '#ffb511'];
  const ink2 = INKS[Math.floor(r() * INKS.length)];
  // full animated SVG: colours are pre-lifted (vivid) instead of using the vv filter, so the tint ink is lifted too
  const tnInk = p.live === true ? vividHex(ink2) : ink2;
  const mis = [(1.5 + r() * 3) * (r() < 0.5 ? -1 : 1), (1 + r() * 2.5) * (r() < 0.5 ? -1 : 1)];
  const lightLeft = r() < 0.5;
  // live: the antenna comes off the printed head and moves on the live layer (sways from its base, the tip bobs)
  let head = p.head, antLayer = '';
  if (p.live) {
    const m = /<g data-ant="1">([\s\S]*?)<\/g>/.exec(head);
    if (m) {
      head = head.replace(m[0], '');
      const dur = (1.8 + r() * 1.4).toFixed(2), ph = (r() * 2).toFixed(2);
      const sway = `<animateTransform attributeName="transform" type="rotate" values="-8 300 87;9 300 87;-5 300 87;-8 300 87" keyTimes="0;0.45;0.75;1" dur="${dur}s" begin="-${ph}s" repeatCount="indefinite"/>`;
      const bob = `<animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 1;0 0" dur="${(dur * 0.5).toFixed(2)}s" begin="-${ph}s" repeatCount="indefinite"/>`;
      antLayer = `<g filter="url(#ol${uid})"><g transform="translate(${slouch} 0)"><g transform="translate(300 330) rotate(${tilt}) scale(${headScale}) translate(-300 -330)"><g>${sway}<g>${bob}${m[1]}</g></g></g></g></g>`;
    }
  }
  // split heads: each eye moves out with its own half of the head and is trimmed at the split, so an eye
  // (spirals, big glows) never crosses the gap. A single centred eye (cyclops) stays as it is.
  const splitHead = /data-split="1"/.test(p.head);
  const eyes = splitHead && !p.oneEye
    ? `<clipPath id="el${uid}"><rect x="0" y="0" width="297" height="600"/></clipPath><clipPath id="er${uid}"><rect x="303" y="0" width="297" height="600"/></clipPath>`
      + `<g transform="translate(-18 0)"><g clip-path="url(#el${uid})">${p.eyes}</g></g><g transform="translate(18 0)"><g clip-path="url(#er${uid})">${p.eyes}</g></g>`
    : p.eyes;
  // live (animated gallery / exports): the moving eyes are drawn on a layer above the hand-printed
  // filters, so the costly texture never has to be redrawn while they move
  const faceT = `translate(300 292) scale(${faceScale}) translate(-300 -292)`;
  const face = p.live ? '' : `<g transform="${faceT}">${eyes}<g transform="translate(0 -8)">${p.mouth}</g>${p.tears || ''}</g>`;
  const marks = p.live ? liveFaceMarks(p, mulberry32(((seed ?? 0) * 6151 + (index | 0) * 211 + 33) >>> 0)) : '';
  const headT = `translate(300 330) rotate(${tilt}) scale(${headScale}) translate(-300 -330)`;
  // live: the head gets one of the shared head movements (own seeded stream: the still art never changes).
  // hmIn moves the head inside the slouched figure; hmAbs is the same move for layers drawn in page coordinates.
  const hmSeed = ((seed ?? 0) * 7717 + (index | 0) * 131 + 1019) >>> 0;
  // body movement from the feet (the bottom of the canvas); in-figure and page-coordinate copies, same timing
  const bmSeed = ((seed ?? 0) * 4111 + (index | 0) * 173 + 2029) >>> 0;
  // body movements are switched off (only the head and face animate); set BODY_MOVES to true to bring them back
  const BODY_MOVES = false;
  const bmIn = p.live && BODY_MOVES ? liveBodyMove(mulberry32(bmSeed), 300, 600, 346) : null;
  const bmAbs = p.live && BODY_MOVES ? liveBodyMove(mulberry32(bmSeed), 300 + (+slouch), 600, 346) : null;
  // the head never repeats the body's kind of motion (a swaying body gets a nodding head, not a swaying one)
  const LIKE_BODY = { breathe: ['nod'], sway: ['sway', 'tick_tock'], stretch: ['hop', 'nod'], lean: ['sway', 'tick_tock', 'look_around'], shuffle: ['look_around', 'shake'] };
  const avoid = bmIn ? LIKE_BODY[bmIn.kind] : null;
  const hmIn = p.live ? liveHeadMove(mulberry32(hmSeed), 300, 346, 1.25, 0.8, avoid) : null;
  const hmAbs = p.live ? liveHeadMove(mulberry32(hmSeed), 300 + (+slouch), 346, 1.25, 0.8, avoid) : null;
  const headGrp0 = `<g transform="${headT}">${head}${face}</g>`;
  const headGrp = hmIn ? hmIn.open + headGrp0 + hmIn.close : headGrp0;
  const bodyGrp = `<g transform="translate(300 0) scale(${bodyScaleX} 1) translate(-300 0)">${p.body}</g>`;
  // split heads: keep the neck/collar out of the gap so the split reads as a clean opening
  const split = /data-split="1"/.test(p.head);
  const gapClip = split ? `<clipPath id="gc${uid}"><rect x="0" y="0" width="282" height="600"/><rect x="318" y="0" width="282" height="600"/><rect x="0" y="346" width="600" height="254"/></clipPath>` : '';
  // the whole figure drifts together, so the neck always stays centred under the head
  const character = `<g id="ch${uid}"><g transform="translate(${slouch} 0)">${bmIn ? bmIn.open : ''}${split ? `<g clip-path="url(#gc${uid})">${bodyGrp}</g>` : bodyGrp}${bmIn ? bmIn.close + bmIn.follow.open : ''}${headGrp}${bmIn ? bmIn.follow.close : ''}</g></g>`;
  const defs = `<defs>${gapClip}
<filter id="wb${uid}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="${(index % 89) + 3}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="ol${uid}" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="4" result="d"/><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="${(index % 53) + 7}" result="n"/><feDisplacementMap in="d" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G" result="dw"/><feFlood flood-color="#17120f"/><feComposite in2="dw" operator="in" result="ink"/><feMerge><feMergeNode in="ink"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="sh${uid}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="7"/><feComponentTransfer><feFuncA type="linear" slope="0.32"/></feComponentTransfer></filter>
<filter id="wt${uid}"><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter>
<filter id="tn${uid}"><feColorMatrix type="matrix" values="0 0 0 0 ${parseInt(tnInk.slice(1, 3), 16) / 255}  0 0 0 0 ${parseInt(tnInk.slice(3, 5), 16) / 255}  0 0 0 0 ${parseInt(tnInk.slice(5, 7), 16) / 255}  0 0 0 1 0"/></filter>
<filter id="gr${uid}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="${(index % 97) + 1}"/><feColorMatrix type="matrix" values="0 0 0 0 0.09  0 0 0 0 0.07  0 0 0 0 0.06  0 0 0 -1.4 0.95"/></filter>
<filter id="vv${uid}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="1.22"/><feComponentTransfer><feFuncR type="linear" slope="1.09" intercept="-0.03"/><feFuncG type="linear" slope="1.09" intercept="-0.03"/><feFuncB type="linear" slope="1.09" intercept="-0.03"/></feComponentTransfer></filter>
<pattern id="ht${uid}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="3.5" cy="3.5" r="1.55" fill="#17120f"/></pattern>
<linearGradient id="sg${uid}" x1="${lightLeft ? 0 : 1}" y1="0" x2="${lightLeft ? 1 : 0}" y2="0.25"><stop offset="0.38" stop-color="#000"/><stop offset="0.75" stop-color="#000" stop-opacity="0"/></linearGradient>
<mask id="hm${uid}" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="600"><use href="#ch${uid}" filter="url(#wt${uid})"/><rect width="600" height="600" fill="url(#sg${uid})"/></mask>
</defs>`;
  const bgHints = { fall: p.bgPattern === 'snow' };
  if (p.live === 'parts') {
    // gallery tiles: the character (with its print texture) is rasterised once on a transparent
    // background by the page; the scene behind it and the eyes on top stay live and cheap to animate
    // the body and the head are rasterised separately, so the head can move on its own above the body
    const printed = (ch, over, grain) => `<svg width="600" height="600" viewBox="0 0 600 600" xmlns="http://www.w3.org/2000/svg">${defs}
<g filter="url(#vv${uid})">
<g transform="translate(${lightLeft ? 16 : -16} 10)" filter="url(#sh${uid})">${ch.replace(/id="ch[^"]*"/, '')}</g>
<g transform="translate(${mis[0].toFixed(1)} ${mis[1].toFixed(1)})" filter="url(#tn${uid})" opacity="0.38">${ch.replace(/id="ch[^"]*"/, '')}</g>
<g filter="url(#wb${uid})"><g filter="url(#ol${uid})">${ch}</g><rect width="600" height="600" fill="url(#ht${uid})" mask="url(#hm${uid})" opacity="0.3"/></g>
${over}
</g>
${grain ? `<rect width="600" height="600" filter="url(#gr${uid})" opacity="0.22"/>` : ''}
</svg>`;
    const bodyOnly = `<g id="ch${uid}"><g transform="translate(${slouch} 0)">${split ? `<g clip-path="url(#gc${uid})">${bodyGrp}</g>` : bodyGrp}</g></g>`;
    const headOnly = `<g id="ch${uid}"><g transform="translate(${slouch} 0)">${headGrp0}</g></g>`;
    const char = printed(bodyOnly, p.overlay || '', true);
    const headChar = printed(headOnly, '', false);
    const vv = (/<filter id="vv[^]*?<\/filter>/.exec(defs) || [''])[0];
    // colour lift baked into the colours (exact sRGB maths of the vv filter), so no filter runs per frame
    const scene = vivid(`<rect width="600" height="600" fill="${p.bgFill}"/>${sceneMotion(p.bgPattern, liveBg(p.bgOverlay, seed, index, bgHints), seed, index)}${ambientBg(0, 0, 600, 600, uid, seed, index)}`);
    // eyes get the same hand-wobble as the still art (same noise, in the same place)
    const wb = (/<filter id="wb[^]*?<\/filter>/.exec(defs) || [''])[0];
    const ol = (/<filter id="ol[^]*?<\/filter>/.exec(defs) || [''])[0];
    return { char, headChar, move: hmAbs, bodyMove: bmAbs, scene, eyes: `<defs>${wb}${ol}</defs><g filter="url(#wb${uid})">` + vivid(antLayer) + vivid(`<g transform="translate(${slouch} 0)"><g transform="${headT}"><g transform="${faceT}">${eyes}${marks}</g></g></g>`) + '</g>' };
  }
  const body3 = `<g transform="translate(${lightLeft ? 16 : -16} 10)" filter="url(#sh${uid})">${character.replace(/id="ch[^"]*"/, '')}</g>
<g transform="translate(${mis[0].toFixed(1)} ${mis[1].toFixed(1)})" filter="url(#tn${uid})" opacity="0.38">${character.replace(/id="ch[^"]*"/, '')}</g>
<g filter="url(#wb${uid})"><g filter="url(#ol${uid})">${character}</g><rect width="600" height="600" fill="url(#ht${uid})" mask="url(#hm${uid})" opacity="0.3"/></g>
${p.overlay || ''}`;
  if (p.live) {
    // full animated SVG (viewer fallback, SVG / OpenSea exports): the vv colour lift is baked into the colours
    // (exact sRGB maths) instead of a filter. Safari skips that filter in inline / animated SVG, which made the
    // animated art look duller than the still art there; baked colours look the same in every browser.
    return `<svg width="600" height="600" viewBox="0 0 600 600" xmlns="http://www.w3.org/2000/svg">${vivid(defs)}
<g><rect width="600" height="600" fill="${vivid(p.bgFill)}"/>${vivid(sceneMotion(p.bgPattern, liveBg(p.bgOverlay, seed, index, bgHints), seed, index) + ambientBg(0, 0, 600, 600, uid, seed, index))}
${vivid(body3)}
</g>${bmAbs ? bmAbs.follow.open : ''}${hmAbs.open}${vivid(antLayer)}${vivid(`<g transform="translate(${slouch} 0)"><g transform="${headT}"><g transform="${faceT}">${eyes}${marks}</g></g></g>`)}${hmAbs.close}${bmAbs ? bmAbs.follow.close : ''}
<rect width="600" height="600" filter="url(#gr${uid})" opacity="0.22"/>
</svg>`;
  }
  return `<svg width="600" height="600" viewBox="0 0 600 600" xmlns="http://www.w3.org/2000/svg">${defs}
<g filter="url(#vv${uid})"><rect width="600" height="600" fill="${p.bgFill}"/>
${p.bgOverlay}
${body3}
</g>
<rect width="600" height="600" filter="url(#gr${uid})" opacity="0.22"/>
</svg>`;
}

function generatePiece(index, seed, tier, opts) {
  const rng = mulberry32((seed ?? 0) * 100003 + index);
  const t = tier || 'any';
  const animate = !!(opts && opts.animate);

  let background   = pickByRarity(rng, TRAITS.background, t);
  if (opts && opts.isOneOfOne && ONE_OF_ONE_EXCLUDED_BACKGROUNDS.includes(background.id)) {
    const altPool = TRAITS.background.filter(b => !ONE_OF_ONE_EXCLUDED_BACKGROUNDS.includes(b.id));
    background = pickByRarity(rng, altPool, t);
  }
  const body       = featureBody(pickByRarity(rng, TRAITS.body, t), seed, index);
  const bodyColor  = pickByRarity(rng, TRAITS.bodyColor, t);
  const size       = pickByRarity(rng, TRAITS.size, t);
  const headShape  = pickByRarity(rng, TRAITS.headShape, t);
  let headColor    = pickByRarity(rng, TRAITS.headColor, t);
  headColor = rerollTraitIfClashing(rng, { background: background.id }, 'headColor', headColor, TRAITS.headColor, t);
  // Black head + black body is reserved for 1/1 pieces specifically —
  // ordinary generatePiece() calls disallow it outright (default, no opt-in
  // needed); the UI passes opts.allowBlackCombo only when actually building
  // a 1/1 piece. Even then, pairing it with a dark background too is
  // avoided regardless — an all-black piece on an all-black background
  // loses all definition, which isn't something being 1/1 should excuse.
  if (BLACK_BODY_COLORS.includes(bodyColor.id) && BLACK_HEAD_COLORS.includes(headColor.id)) {
    const allowed = !!(opts && opts.allowBlackCombo) && !DARK_BACKGROUNDS_FOR_BLACK_COMBO.includes(background.id);
    if (!allowed) {
      const altPool = TRAITS.headColor.filter(c => !BLACK_HEAD_COLORS.includes(c.id));
      headColor = pickByRarity(rng, altPool, t);
    }
  }
  headColor = fixHeadColor(headColor, seed, index); // plum retired
  let eyeShape     = pickByRarity(rng, TRAITS.eyeShape, t);
  eyeShape = rerollTraitIfClashing(rng, { size: size.id }, 'eyeShape', eyeShape, TRAITS.eyeShape, t);
  const eyeColor   = pickByRarity(rng, TRAITS.eyeColor, t);
  let mouth        = pickByRarity(rng, TRAITS.mouth, t);
  mouth = rerollTraitIfClashing(rng, { headShape: headShape.id, eyeShape: eyeShape.id, eyeColor: eyeColor.id }, 'mouth', mouth, TRAITS.mouth, t);
  mouth = fixSplitMouth(mouth, headShape.id, seed, index);
  let accessory    = pickByRarity(rng, TRAITS.accessory, t);
  accessory = rerollTraitIfClashing(rng, { headShape: headShape.id, size: size.id, eyeShape: eyeShape.id, mouth: mouth.id }, 'accessory', accessory, TRAITS.accessory, t);

  // independent timing stream (different multiplier) — keeps trait selection stable
  const animRng = animate ? mulberry32((seed ?? 0) * 70001 + index * 9973 + 1) : null;
  const eyeOpts = { noMouth: mouth.id === 'none' };
  if (animate) { eyeOpts.animate = true; eyeOpts.rng = animRng; eyeOpts.headColor = headColor.hex; }

  // same rng draw order as before (background overlay, head, accessory) so every trait and scene is seed-stable
  const bgOverlay = backgroundOverlay(rng, background.pattern);
  const bodyPart = bodyMarkup(body.id, bodyColor.hex, background.fill);
  const headPart = headMarkup(headShape.id, headColor.hex, rng, background.fill);
  const accessoryPart = accessoryMarkup(rng, accessory.id, { eyeShape: eyeShape.id, eyeR: size.eyeR, noMouth: eyeOpts.noMouth });
  const tears = accessory.id === 'tears';
  const build = pickBuild(seed, index);
  const svg = composeFreqo({ live: animate, bgPattern: background.pattern, oneEye: eyeShape.id === 'cyclops', wide: build.id === 'wide', bgFill: background.fill, bgOverlay, body: bodyPart, head: headPart,
    eyes: eyesMarkup(eyeShape.id, eyeColor.hex, size.eyeR, size.glowR, eyeOpts), mouth: mouthMarkup(mouth.id, headShape.id),
    tears: tears ? accessoryPart : '', overlay: tears ? '' : accessoryPart,
    mouthId: mouth.id, mouthCy: (headShape.id === 'monitor' || headShape.id === 'vented') ? 285 : 295 }, seed, index);

  return {
    index,
    svg,
    tier: t,
    traits: {
      background: background.id, body: body.id, build: build.id, bodyColor: bodyColor.id, size: size.id,
      headShape: headShape.id, headColor: headColor.id,
      eyeShape: eyeShape.id, eyeColor: eyeColor.id,
      mouth: mouth.id, accessory: accessory.id
    },
    rarity: {
      background: background.rarity, body: body.rarity, build: build.rarity, bodyColor: bodyColor.rarity, size: size.rarity,
      headShape: headShape.rarity, headColor: headColor.rarity,
      eyeShape: eyeShape.rarity, eyeColor: eyeColor.rarity,
      mouth: mouth.rarity, accessory: accessory.rarity
    }
  };
}

function generateBatch(count, seed, tier, opts) {
  const out = [];
  for (let i = 1; i <= count; i++) out.push(generatePiece(i, seed, tier, opts));
  return out;
}

// ---------- export ----------

// ---------- unique character names ----------
// Every piece in a collection gets its own name. Names are a bijective shuffle of
// FIRST x LAST (an affine permutation mod N, keyed by the seed), so within one
// collection no two pieces can ever share a name. Past N pieces a roman numeral
// is appended (II, III, ...), which keeps them unique at any supply.
const NAME_PARTS = (function () {
  // real-sounding names: everyday first names (or street nicknames / dog names) with real surnames
  const FIRST = ["Ada", "Agnes", "Albert", "Alma", "Arthur", "Beatrice", "Bernard", "Clara", "Cecil", "Cora", "Dorothy", "Edgar", "Edith", "Elias", "Eliza", "Esther", "Felix", "Florence", "Frances", "Gilbert", "Grace", "Harold", "Hazel", "Henry", "Ida", "Irene", "Isaac", "Jasper", "June", "Leonard", "Lillian", "Louis", "Mabel", "Martha", "Milo", "Nora", "Oscar", "Otis", "Pearl", "Ruth", "Silas", "Stella", "Theo", "Vera", "Walter", "Wesley", "Willa", "Winston", "Ezra", "Iris", "Ivy", "Rosa", "Mae", "Ray", "Earl", "Hugo", "Leo", "Ruby", "Vivian", "Norman"];
  const LAST = ["Abbott", "Archer", "Bailey", "Barnes", "Bennett", "Blake", "Boyd", "Briggs", "Brooks", "Burke", "Carter", "Chandler", "Clarke", "Cole", "Collins", "Conway", "Cooper", "Crane", "Cross", "Daly", "Dawson", "Dixon", "Doyle", "Drake", "Dunn", "Ellis", "Evans", "Fisher", "Fleming", "Flynn", "Ford", "Foster", "Fox", "Garrett", "Gibbs", "Graves", "Gray", "Hale", "Hayes", "Holt", "Hughes", "Hunt", "Keller", "Kemp", "Knox", "Lane", "Logan", "Lowe", "Lynch", "Mack", "Marsh", "Mason", "Mercer", "Miles", "Moss", "Murphy", "Nash", "Novak", "Oakes", "Owens", "Parker", "Pike", "Porter", "Price", "Quinn", "Reed", "Reyes", "Rhodes", "Riley", "Rowe", "Russo", "Ryan", "Sawyer", "Shaw", "Sloan", "Stone", "Sutton", "Tate", "Thorne", "Tucker", "Vance", "Wade", "Walsh", "Ward", "Webb", "Wells", "West", "Wolfe", "Wren", "Young", "Kowalski", "Delgado", "Okafor", "Moreno", "Petrov", "Lindqvist", "Nakamura", "O'Brien", "Castillo", "Fontaine", "Varga", "Hollis"];
  return { first: FIRST, last: LAST };
})();
function characterName(index, seed) {
  const F = NAME_PARTS.first, L = NAME_PARTS.last, N = F.length * L.length;
  let h = ((seed >>> 0) ^ 0x9e3779b9) >>> 0;
  const next = () => { h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = (h ^ (h + Math.imul(h ^ (h >>> 7), 0x297a2d39))) >>> 0; return (h ^ (h >>> 14)) >>> 0; };
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  let a = (next() % (N - 1)) + 1; while (gcd(a, N) !== 1) a = (a % (N - 1)) + 1;
  const b = next() % N;
  const i0 = Math.max(0, (index | 0) - 1), k = i0 % N, cycle = Math.floor(i0 / N);
  const m = (a * k + b) % N;
  // second mixing round (bijective per row/column) so neighbouring pieces don't read alphabetically
  const nF = F.length, nL = L.length;
  let c = (next() % (nF - 1)) + 1; while (gcd(c, nF) !== 1) c = (c % (nF - 1)) + 1;
  let d = (next() % (nL - 1)) + 1; while (gcd(d, nL) !== 1) d = (d % (nL - 1)) + 1;
  // first names cycle through the whole list before any repeats (k mod nF is a bijection), and each
  // block of nF pieces gets a fresh surname shuffle: (k mod nF, k div nF) -> (first, last) stays one-to-one
  void m;
  const fi = (c * (k % nF) + b) % nF;
  let e = (next() % (nL - 1)) + 1; while (gcd(e, nL) !== 1) e = (e % (nL - 1)) + 1; // coprime, so surnames spread evenly
  const li = (d * Math.floor(k / nF) + e * fi + b) % nL;
  const roman = (n) => { let r = '', v = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']]; for (const [x, s] of v) while (n >= x) { r += s; n -= x; } return r; };
  return F[fi] + ' ' + L[li] + (cycle ? ' ' + roman(cycle + 1) : '');
}

const api = { characterName,
  generatePiece, generateBatch, TRAITS, TIER_FALLBACK,
  mulberry32, weightedPick, pickByRarity, shade,
  featureBody, fixHeadColor, fixSplitMouth, pickBuild, bodyMarkup, headMarkup, eyesMarkup, mouthMarkup, backgroundOverlay, accessoryMarkup, composeFreqo,
  BLACK_HEAD_COLORS, BLACK_BODY_COLORS, DARK_BACKGROUNDS_FOR_BLACK_COMBO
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

if (typeof module !== 'undefined' && module.exports) {
  module.exports = api;
} else if (typeof window !== 'undefined') {
  window.ArtGen = api;
}
