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
    { id: 'exosuit',    weight: 14, rarity: 'rare' },
    // v10 jackets, added alongside the classic bodies above. The classic body is rolled exactly as before;
    // dressBody() then puts ~35% of pieces into a jacket on its own seeded stream (other pieces unchanged)
    { id: 'field_jacket', weight: 30, rarity: 'common', jacket: true },
    { id: 'bomber',       weight: 16, rarity: 'common', jacket: true },
    { id: 'puffer',       weight: 14, rarity: 'common', jacket: true },
    { id: 'zip_hoodie',   weight: 12, rarity: 'uncommon', jacket: true },
    { id: 'utility_vest', weight: 12, rarity: 'uncommon', jacket: true },
    { id: 'kimono',       weight: 8,  rarity: 'uncommon', jacket: true },
    { id: 'poncho',       weight: 6,  rarity: 'rare', jacket: true },
    { id: 'armor',        weight: 6,  rarity: 'rare', jacket: true },
    { id: 'spacesuit',    weight: 5,  rarity: 'rare', jacket: true }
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
  size: [
    { id: 'small',  weight: 34, eyeR: 24, glowR: [31, 38], rarity: 'common' },
    { id: 'medium', weight: 33, eyeR: 32, glowR: [39, 46], rarity: 'common' },
    { id: 'large',  weight: 33, eyeR: 40, glowR: [47, 54], rarity: 'uncommon' }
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
    { id: 'plum',      hex: '#2a1830', weight: 14, rarity: 'uncommon' },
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
const FEATURE_BODIES = ['tattered', 'armored', 'exosuit'];
function dressBody(body, seed, index, tier) {
  const r = mulberry32(((seed ?? 0) * 100003 + (index | 0) * 7 + 517) >>> 0);
  if (r() >= 0.35) return body;
  return pickByRarity(r, TRAITS.body.filter(b => b.jacket), tier);
}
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
// ---------- v10 outfits: illustrated jackets instead of plain bell bodies ----------
// Broad-shouldered torso cropped at the bottom of the frame, a dark neck, and per-outfit
// detail (zips, quilting, pockets, straps, plates) in one ink colour. The body trait keeps its
// 8 roll slots (same weights) so existing seeds keep every other trait.
const OUT_INK = '#17120f';
function outfitMarkup(id, hex) {
  const dk = shade(hex, -28), dk2 = shade(hex, -45), lt = shade(hex, 22), lt2 = shade(hex, 40);
  const lightCloth = luma(hex) > 150;
  const line = (d, w = 2.4, op = 1, col = OUT_INK) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
  const fill = (d, c, op = 1, stroke = true) => `<path d="${d}" fill="${c}" opacity="${op}"${stroke ? ` stroke="${OUT_INK}" stroke-width="2.4" stroke-linejoin="round"` : ''}/>`;
  const neck = `<path d="M 284 300 L 316 300 L 318 378 L 282 378 Z" fill="#0d0b0c"/>`;
  // standard jacket silhouette + soft form shading (light from the upper left)
  const S = 'M 112 600 L 118 500 Q 124 420 194 398 L 262 376 Q 300 392 338 376 L 406 398 Q 476 420 482 500 L 488 600 Z';
  const shadeR = `<path d="M 360 388 L 406 398 Q 476 420 482 500 L 488 600 L 380 600 Q 392 500 360 388 Z" fill="${dk}" opacity="0.55"/>`;
  const shadeL = `<path d="M 150 420 Q 196 398 232 392 Q 200 430 196 480 Q 170 470 150 420 Z" fill="${lt}" opacity="0.5"/>`;
  const arms = line('M 186 404 Q 170 480 176 600', 2.2, 0.8) + line('M 414 404 Q 430 480 424 600', 2.2, 0.8);
  const folds = line('M 150 520 Q 160 540 156 566', 1.6, 0.45) + line('M 446 512 Q 438 540 444 570', 1.6, 0.45) + line('M 214 560 Q 226 576 222 596', 1.4, 0.4);
  const body = (c = hex) => fill(S, c) + shadeR + shadeL;
  const zip = (x = 300, y0 = 392) => line(`M ${x} ${y0} L ${x} 600`, 3.2) + line(`M ${x - 3} ${y0 + 6} L ${x - 3} 600`, 1, 0.5, lt2) +
    `<rect x="${x - 4}" y="${y0 + 22}" width="8" height="15" rx="2" fill="#c9b27a" stroke="${OUT_INK}" stroke-width="1.6"/>`;
  const patch = (x, y, w, h, c, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${c}" stroke="${OUT_INK}" stroke-width="2"/>${extra}`;
  const pocket = (x, y, w, h) => patch(x, y, w, h, dk) + line(`M ${x} ${y + 12} L ${x + w} ${y + 12}`, 2) + `<circle cx="${x + w / 2}" cy="${y + 6}" r="2.4" fill="#c9b27a" stroke="${OUT_INK}" stroke-width="1.2"/>`;
  let s = '';
  switch (id) {
    case 'field_jacket': { // the reference look: raglan seams, stitched chest yoke, flap pockets, zip
      s += body() + folds;
      s += line('M 262 378 Q 222 420 176 470', 2.2, 0.85) + line('M 338 378 Q 378 420 424 470', 2.2, 0.85);
      s += line('M 176 470 Q 166 530 170 600', 2, 0.6) + line('M 424 470 Q 434 530 430 600', 2, 0.6);
      s += fill('M 212 430 Q 300 448 388 430 L 392 462 Q 300 480 208 462 Z', dk);
      for (const y of [440, 452]) s += line(`M 214 ${y} Q 300 ${y + 18} 386 ${y}`, 1.1, 0.7, lt2);
      s += pocket(222, 476, 52, 46) + pocket(326, 476, 52, 46);
      s += line('M 228 486 L 268 486 M 332 486 L 372 486', 1, 0.6, lt2);
      s += zip(300, 396);
      s += fill('M 256 372 Q 300 398 344 372 L 350 388 Q 300 414 250 388 Z', dk2);
      s += `<rect x="128" y="488" width="30" height="22" rx="3" fill="${dk2}" stroke="${OUT_INK}" stroke-width="2"/>` + `<rect x="442" y="488" width="30" height="22" rx="3" fill="${dk2}" stroke="${OUT_INK}" stroke-width="2"/>`;
      s += line('M 140 540 Q 150 552 146 570 M 452 536 Q 444 552 450 572 M 250 560 Q 262 574 256 592 M 350 562 Q 340 576 346 594', 1.5, 0.45);
      break;
    }
    case 'bomber': { // ribbed collar, centre zip, chest patches, sleeve pocket
      s += body() + arms + folds;
      s += fill('M 246 380 Q 300 412 354 380 L 362 396 Q 300 430 238 396 Z', dk2);
      for (let i = 0; i < 9; i++) { const x = 252 + i * 12; s += line(`M ${x} ${388 + Math.abs(i - 4) * -1.5 + 6} L ${x + 2} ${398 + (4 - Math.abs(i - 4)) * 2.2}`, 1.2, 0.55, lt); }
      s += zip(300, 404);
      s += patch(222, 440, 46, 30, '#c9b27a', `<circle cx="245" cy="455" r="8" fill="none" stroke="${OUT_INK}" stroke-width="1.8"/><path d="M 241 455 L 249 455 M 245 451 L 245 459" stroke="${OUT_INK}" stroke-width="1.6"/>`);
      s += patch(334, 446, 40, 18, '#b23a2c') + line('M 340 455 L 368 455', 1.4, 0.8, '#f2e6cf');
      s += pocket(132, 470, 34, 40);
      s += line('M 120 588 L 220 588 M 380 588 L 480 588', 3, 0.7);
      break;
    }
    case 'puffer': { // quilted bands with a tall padded collar
      s += body() + arms;
      for (const y of [430, 470, 512, 556]) {
        s += line(`M 122 ${y + 8} Q 300 ${y - 10} 478 ${y + 8}`, 2.4);
        s += `<path d="M 126 ${y + 4} Q 300 ${y - 14} 474 ${y + 4}" fill="none" stroke="${lt2}" stroke-width="5" opacity="0.35"/>`;
        s += `<path d="M 128 ${y + 14} Q 300 ${y - 4} 472 ${y + 14}" fill="none" stroke="${dk2}" stroke-width="4" opacity="0.35"/>`;
      }
      s += fill('M 248 372 Q 300 352 352 372 L 356 404 Q 300 420 244 404 Z', lt) + line('M 256 384 Q 300 372 344 384', 1.6, 0.6);
      s += zip(300, 404);
      s += fill('M 344 434 L 372 432 L 372 462 L 344 464 Z', '#f2e6cf') + line('M 350 446 L 366 445', 1.4);
      break;
    }
    case 'zip_hoodie': { // hood bunched behind the neck, drawstrings, kangaroo pocket
      s += body() + arms + folds;
      s += fill('M 214 392 Q 300 330 386 392 Q 352 424 300 426 Q 248 424 214 392 Z', dk);
      s += fill('M 248 386 Q 300 360 352 386 Q 330 404 300 406 Q 270 404 248 386 Z', '#0d0b0c', 1, false);
      for (const x of [284, 316]) s += line(`M ${x} 404 Q ${x + (x < 300 ? -3 : 3)} 450 ${x} 490`, 2.6, 1, lt2) + `<rect x="${x - 3}" y="488" width="6" height="12" rx="2" fill="${lt2}" stroke="${OUT_INK}" stroke-width="1.5"/>`;
      s += fill('M 222 540 L 378 540 L 398 600 L 202 600 Z', dk) + line('M 222 540 Q 212 568 202 600 M 378 540 Q 388 568 398 600', 1.6, 0.5);
      s += `<circle cx="352" cy="466" r="11" fill="none" stroke="${lt2}" stroke-width="3"/><circle cx="352" cy="466" r="4" fill="${lt2}"/>`;
      break;
    }
    case 'kimono': { // crossed lapels in a contrast band, wave hem, crest
      const band = lightCloth ? '#1f2a44' : '#efe6d2';
      s += body() + arms;
      s += fill('M 262 376 L 290 380 L 352 600 L 318 600 Z', band) + fill('M 338 376 L 310 380 L 262 520 L 284 540 Z', band);
      s += line('M 300 382 L 270 466', 1.4, 0.5);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
        const cx = 140 + i * 30 + (r ? 15 : 0), cy = 566 + r * 18;
        s += `<path d="M ${cx - 14} ${cy} A 14 14 0 0 1 ${cx + 14} ${cy}" fill="none" stroke="${band}" stroke-width="2.4" opacity="0.85"/>`;
      }
      s += `<circle cx="396" cy="470" r="15" fill="none" stroke="${band}" stroke-width="3"/><circle cx="396" cy="470" r="7" fill="none" stroke="${band}" stroke-width="2.4"/>`;
      break;
    }
    case 'utility_vest': { // field jacket under a tactical vest with pockets and webbing
      s += body(dk) + arms + folds;
      const V = 'M 196 400 L 262 380 L 300 470 L 338 380 L 404 400 L 412 600 L 188 600 Z';
      s += fill(V, hex) + `<path d="M 340 392 L 404 400 L 412 600 L 360 600 Q 372 480 340 392 Z" fill="${dk}" opacity="0.5"/>`;
      s += line('M 300 470 L 300 600', 2.6);
      s += pocket(214, 470, 46, 52) + pocket(340, 470, 46, 52) + pocket(232, 540, 38, 44) + pocket(330, 540, 38, 44);
      s += line('M 206 448 L 268 452 M 332 452 L 394 448', 3, 0.85);
      s += patch(352, 420, 34, 14, '#e8742a');
      s += `<rect x="128" y="456" width="40" height="26" rx="3" fill="${dk2}" stroke="${OUT_INK}" stroke-width="2"/>` + line('M 134 464 L 162 464 M 134 472 L 156 472', 1.4, 0.7, lt);
      break;
    }
    case 'poncho': { // wide woven cloak with a diamond band, fringe and a rolled scarf
      const P = 'M 92 600 Q 120 470 214 404 L 262 382 Q 300 396 338 382 L 386 404 Q 480 470 508 600 Z';
      const acc = lightCloth ? '#7a2e1f' : '#e7c27a';
      s += fill(P, hex) + `<path d="M 360 392 L 386 404 Q 480 470 508 600 L 400 600 Q 400 480 360 392 Z" fill="${dk}" opacity="0.5"/>`;
      s += line('M 104 520 Q 300 488 496 520', 3.2) + line('M 98 556 Q 300 524 502 556', 3.2);
      for (let i = 0; i < 12; i++) { const x = 116 + i * 33, y = 538 - Math.sin((i / 11) * Math.PI) * 16; s += `<path d="M ${x} ${y - 12} L ${x + 11} ${y} L ${x} ${y + 12} L ${x - 11} ${y} Z" fill="${acc}" stroke="${OUT_INK}" stroke-width="1.6"/>`; }
      for (let i = 0; i < 24; i++) { const x = 120 + i * 15, y = 466 - Math.sin(((x - 100) / 400) * Math.PI) * 30; s += line(`M ${x} ${y} l ${(i % 2 ? 2 : -2)} 10`, 1.4, 0.5); }
      s += fill('M 226 380 Q 300 352 374 380 Q 388 406 360 418 Q 300 434 240 418 Q 212 406 226 380 Z', acc) + line('M 236 398 Q 300 384 364 398', 1.8, 0.7) + fill('M 344 410 L 372 412 L 364 470 L 346 466 Z', acc);
      break;
    }
    case 'armor': { // segmented chest plate, layered pauldrons, glowing core seam
      s += body(dk2);
      s += fill('M 220 396 L 300 410 L 380 396 L 396 500 Q 300 540 204 500 Z', hex) + `<path d="M 300 410 L 380 396 L 396 500 Q 350 524 300 528 Z" fill="${dk}" opacity="0.55"/>`;
      s += line('M 300 412 L 300 526', 2) + line('M 214 450 Q 300 470 386 450', 2, 0.8) + `<rect x="282" y="472" width="36" height="12" rx="6" fill="#63e6d8" stroke="${OUT_INK}" stroke-width="2"/><rect x="288" y="475" width="14" height="4" rx="2" fill="#e8fffb" opacity="0.8"/>`;
      // layered dome pauldrons on each shoulder
      for (const sx of [168, 432]) for (let k = 2; k >= 0; k--) {
        const w = 58 - k * 9, y = 432 + k * 22, h = 30 - k * 4;
        s += fill(`M ${sx - w} ${y} A ${w} ${h} 0 0 1 ${sx + w} ${y} Q ${sx} ${y - 8} ${sx - w} ${y} Z`, k === 1 ? hex : lt);
        s += line(`M ${sx - w + 10} ${y - 4} A ${w - 10} ${h - 8} 0 0 1 ${sx + w - 10} ${y - 4}`, 1.4, 0.4, lt2);
      }
      for (const [x, y] of [[232, 420], [368, 420], [222, 488], [378, 488]]) s += `<circle cx="${x}" cy="${y}" r="3.2" fill="#c9b27a" stroke="${OUT_INK}" stroke-width="1.2"/>`;
      s += fill('M 210 540 L 390 540 L 396 600 L 204 600 Z', dk) + line('M 250 540 L 248 600 M 300 540 L 300 600 M 350 540 L 352 600', 1.8, 0.7);
      break;
    }
    case 'spacesuit': { // off-white suit tinted by the colour, neck ring, chest unit, hoses, patch
      const suit = shade(hex, 70), suitDk = shade(hex, 40);
      s += fill(S, suit) + `<path d="M 360 388 L 406 398 Q 476 420 482 500 L 488 600 L 380 600 Q 392 500 360 388 Z" fill="${suitDk}" opacity="0.45"/>` + arms + folds;
      s += `<ellipse cx="300" cy="386" rx="66" ry="18" fill="#9aa0a6" stroke="${OUT_INK}" stroke-width="2.4"/><ellipse cx="300" cy="382" rx="48" ry="10" fill="#0d0b0c"/>`;
      s += line('M 248 396 L 248 404 M 352 396 L 352 404', 2);
      s += patch(254, 448, 92, 64, '#d8d2c4') + patch(266, 460, 30, 18, '#2b2b2e') + `<circle cx="316" cy="468" r="6" fill="#e8742a" stroke="${OUT_INK}" stroke-width="1.6"/><circle cx="334" cy="468" r="6" fill="#63e6d8" stroke="${OUT_INK}" stroke-width="1.6"/>` + line('M 266 496 L 334 496', 2, 0.7);
      s += line('M 254 480 Q 214 500 220 556', 5, 1, '#9aa0a6') + line('M 346 480 Q 386 500 380 556', 5, 1, '#9aa0a6') + line('M 254 480 Q 214 500 220 556 M 346 480 Q 386 500 380 556', 1.2, 0.8);
      s += patch(138, 440, 36, 24, hex) + line('M 138 452 L 174 452', 1.4, 0.8, '#f2e6cf');
      s += patch(412, 446, 40, 40, hex, `<circle cx="432" cy="466" r="10" fill="none" stroke="#f2e6cf" stroke-width="2.2"/>`);
      break;
    }
    default:
      s += body() + arms;
  }
  return neck + s;
}

const OUTFITS = new Set(['field_jacket','bomber','puffer','zip_hoodie','kimono','utility_vest','poncho','armor','spacesuit']);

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
  // jackets keep the normal head size: the jacket is lifted so its collar meets the chin (bottom edge stays put)
  if (OUTFITS.has(bodyId)) return '<g transform="translate(0 600) scale(1 1.107) translate(0 -600)">' + outfitMarkup(bodyId, baseHex) + '</g>';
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
      // no plug here: composeDrifter clips the neck/body out of the gap instead, so nothing shows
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
      return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${baseHex}"${strokeAttr}/><line x1="${cx}" y1="${cy - ry}" x2="${cx}" y2="${rodTopY}" stroke="${baseHex}" stroke-width="6" stroke-linecap="round"/><circle cx="${cx}" cy="${rodTopY}" r="9" fill="${baseHex}"${strokeAttr}/>`;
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

  let body;

  if (shapeId === 'round_glow' || shapeId === 'radiant_glow') {
    body = [cxL, cxR].map(cx => {
      let glowAnim = '', blink = '';
      if (animate) {
        // breathing pulse: the two glow rings swell/fade. Per-eye phase offset so
        // the pair doesn't pulse in lockstep.
        const dur = f2(rnd(2.6, 4.2));
        const phase = f2(rnd(0, 1.5));
        glowAnim = `<animate attributeName="opacity" values="0.15;0.32;0.15" dur="${dur}s" begin="-${phase}s" repeatCount="indefinite"/>`;
        // eye-local blink: squash ONLY the eyeball+pupil vertically about the eye
        // center. The glow rings stay put, so the iris closes without any rect on
        // the head. Long seeded cycle, fast close, staggered per eye.
        const bdur = f2(rnd(4.5, 7.5));
        const bphase = f2(rnd(0, 4));
        blink = `<animateTransform attributeName="transform" type="scale" additive="sum" values="1 1;1 1;1 0.05;1 1;1 1" keyTimes="0;0.9;0.95;1;1" dur="${bdur}s" begin="-${bphase}s" repeatCount="indefinite"/>`;
      }
      const outerAnim = animate ? glowAnim : '';
      const innerAnim = animate ? glowAnim.replace('0.15;0.32;0.15', '0.25;0.45;0.25') : '';
      const eyeball = animate
        ? `<g transform="translate(${cx} ${cy})">${blink}<circle cx="0" cy="0" r="${eyeR}" fill="${colorHex}"/><circle cx="0" cy="0" r="${Math.round(eyeR * 0.3)}" fill="#0a0a0a"/></g>`
        : `<circle cx="${cx}" cy="${cy}" r="${eyeR}" fill="${colorHex}"/><circle cx="${cx}" cy="${cy}" r="${Math.round(eyeR * 0.3)}" fill="#0a0a0a"/>`;
      return `<circle cx="${cx}" cy="${cy}" r="${glowR[1]}" fill="${colorHex}" opacity="0.15">${outerAnim}</circle>`
           + `<circle cx="${cx}" cy="${cy}" r="${glowR[0]}" fill="${colorHex}" opacity="0.25">${innerAnim}</circle>`
           + eyeball;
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
    let glowAnim = '', blink = '';
    if (animate) {
      const dur = f2(rnd(2.6, 4.2));
      glowAnim = `<animate attributeName="opacity" values="0.15;0.32;0.15" dur="${dur}s" repeatCount="indefinite"/>`;
      const bdur = f2(rnd(4.5, 7.5));
      const bphase = f2(rnd(0, 4));
      blink = `<animateTransform attributeName="transform" type="scale" additive="sum" values="1 1;1 1;1 0.05;1 1;1 1" keyTimes="0;0.9;0.95;1;1" dur="${bdur}s" begin="-${bphase}s" repeatCount="indefinite"/>`;
    }
    const innerAnim = animate ? glowAnim.replace('0.15;0.32;0.15', '0.25;0.45;0.25') : '';
    const eyeball = animate
      ? `<g transform="translate(${cx} ${eyeCy})">${blink}<circle cx="0" cy="0" r="${bigR}" fill="${colorHex}"/><circle cx="0" cy="0" r="${Math.round(bigR * 0.3)}" fill="#0a0a0a"/></g>`
      : `<circle cx="${cx}" cy="${eyeCy}" r="${bigR}" fill="${colorHex}"/><circle cx="${cx}" cy="${eyeCy}" r="${Math.round(bigR * 0.3)}" fill="#0a0a0a"/>`;
    body = `<circle cx="${cx}" cy="${eyeCy}" r="${bigGlow[1]}" fill="${colorHex}" opacity="0.15">${animate ? glowAnim : ''}</circle>`
         + `<circle cx="${cx}" cy="${eyeCy}" r="${bigGlow[0]}" fill="${colorHex}" opacity="0.25">${innerAnim}</circle>`
         + eyeball;
  }
  else if (shapeId === 'x_dead') {
    const w = Math.round(eyeR * 0.8), sw = Math.round(eyeR * 0.32);
    body = [cxL, cxR].map(cx => {
      let drop = '';
      if (animate) {
        // dying-signal dropout: holds bright, briefly cuts out.
        const dur = f2(rnd(2.2, 3.8));
        const phase = f2(rnd(0, 2));
        drop = `<animate attributeName="opacity" values="1;1;0.15;1" keyTimes="0;0.6;0.68;0.76" dur="${dur}s" begin="-${phase}s" repeatCount="indefinite"/>`;
      }
      return `<g opacity="1">${drop}`
           + `<line x1="${cx - w}" y1="${cy - w}" x2="${cx + w}" y2="${cy + w}" stroke="${colorHex}" stroke-width="${sw}" stroke-linecap="round"/>`
           + `<line x1="${cx + w}" y1="${cy - w}" x2="${cx - w}" y2="${cy + w}" stroke="${colorHex}" stroke-width="${sw}" stroke-linecap="round"/>`
           + `</g>`;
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
      let blink = '';
      if (animate) {
        const bdur = f2(rnd(4, 7)), bphase = f2(rnd(0, 3));
        blink = `<animateTransform attributeName="transform" type="scale" additive="sum" values="1 1;1 1;1 0.1;1 1;1 1" keyTimes="0;0.92;0.96;1;1" dur="${bdur}s" begin="-${bphase}s" repeatCount="indefinite"/>`;
      }
      return animate
        ? `<g transform="translate(${cx} ${cy})">${blink}<circle cx="0" cy="0" r="${r}" fill="${colorHex}"/></g>`
        : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${colorHex}"/>`;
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
    const sunX = rng() < 0.5 ? 60 + rng() * 35 : 505 + rng() * 35;
    out += `<circle cx="${sunX.toFixed(1)}" cy="50" r="30" fill="#ffd27a"/><rect x="0" y="470" width="600" height="50" fill="#3f8fb0"/>`;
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
    const sunX = rng() < 0.5 ? 60 + rng() * 35 : 505 + rng() * 35;
    out += `<circle cx="${sunX.toFixed(1)}" cy="50" r="30" fill="#fff2c0" opacity="0.9"/><path d="M 0 520 Q 150 480 300 510 T 600 500 L 600 600 L 0 600 Z" fill="#c98f4a"/><path d="M 0 560 Q 200 530 400 555 T 600 545 L 600 600 L 0 600 Z" fill="#b97c3a" opacity="0.85"/>`;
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
    const sunX = 40 + rng() * 60;
    const sunY = 38 + rng() * 14;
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
    const moonX = 22 + rng() * 18;
    const moonY = 22 + rng() * 12;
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
function composeDrifter(p, seed, index) {
  const r = mulberry32(((seed ?? 0) * 7919 + (index | 0) * 104729 + 77) >>> 0);
  const uid = 'd' + (seed ?? 0) + '_' + index;
  const tilt = ((r() - 0.5) * 9).toFixed(2);              // head cocked left / right
  const headScale = (0.94 + r() * 0.14).toFixed(3);          // small-headed to big-headed
  const bodyScaleX = (0.86 + r() * 0.26).toFixed(3);         // lanky to stocky
  const slouch = ((r() - 0.5) * 18).toFixed(1);              // body drifts off-centre a little
  const faceScale = 1.1;                                    // eyes + mouth drawn bigger; anchored at the mouth line so the mouth never slides toward the chin
  const INKS = ['#ff48b0', '#0078bf', '#00a95c', '#ff6c2f', '#765ba7', '#ffb511'];
  const ink2 = INKS[Math.floor(r() * INKS.length)];
  const mis = [(1.5 + r() * 3) * (r() < 0.5 ? -1 : 1), (1 + r() * 2.5) * (r() < 0.5 ? -1 : 1)];
  const lightLeft = r() < 0.5;
  const face = `<g transform="translate(300 292) scale(${faceScale}) translate(-300 -292)">${p.eyes}<g transform="translate(0 -8)">${p.mouth}</g>${p.tears || ''}</g>`;
  const headGrp = `<g transform="translate(300 330) rotate(${tilt}) scale(${headScale}) translate(-300 -330)">${p.head}${face}</g>`;
  const bodyGrp = `<g transform="translate(300 0) scale(${bodyScaleX} 1) translate(-300 0)">${p.body}</g>`;
  // split heads: keep the neck/collar out of the gap so the split reads as a clean opening
  const split = /data-split="1"/.test(p.head);
  const gapClip = split ? `<clipPath id="gc${uid}"><rect x="0" y="0" width="282" height="600"/><rect x="318" y="0" width="282" height="600"/><rect x="0" y="346" width="600" height="254"/></clipPath>` : '';
  // the whole figure drifts together, so the neck always stays centred under the head
  const character = `<g id="ch${uid}"><g transform="translate(${slouch} 0)">${split ? `<g clip-path="url(#gc${uid})">${bodyGrp}</g>` : bodyGrp}${headGrp}</g></g>`;
  const defs = `<defs>${gapClip}
<filter id="wb${uid}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="${(index % 89) + 3}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="ol${uid}" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="4" result="d"/><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="${(index % 53) + 7}" result="n"/><feDisplacementMap in="d" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G" result="dw"/><feFlood flood-color="#17120f"/><feComposite in2="dw" operator="in" result="ink"/><feMerge><feMergeNode in="ink"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="sh${uid}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="7"/><feComponentTransfer><feFuncA type="linear" slope="0.32"/></feComponentTransfer></filter>
<filter id="wt${uid}"><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter>
<filter id="tn${uid}"><feColorMatrix type="matrix" values="0 0 0 0 ${parseInt(ink2.slice(1, 3), 16) / 255}  0 0 0 0 ${parseInt(ink2.slice(3, 5), 16) / 255}  0 0 0 0 ${parseInt(ink2.slice(5, 7), 16) / 255}  0 0 0 1 0"/></filter>
<filter id="gr${uid}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="${(index % 97) + 1}"/><feColorMatrix type="matrix" values="0 0 0 0 0.09  0 0 0 0 0.07  0 0 0 0 0.06  0 0 0 -1.4 0.95"/></filter>
<filter id="vv${uid}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="1.22"/><feComponentTransfer><feFuncR type="linear" slope="1.09" intercept="-0.03"/><feFuncG type="linear" slope="1.09" intercept="-0.03"/><feFuncB type="linear" slope="1.09" intercept="-0.03"/></feComponentTransfer></filter>
<pattern id="ht${uid}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="3.5" cy="3.5" r="1.55" fill="#17120f"/></pattern>
<linearGradient id="sg${uid}" x1="${lightLeft ? 0 : 1}" y1="0" x2="${lightLeft ? 1 : 0}" y2="0.25"><stop offset="0.38" stop-color="#000"/><stop offset="0.75" stop-color="#000" stop-opacity="0"/></linearGradient>
<mask id="hm${uid}" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="600"><use href="#ch${uid}" filter="url(#wt${uid})"/><rect width="600" height="600" fill="url(#sg${uid})"/></mask>
</defs>`;
  return `<svg width="600" height="600" viewBox="0 0 600 600" xmlns="http://www.w3.org/2000/svg">${defs}
<g filter="url(#vv${uid})"><rect width="600" height="600" fill="${p.bgFill}"/>
${p.bgOverlay}
<g transform="translate(${lightLeft ? 16 : -16} 10)" filter="url(#sh${uid})">${character.replace(/id="ch[^"]*"/, '')}</g>
<g transform="translate(${mis[0].toFixed(1)} ${mis[1].toFixed(1)})" filter="url(#tn${uid})" opacity="0.38">${character.replace(/id="ch[^"]*"/, '')}</g>
<g filter="url(#wb${uid})"><g filter="url(#ol${uid})">${character}</g><rect width="600" height="600" fill="url(#ht${uid})" mask="url(#hm${uid})" opacity="0.3"/></g>
${p.overlay || ''}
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
  const body       = dressBody(featureBody(pickByRarity(rng, TRAITS.body.filter(b => !b.jacket), t), seed, index), seed, index, t);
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
  let eyeShape     = pickByRarity(rng, TRAITS.eyeShape, t);
  eyeShape = rerollTraitIfClashing(rng, { size: size.id }, 'eyeShape', eyeShape, TRAITS.eyeShape, t);
  const eyeColor   = pickByRarity(rng, TRAITS.eyeColor, t);
  let mouth        = pickByRarity(rng, TRAITS.mouth, t);
  mouth = rerollTraitIfClashing(rng, { headShape: headShape.id, eyeShape: eyeShape.id, eyeColor: eyeColor.id }, 'mouth', mouth, TRAITS.mouth, t);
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
  const svg = composeDrifter({ bgFill: background.fill, bgOverlay, body: bodyPart, head: headPart,
    eyes: eyesMarkup(eyeShape.id, eyeColor.hex, size.eyeR, size.glowR, eyeOpts), mouth: mouthMarkup(mouth.id, headShape.id),
    tears: tears ? accessoryPart : '', overlay: tears ? '' : accessoryPart }, seed, index);

  return {
    index,
    svg,
    tier: t,
    traits: {
      background: background.id, body: body.id, bodyColor: bodyColor.id, size: size.id,
      headShape: headShape.id, headColor: headColor.id,
      eyeShape: eyeShape.id, eyeColor: eyeColor.id,
      mouth: mouth.id, accessory: accessory.id
    },
    rarity: {
      background: background.rarity, body: body.rarity, bodyColor: bodyColor.rarity, size: size.rarity,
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
  featureBody, dressBody, bodyMarkup, headMarkup, eyesMarkup, mouthMarkup, backgroundOverlay, accessoryMarkup, composeDrifter,
  BLACK_HEAD_COLORS, BLACK_BODY_COLORS, DARK_BACKGROUNDS_FOR_BLACK_COMBO
};
if (typeof module !== 'undefined' && module.exports) {
  module.exports = api;
} else if (typeof window !== 'undefined') {
  window.ArtGen = api;
}
