/* ==========================================================================
   INK HOUNDS — generator.js  (v2 "Scrawl")
   Crude, thin, wobbly single-weight linework dog heads (head only, no body),
   glowing coloured eyes, textured environmental backgrounds.
   Rarity tiers, curated 1/1 pickers + 1/1-exclusive values, shared-batch dedup.
   Exposes window.InkPupsGen (browser) and module.exports (node / build.js).
   ========================================================================== */
(function (root) {
  'use strict';

  const VERSION = '2.3.0';
  const WIDTH = 480;
  const HEIGHT = 480;
  const SIZE = WIDTH; // legacy alias
  const HX = 240;     // head centre
  const HY = 246;
  const HEAD_SCALE = 1.5; // head-only composition: art scaled up
  const LINE_BOOST = 1.992; // head stroke weight multiplier (after head-scale compensation)
  const LW = 2.3;     // main line weight

  /* ---------------------------------------------------------------- RNG */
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

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashSeed() {
    let h = 2166136261;
    for (let a = 0; a < arguments.length; a++) {
      const s = String(arguments[a]);
      for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
      h ^= 0x9e37; h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  const f = (n) => (Math.round(n * 10) / 10).toString();
  const jit = (rng, amt) => (rng() - 0.5) * 2 * amt;

  /* ------------------------------------------------------------- TRAITS */
  const TRAITS = {
    background: [
      { id: 'void',   name: 'Void',   hex: '#050505', rarity: 'common',   weight: 30 },
      { id: 'smoke',  name: 'Smoke',  hex: '#151515', rarity: 'common',   weight: 18 },
      { id: 'paper',  name: 'Paper',  hex: '#f3f3f1', rarity: 'common',   weight: 16 },
      { id: 'blood',  name: 'Blood',  hex: '#2a0507', rarity: 'uncommon', weight: 12 },
      { id: 'fog',    name: 'Fog',    hex: '#8c8c8c', rarity: 'uncommon', weight: 12 },
      { id: 'hatch',  name: 'Hatch',  hex: '#161616', rarity: 'rare',     weight: 12 },
      { id: 'static', name: 'Static', hex: '#eeeeec', rarity: 'rare',     weight: 6 }
    ],
    headShape: [
      { id: 'round',   name: 'Round',   rarity: 'common',   weight: 32 },
      { id: 'long',    name: 'Long',    rarity: 'common',   weight: 28 },
      { id: 'square',  name: 'Square',  rarity: 'uncommon', weight: 22 },
      { id: 'pointed', name: 'Pointed', rarity: 'uncommon', weight: 18 }
    ],
    fur: [
      { id: 'smooth', name: 'Smooth', rarity: 'common',   weight: 30 },
      { id: 'spiky',  name: 'Spiky',  rarity: 'common',   weight: 30 },
      { id: 'shaggy', name: 'Shaggy', rarity: 'uncommon', weight: 24 },
      { id: 'tuft',   name: 'Tuft',   rarity: 'uncommon', weight: 16 }
    ],
    ears: [
      { id: 'perky',        name: 'Perky',        rarity: 'common',   weight: 26 },
      { id: 'floppy_short', name: 'Floppy short', rarity: 'common',   weight: 18 },
      { id: 'rose',         name: 'Rose',         rarity: 'uncommon', weight: 16 },
      { id: 'floppy_long',  name: 'Floppy long',  rarity: 'uncommon', weight: 14 },
      { id: 'folded',       name: 'Folded',       rarity: 'uncommon', weight: 14 }
    ],
    earTone: [
      { id: 'hollow',  name: 'Hollow',  rarity: 'common',   weight: 45 },
      { id: 'solid',   name: 'Solid',   rarity: 'common',   weight: 35 },
      { id: 'hatched', name: 'Hatched', rarity: 'uncommon', weight: 20 }
    ],
    coat: [
      { id: 'plain',       name: 'Plain',       rarity: 'common',   weight: 26 },
      { id: 'spots',       name: 'Spots',       rarity: 'common',   weight: 14 },
      { id: 'scars',       name: 'Scars',       rarity: 'uncommon', weight: 12 },
      { id: 'eye_patch',   name: 'Eye patch',   rarity: 'uncommon', weight: 12 },
      { id: 'hatch_shade', name: 'Hatch shade', rarity: 'uncommon', weight: 12 },
      { id: 'blaze',       name: 'Blaze',       rarity: 'uncommon', weight: 10 },
      { id: 'blood',       name: 'Blood',       rarity: 'rare',     weight: 8 },
      { id: 'solid_face',  name: 'Solid face',  rarity: 'rare',     weight: 6 }
    ],
    eyeColor: [
      { id: 'ink',    name: 'Ink',    hex: null,      rarity: 'common',   weight: 28 },
      { id: 'red',    name: 'Red',    hex: '#ff3b3b', rarity: 'common',   weight: 30 },
      { id: 'blue',   name: 'Blue',   hex: '#4a5cff', rarity: 'common',   weight: 16 },
      { id: 'green',  name: 'Green',  hex: '#39ff6a', rarity: 'uncommon', weight: 12 },
      { id: 'orange', name: 'Orange', hex: '#ffa12b', rarity: 'uncommon', weight: 12 },
      { id: 'violet', name: 'Violet', hex: '#9a45ff', rarity: 'rare',     weight: 8 },
      { id: 'white',  name: 'White',  hex: '#f4f4f4', rarity: 'rare',     weight: 8 }
    ],
    eyes: [
      { id: 'hollow',    name: 'Hollow',    rarity: 'common',   weight: 22 },
      { id: 'ring',      name: 'Ring',      rarity: 'common',   weight: 18 },
      { id: 'dot',       name: 'Dot',       rarity: 'common',   weight: 14 },
      { id: 'slit',      name: 'Slit',      rarity: 'uncommon', weight: 14 },
      { id: 'bleeding',  name: 'Bleeding',  rarity: 'uncommon', weight: 14 },
      { id: 'spiral',    name: 'Spiral',    rarity: 'uncommon', weight: 10 },
      { id: 'x_mark',    name: 'X mark',    rarity: 'uncommon', weight: 10 },
      { id: 'starburst', name: 'Starburst', rarity: 'uncommon', weight: 8 },
      { id: 'visor',     name: 'Visor',     rarity: 'rare',     weight: 6, retired: true }, // removed: kept only so every seed rolls the same
      { id: 'puppy',     name: 'Puppy',     rarity: 'common',   weight: 60, cute: true }
    ],
    brows: [
      { id: 'angry',    name: 'Angry',    rarity: 'common',   weight: 40 },
      { id: 'wrinkles', name: 'Snarl',    rarity: 'uncommon', weight: 25 },
      { id: 'none',     name: 'None',     rarity: 'common',   weight: 20 },
      { id: 'scarred',  name: 'Scarred',  rarity: 'rare',     weight: 15 },
      { id: 'soft',     name: 'Soft',     rarity: 'common',   weight: 60, cute: true }
    ],
    nose: [
      { id: 'triangle', name: 'Triangle', rarity: 'common',   weight: 40 },
      { id: 'button',   name: 'Button',   rarity: 'common',   weight: 28 },
      { id: 'hollow_o', name: 'Hollow O', rarity: 'uncommon', weight: 18 },
      { id: 'skull',    name: 'Skull',    rarity: 'rare',     weight: 14 }
    ],
    mouth: [
      { id: 'fangs',    name: 'Fangs',    rarity: 'common',   weight: 26 },
      { id: 'snarl',    name: 'Snarl',    rarity: 'common',   weight: 20 },
      { id: 'stitched', name: 'Stitched', rarity: 'uncommon', weight: 14, retired: true }, // removed: kept only so every seed rolls the same
      { id: 'teeth',    name: 'Teeth',    rarity: 'uncommon', weight: 12, retired: true }, // removed: kept only so every seed rolls the same
      { id: 'drool',    name: 'Drool',    rarity: 'uncommon', weight: 12 },
      { id: 'frown',    name: 'Frown',    rarity: 'uncommon', weight: 8 },
      { id: 'open',     name: 'Howl',     rarity: 'rare',     weight: 8 },
      { id: 'jaws',     name: 'Jaws',     rarity: 'rare',     weight: 9, extra: true },
      { id: 'smile',    name: 'Smile',    rarity: 'common',   weight: 45, cute: true },
      { id: 'tongue',   name: 'Tongue out', rarity: 'uncommon', weight: 40, cute: true }
    ],
    vibe: [
      { id: 'feral', name: 'Feral', rarity: 'common',   weight: 68 },
      { id: 'cute',  name: 'Cute',  rarity: 'uncommon', weight: 32 }
    ],
    // real dog coat colours. Ink keeps the original look: the coat takes the background tone.
    coatColor: [
      { id: 'ink',       name: 'Ink',        hex: null,      rarity: 'common',   weight: 22 },
      { id: 'black',     name: 'Black',      hex: '#1f1d1c', rarity: 'common',   weight: 14 },
      { id: 'brown',     name: 'Brown',      hex: '#6b4226', rarity: 'common',   weight: 16 },
      { id: 'tan',       name: 'Tan',        hex: '#b8895a', rarity: 'common',   weight: 12 },
      { id: 'chocolate', name: 'Chocolate',  hex: '#47291b', rarity: 'uncommon', weight: 10 },
      { id: 'red',       name: 'Red',        hex: '#86381a', rarity: 'uncommon', weight: 8 },
      { id: 'cream',     name: 'Cream',      hex: '#e4d6b6', rarity: 'uncommon', weight: 8 },
      { id: 'white',     name: 'White',      hex: '#f1eee8', rarity: 'uncommon', weight: 12 },
      { id: 'blue_grey', name: 'Blue grey',  hex: '#6c757c', rarity: 'rare',     weight: 4 }
    ],
    collar: [
      { id: 'none',    name: 'None',        rarity: 'common',   weight: 48 },
      { id: 'leather', name: 'Leather tag', rarity: 'common',   weight: 18 },
      { id: 'spiked',  name: 'Spiked',      rarity: 'uncommon', weight: 14 },
      { id: 'chain',   name: 'Chain',       rarity: 'uncommon', weight: 12 },
      { id: 'barbed',  name: 'Barbed wire', rarity: 'rare',     weight: 8 }
    ],
    muzzle: [
      { id: 'clean',        name: 'Clean',        rarity: 'common',   weight: 45 },
      { id: 'whisker_dots', name: 'Whisker dots', rarity: 'common',   weight: 25 },
      { id: 'jowls',        name: 'Jowls',        rarity: 'uncommon', weight: 20 },
      { id: 'snout_line',   name: 'Snout line',   rarity: 'rare',     weight: 10 }
    ]
  };

  const CATEGORY_ORDER = ['background', 'headShape', 'fur', 'ears', 'earTone',
    'coatColor', 'coat', 'eyeColor', 'eyes', 'brows', 'nose', 'mouth', 'muzzle', 'collar', 'vibe'];
  // newer categories roll after all the original ones (and after repair), so every seed keeps its original traits
  const LATE_CATEGORIES = ['coatColor', 'collar', 'vibe'];
  // what a cute pup's face is made of (id: weight). Cute pups re-roll these from their own stream; locks always win.
  const CUTE_POOL = {
    eyes:   { puppy: 60, dot: 15, ring: 15 },
    brows:  { soft: 65, none: 35 },
    mouth:  { smile: 45, tongue: 40, open: 15 },
    nose:   { button: 40, triangle: 40, hollow_o: 20 },
    coat:   { plain: 38, spots: 26, blaze: 16, hatch_shade: 10, solid_face: 10 },
    eyeColor: { ink: 42, orange: 20, blue: 18, green: 12, violet: 8 },   // warm, soft eyes: no red
    collar: { none: 40, leather: 38, chain: 14, spiked: 8 }
  };

  const CATEGORY_META = {
    background: 'Background', headShape: 'Head', fur: 'Fur',
    ears: 'Ears', earTone: 'Ear tone', coat: 'Coat', eyeColor: 'Eye color', eyes: 'Eyes',
    brows: 'Brows', nose: 'Nose', mouth: 'Mouth', muzzle: 'Muzzle', coatColor: 'Coat color', collar: 'Collar', vibe: 'Vibe'
  };

  /* 1/1-exclusive values — never in regular pools, only via the 1/1 pickers */
  const ONE_OF_ONE_EXCLUSIVES = {
    background: [
      { id: 'blood_moon',  name: 'Blood Moon',  hex: '#8f0014', rarity: 'rare', exclusive: true },
      { id: 'red',         name: 'Red',         hex: '#FF3B3B', rarity: 'rare', exclusive: true },
      { id: 'pitch',       name: 'Pitch',       hex: '#0b0b10', rarity: 'rare', exclusive: true },
      { id: 'bruise',      name: 'Bruise',      hex: '#24083d', rarity: 'rare', exclusive: true }
    ],
    eyeColor: [
      { id: 'gold', name: 'Gold', hex: '#ffd23f', rarity: 'rare', exclusive: true }
    ],
    eyes: [
      { id: 'third_eye', name: 'Third eye', rarity: 'rare', exclusive: true, retired: true } // removed: kept only so every seed rolls the same
    ]
  };

  /* Curated, flattened 1/1 pickers for EVERY category (prevents rare-tier collapse). */
  const ONE_OF_ONE_PICKERS = {
    background: ['blood_moon', 'red', 'pitch', 'bruise', 'blood', 'hatch', 'static', 'void', 'fog'],
    headShape:  ['round', 'long', 'square', 'pointed'],
    fur:        ['smooth', 'spiky', 'tuft', 'shaggy'],
    ears:       ['floppy_long', 'floppy_short', 'perky', 'folded', 'rose'],
    earTone:    ['hollow', 'solid', 'hatched'],
    coat:       ['spots', 'eye_patch', 'hatch_shade', 'blaze', 'solid_face', 'plain', 'scars', 'blood'],
    eyeColor:   ['red', 'blue', 'green', 'orange', 'violet', 'white', 'gold'],
    eyes:       ['ring', 'spiral', 'x_mark', 'starburst', 'visor', 'hollow', 'slit', 'bleeding', 'third_eye'],
    brows:      ['none', 'wrinkles', 'angry', 'scarred'],
    nose:       ['triangle', 'button', 'hollow_o', 'skull'],
    mouth:      ['fangs', 'snarl', 'open', 'stitched', 'drool', 'frown', 'teeth'],
    muzzle:     ['clean', 'whisker_dots', 'jowls', 'snout_line'],
    coatColor:  ['ink', 'black', 'brown', 'tan', 'chocolate', 'red', 'cream', 'white', 'blue_grey'],
    collar:     ['leather', 'spiked', 'chain', 'barbed'],
    vibe:       ['feral', 'cute']
  };

  const TIER_FALLBACK = {
    rare: ['rare', 'uncommon', 'common'],
    uncommon: ['uncommon', 'common'],
    common: ['common']
  };

  function findTrait(cat, id) {
    return TRAITS[cat].find(t => t.id === id) ||
      (ONE_OF_ONE_EXCLUSIVES[cat] || []).find(t => t.id === id) || null;
  }

  function weightedPick(rng, pool) {
    let total = 0;
    for (const t of pool) total += (t.weight == null ? 1 : t.weight);
    let r = rng() * total;
    for (const t of pool) { r -= (t.weight == null ? 1 : t.weight); if (r <= 0) return t; }
    return pool[pool.length - 1];
  }

  function pickByRarity(rng, cat, tier, exclude) {
    let pool = TRAITS[cat].filter(t => !t.cute && !t.extra && (!exclude || !exclude.includes(t.id)));
    if (tier && tier !== 'all') {
      for (const tr of TIER_FALLBACK[tier]) {
        const sub = pool.filter(t => t.rarity === tr);
        if (sub.length) { pool = sub; break; }
      }
    }
    return weightedPick(rng, pool);
  }

  function pickOneOfOne(rng, cat, exclude) {
    const ids = ONE_OF_ONE_PICKERS[cat].filter(id => !exclude || !exclude.includes(id));
    const pool = ids.map(id => findTrait(cat, id)).filter(Boolean).map(t => ({ t, weight: 1 }));
    return weightedPick(rng, pool).t;
  }

  /* ---------------------------------------------------------- CONTRAST */
  function luma(hex) {
    const h = hex.replace('#', '');
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return 0.299 * r + 0.587 * g + 0.114 * b;
  }
  const isDarkBg = (id) => luma(findTrait('background', id).hex) < 110;

  /* ---------------------------------------------- CONSTRAINT REPAIR */
  // (the retired visor once covered the eyes; its brow rule stays so those pups keep their brows)
  // locks: { cat: id } or { cat: [id, id, ...] } (multi-select → pick among the allowed set)
  const lockList = (locks, cat) => { const L = locks && locks[cat]; return Array.isArray(L) ? L : (L ? [L] : []); };

  function repair(rng, picks, locks, pickFn) {
    if (picks.eyes === 'visor' && picks.brows === 'wrinkles' && !lockList(locks, 'brows').length) picks.brows = 'none';
    // eye colour must never match (or nearly match) the background colour
    const clash = () => {
      const e = findTrait('eyeColor', picks.eyeColor), g = findTrait('background', picks.background);
      if (!e || !e.hex || !g) return false;
      const p = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
      const [a1, a2] = [p(e.hex), p(g.hex)];
      return Math.hypot(a1[0] - a2[0], a1[1] - a2[1], a1[2] - a2[2]) < 90;
    };
    for (let k = 0; k < 8 && clash(); k++) {
      if (!lockList(locks, 'eyeColor').length) picks.eyeColor = pickFn('eyeColor', [picks.eyeColor]).id;
      else if (!lockList(locks, 'background').length) picks.background = pickFn('background', [picks.background]).id;
      else break;
    }
    return picks;
  }

  /* ------------------------------------------------- PIECE GENERATION */
  function comboKey(traits) { return CATEGORY_ORDER.map(c => traits[c]).join('|'); }

  function rollTraits(seed, opts) {
    const rng = mulberry32(seed);
    const locks = opts.locks || {};
    const oneOfOne = !!opts.oneOfOne;
    const tier = opts.tier || 'all';
    const pickFn = (cat, exclude) => oneOfOne ? pickOneOfOne(rng, cat, exclude) : pickByRarity(rng, cat, tier, exclude);
    const picks = {};
    const rollCat = (cat) => {
      const allowed = lockList(locks, cat).filter(id => findTrait(cat, id) && !findTrait(cat, id).retired && (oneOfOne || !isExclusive(cat, id)));
      if (allowed.length === 1) picks[cat] = allowed[0];
      else if (allowed.length > 1) {
        const pool = allowed.map(id => findTrait(cat, id)).map(t => ({ t, weight: oneOfOne ? 1 : (t.weight || 1) }));
        picks[cat] = weightedPick(rng, pool).t.id;
      } else picks[cat] = (cat === 'vibe' && !oneOfOne ? pickByRarity(rng, cat, 'all') : pickFn(cat)).id; // vibe is the pup's mood, not a rarity: a tier never forces it
    };
    for (const cat of CATEGORY_ORDER) if (!LATE_CATEGORIES.includes(cat)) rollCat(cat);
    // Jaws was added later: it takes over some unlocked mouths from its own stream, so every other pup keeps its mouth
    if (!lockList(locks, 'mouth').length) {
      const jp = oneOfOne ? 0.125 : tier === 'all' ? 0.08 : tier === 'rare' ? 0.5 : 0;
      if (mulberry32(hashSeed(seed, 'jaws'))() < jp) picks.mouth = 'jaws';
    }
    repair(rng, picks, locks, pickFn);
    // retired eyes (visor, the 1/1 third eye): a pup that rolls one gets a real eye from its own stream, everything else stays put
    if ((findTrait('eyes', picks.eyes) || {}).retired) {
      const pool = (oneOfOne ? ONE_OF_ONE_PICKERS.eyes.map(id => findTrait('eyes', id)) : TRAITS.eyes)
        .filter(e => e && !e.retired && !e.cute).map(e => ({ t: e, weight: oneOfOne ? 1 : e.weight }));
      picks.eyes = weightedPick(mulberry32(hashSeed(seed, 'visor')), pool).t.id;
    }
    // retired mouths (Stitched, Teeth) likewise re-roll from their own stream
    if ((findTrait('mouth', picks.mouth) || {}).retired) {
      const pool = (oneOfOne ? ONE_OF_ONE_PICKERS.mouth.map(id => findTrait('mouth', id)) : TRAITS.mouth)
        .filter(e => e && !e.retired && !e.cute && !e.extra).map(e => ({ t: e, weight: oneOfOne ? 1 : e.weight }));
      picks.mouth = weightedPick(mulberry32(hashSeed(seed, 'retired-mouth')), pool).t.id;
    }
    // a locked cute-only value (puppy eyes, a smile...) makes the pup cute unless the vibe itself is locked
    const vibeLocked = lockList(locks, 'vibe').length > 0;
    for (const cat of LATE_CATEGORIES) rollCat(cat);
    if (!vibeLocked && Object.keys(CUTE_POOL).some(c => lockList(locks, c).some(id => (findTrait(c, id) || {}).cute))) picks.vibe = 'cute';
    if (picks.vibe === 'cute') {
      const cr = mulberry32(hashSeed(seed, 'cute'));
      for (const c of Object.keys(CUTE_POOL)) {
        if (lockList(locks, c).length) continue;
        const pool = Object.entries(CUTE_POOL[c]).map(([id, w]) => ({ t: findTrait(c, id), weight: oneOfOne ? 1 : w })).filter(p => p.t);
        picks[c] = weightedPick(cr, pool).t.id;
      }
    }
    return picks;
  }

  function isExclusive(cat, id) { return !!(ONE_OF_ONE_EXCLUSIVES[cat] || []).find(t => t.id === id); }

  function generateUnique(baseSeed, index, opts, usedCombos, budget) {
    let traits, seed, key;
    for (let attempt = 0; attempt < budget; attempt++) {
      seed = hashSeed(baseSeed, index, attempt, opts.oneOfOne ? '1of1' : 'reg');
      traits = rollTraits(seed, opts);
      key = comboKey(traits);
      if (!usedCombos.has(key)) { usedCombos.add(key); return { seed, traits, duplicate: false }; }
    }
    return { seed, traits, duplicate: true };
  }

  // 1/1 variety (same as Generators 3 and 6): each 1/1 prefers trait values
  // the batch's earlier 1/1s haven't used — best of up to 40 deterministic
  // re-rolls (key categories count double). Exact duplicate combos are only
  // taken once the attempt budget finds nothing else.
  const VARY_KEY = ['headShape', 'ears', 'coat', 'eyes'];
  function generateVariedOneOfOne(baseSeed, index, opts, usedCombos, usedValues, budget) {
    let best = null, bestScore = -1, lastSeed, lastTraits;
    const tries = Math.max(40, Math.min(budget, 200));
    for (let attempt = 0; attempt < tries; attempt++) {
      const seed = hashSeed(baseSeed, index, attempt, '1of1');
      const traits = rollTraits(seed, opts);
      lastSeed = seed; lastTraits = traits;
      if (usedCombos.has(comboKey(traits))) continue;
      let score = 0, max = 0;
      for (const cat of CATEGORY_ORDER) {
        const w = VARY_KEY.includes(cat) ? 2 : 1; max += w;
        if (!(usedValues[cat] && usedValues[cat].has(traits[cat]))) score += w;
      }
      if (score > bestScore) { best = { seed, traits }; bestScore = score; }
      if (score === max || (attempt >= 39 && best)) break;
    }
    const res = best ? { ...best, duplicate: false } : { seed: lastSeed, traits: lastTraits, duplicate: true };
    usedCombos.add(comboKey(res.traits));
    for (const cat of CATEGORY_ORDER) (usedValues[cat] = usedValues[cat] || new Set()).add(res.traits[cat]);
    return res;
  }

  function estimateComboSpace(opts) {
    const locks = opts.locks || {};
    let space = 1;
    for (const cat of CATEGORY_ORDER) {
      const ll = lockList(locks, cat).length;
      if (ll) { space *= ll; continue; }
      let n;
      if (opts.oneOfOne) n = ONE_OF_ONE_PICKERS[cat].length;
      else if (opts.tier && opts.tier !== 'all') {
        let pool = [];
        for (const tr of TIER_FALLBACK[opts.tier]) { pool = TRAITS[cat].filter(t => t.rarity === tr); if (pool.length) break; }
        n = pool.length;
      } else n = TRAITS[cat].filter(t => !t.cute && !t.retired).length;
      space *= n;
      if (space > 1e12) return Infinity;
    }
    return space;
  }

  // Shared batch core. step() rolls the next piece; generateBatch runs it straight through,
  // generateBatchAsync yields to the browser between chunks so huge supplies don't freeze the page.
  function batchCore(opts) {
    const count = Math.max(1, Math.floor(Number(opts.count) || 1));
    const ones = Math.min(count, Math.max(0, Math.floor(Number(opts.oneOfOnes) || 0)));
    const baseSeed = opts.seed != null ? String(opts.seed) : String(Date.now());
    // 1/1s come first: #1..#N are the 1/1s, regular pieces follow
    const usedCombos = new Set(), usedOneValues = {};
    const regSpace = estimateComboSpace({ locks: opts.locks, tier: opts.tier });
    const oneSpace = estimateComboSpace({ locks: opts.locks, oneOfOne: true });
    const budgetFor = (space, need) => Math.min(600, Math.max(40, Number.isFinite(space) && space < need * 4 ? 600 : 60));
    const regBudget = budgetFor(regSpace, count - ones), oneBudget = budgetFor(oneSpace, ones);
    const out = { pieces: new Array(count), dupes: 0, baseSeed,
      warnings: {
        regular: Number.isFinite(regSpace) && regSpace < count - ones ? regSpace : null,
        oneOfOne: Number.isFinite(oneSpace) && oneSpace < ones ? oneSpace : null
      } };
    let i = 0;
    return {
      count, out,
      done: () => i >= count,
      progress: () => i,
      step() {
        const isOne = i < ones;
        const o = { locks: opts.locks, tier: isOne ? 'rare' : opts.tier, oneOfOne: isOne };
        const res = isOne ? generateVariedOneOfOne(baseSeed, i, o, usedCombos, usedOneValues, oneBudget)
          : generateUnique(baseSeed, i, o, usedCombos, regBudget);
        if (res.duplicate) out.dupes++;
        out.pieces[i] = { index: i + 1, seed: res.seed, isOneOfOne: isOne, traits: res.traits, duplicate: res.duplicate };
        i++;
      }
    };
  }

  function generateBatch(opts) {
    const c = batchCore(opts);
    while (!c.done()) c.step();
    return c.out;
  }

  // onProgress(done, total) is called between chunks; isCancelled() lets a newer run abort this one.
  async function generateBatchAsync(opts, onProgress, isCancelled) {
    const c = batchCore(opts);
    const CHUNK_MS = 30;
    while (!c.done()) {
      const t0 = Date.now();
      while (!c.done() && Date.now() - t0 < CHUNK_MS) c.step();
      if (onProgress) onProgress(c.progress(), c.count);
      if (isCancelled && isCancelled()) return null;
      if (!c.done()) await new Promise(r => setTimeout(r, 0));
    }
    return c.out;
  }

  /* --------------------------------------------------------- GEOMETRY */
  // Crude hand line: subdivide each segment and jitter every vertex, no smoothing.
  function wob(rng, pts, closed, amt, step) {
    amt = amt == null ? 1.2 : amt; step = step || 7;
    let seq = pts;
    if (closed) {
      const a = pts[0], b = pts[1] || pts[0];
      seq = pts.concat([a, [a[0] + (b[0] - a[0]) * 0.18, a[1] + (b[1] - a[1]) * 0.18]]); // slight overshoot
    }
    const q = [];
    for (let i = 0; i < seq.length - 1; i++) {
      const a = seq[i], b = seq[i + 1];
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
      for (let k = 0; k < n; k++) {
        const t = k / n;
        q.push([a[0] + (b[0] - a[0]) * t + jit(rng, amt), a[1] + (b[1] - a[1]) * t + jit(rng, amt)]);
      }
    }
    const l = seq[seq.length - 1];
    q.push([l[0] + jit(rng, amt * 0.5), l[1] + jit(rng, amt * 0.5)]);
    // smooth through the jittered vertices (quadratic curves via midpoints) so the wobble reads as a flowing pen line
    let d = 'M' + f(q[0][0]) + ',' + f(q[0][1]);
    if (q.length === 2) return d + 'L' + f(q[1][0]) + ',' + f(q[1][1]);
    for (let i = 1; i < q.length - 1; i++) {
      const a = q[i], b = q[i + 1];
      d += 'Q' + f(a[0]) + ',' + f(a[1]) + ' ' + f((a[0] + b[0]) / 2) + ',' + f((a[1] + b[1]) / 2);
    }
    const e = q[q.length - 1];
    return d + 'L' + f(e[0]) + ',' + f(e[1]);
  }
  // main line + faint ghost pass, like a pen going over it twice
  function sketch(rng, pts, closed, ink, o) {
    o = o || {};
    const w = o.w || LW, amt = o.amt == null ? 0.7 : o.amt * 0.6, step = o.step || 7;
    let s = `<path d="${wob(rng, pts, closed, amt, step)}" fill="${o.fill || 'none'}" stroke="${ink}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round"${o.opacity ? ` opacity="${o.opacity}"` : ''}/>`;
    if (o.ghost === true) {
      // faint ghost pass for the scrawled feel; kept close and light so it doesn't read as blur at tile size
      s += `<path d="${wob(rng, pts, closed, amt * 1.25, step * 1.3)}" fill="none" stroke="${ink}" stroke-width="${f(w * 0.4)}" stroke-linecap="round" opacity=".12"/>`;
    }
    return s;
  }
  function ellipsePts(rng, cx, cy, rx, ry, n, rj) {
    const pts = [];
    const rot = rng() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const a = rot + (i / n) * Math.PI * 2;
      const k = 1 + jit(rng, rj || 0.04);
      pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    return pts;
  }
  const circ = (rng, cx, cy, r, n) => ellipsePts(rng, cx, cy, r, r, n || Math.max(8, Math.round(r * 1.1)), 0.06);
  const closedD = (pts) => 'M' + pts.map(p => f(p[0]) + ',' + f(p[1])).join('L') + 'Z';
  function heartPts(cx, cy, s) {
    const pts = [];
    for (let i = 0; i < 20; i++) {
      const t = (i / 20) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      pts.push([cx + x * s / 16, cy + y * s / 16]);
    }
    return pts;
  }

  const HEAD = {
    round:   { rx: 76, ry: 72, eyeY: -12, noseY: 38 },
    long:    { rx: 64, ry: 86, eyeY: -22, noseY: 46 },
    square:  { rx: 82, ry: 72, eyeY: -16, noseY: 36 },
    pointed: { rx: 80, ry: 74, eyeY: -14, noseY: 40 }
  };

  function headPts(rng, shape) {
    const P = HEAD[shape];
    const J = (p, a) => [HX + p[0] + jit(rng, a), HY + p[1] + jit(rng, a)];
    switch (shape) {
      case 'round': return ellipsePts(rng, HX, HY, P.rx, P.ry, 22, 0.035);
      case 'long': return ellipsePts(rng, HX, HY, P.rx, P.ry, 22, 0.03).map(p => {
        const dy = (p[1] - HY) / P.ry;
        return dy > 0 ? [HX + (p[0] - HX) * (1 - 0.22 * dy * dy), p[1]] : p;
      });
      // boxer: flat broad skull, cheeks that bulge out below the eyes, square jaw
      case 'square': return [[-66, -72], [0, -76], [66, -72], [82, -40], [88, 10], [78, 52], [50, 74], [-50, 74], [-78, 52], [-88, 10], [-82, -40]].map(p => J(p, 4));
      // shepherd: wide across the brow, tapering down to a narrower jaw
      case 'pointed': return [[-54, -74], [0, -84], [54, -74], [82, -40], [74, 14], [50, 56], [26, 76], [-26, 76], [-50, 56], [-74, 14], [-82, -40]].map(p => J(p, 4));
    }
  }

  /* ------------------------------------------------------------- EARS */
  const EARS = {
    perky:        { front: false, ax: 0.72, ay: 0.66, pts: [[20, 14], [0, -44], [-20, -64], [-28, -46], [-30, 8]] },
    folded:       { front: false, ax: 0.70, ay: 0.66, pts: [[20, 12], [8, -20], [-12, -28], [-34, -18], [-48, 4], [-46, 20], [-32, 10], [-18, 8]] },
    rose:         { front: false, ax: 0.78, ay: 0.58, pts: [[18, 12], [2, -18], [-24, -24], [-44, -10], [-52, 6], [-32, 2], [-16, 10]] },
    floppy_long:  { front: true,  ax: 0.66, ay: 0.64, pts: [[14, -8], [-20, -12], [-40, 20], [-44, 78], [-30, 104], [-14, 96], [-6, 50], [4, 14]] },
    floppy_short: { front: true,  ax: 0.68, ay: 0.64, pts: [[14, -6], [-20, -10], [-38, 18], [-36, 50], [-20, 60], [-6, 36]] }
  };

  function earPts(rng, earId, P, side) {
    const E = EARS[earId];
    const ax = HX + side * P.rx * E.ax, ay = HY - P.ry * E.ay;
    const sc = 0.9 + rng() * 0.2;
    return E.pts.map(p => [ax + (side === -1 ? p[0] : -p[0]) * sc + jit(rng, 3), ay + p[1] * sc + jit(rng, 3)]);
  }

  // where a ray from the head centre at angle a crosses the head outline
  function rayHit(pts, a) {
    const dx = Math.cos(a), dy = Math.sin(a); let best = null, bt = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], ex = x1 - x0, ey = y1 - y0, den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const tt = ((x0 - HX) * ey - (y0 - HY) * ex) / den, u = ((x0 - HX) * dy - (y0 - HY) * dx) / den;
      if (tt > 0 && u >= 0 && u <= 1 && tt < bt) { bt = tt; best = [HX + dx * tt, HY + dy * tt]; }
    }
    return best;
  }
  function hatchLines(rng, x0, y0, x1, y1, spacing, angleDeg, ink, w, op) {
    const t = Math.tan(angleDeg * Math.PI / 180);
    let s = '';
    const span = (y1 - y0) + Math.abs(t) * (x1 - x0);
    for (let c = -span; c < span * 2; c += spacing + jit(rng, 1.2)) {
      const ya = y0 + c, yb = y0 + c + t * (x1 - x0);
      s += `M${f(x0)},${f(ya + jit(rng, 1))}L${f(x1)},${f(yb + jit(rng, 1))}`;
    }
    return `<path d="${s}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
  }

  /* ----------------------------------------------------------- RENDER */

// crisp spark crackle (animate only): discrete on/off bursts like a lightning strobe, never a smooth fade
function sparkFlash(inner, d, b, lo) {
  const v = `${lo};${lo};1;0.1;1;0.3;1;0.15;${lo};${lo}`;
  return `<g opacity="${lo}"><animate attributeName="opacity" values="${v}" keyTimes="0;0.5;0.53;0.56;0.6;0.63;0.67;0.7;0.76;1" dur="${d.toFixed(2)}s" begin="-${b.toFixed(2)}s" calcMode="discrete" repeatCount="indefinite"/>${inner}</g>`;
}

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
// scene motion helpers (animate on): kinds can be combined, e.g. 'drift sweep'
function sceneWrap(m, kinds, seed, index, W, H, X, Y) {
  W = W || 600; H = H || 600; X = X || 0; Y = Y || 0;
  const r = mulberry32((((seed ?? 0) * 4093) + (index | 0) * 151 + 29) >>> 0), t = (v) => v.toFixed(2);
  const has = (k) => (' ' + kinds + ' ').indexOf(' ' + k + ' ') >= 0;
  let out = m;
  // drift / jitter move the whole background: draw it 4% larger so its edges never come into view
  // (a 6-7px drift used to uncover a strip down the side, white in GIFs)
  if (has('drift') || has('jitter')) { const cx = X + W / 2, cy = Y + H / 2; out = '<g transform="translate(' + t(cx) + ' ' + t(cy) + ') scale(1.04) translate(' + t(-cx) + ' ' + t(-cy) + ')">' + out + '</g>'; }
  if (has('drift')) out = `<g><animateTransform attributeName="transform" type="translate" values="0 0;${t(W * 0.014)} ${t(-H * 0.008)};${t(-W * 0.01)} ${t(H * 0.006)};0 0" dur="${t(16 + r() * 8)}s" begin="-${t(r() * 10)}s" repeatCount="indefinite"/>${out}</g>`;
  if (has('breathe')) out = `<g opacity="1"><animate attributeName="opacity" values="1;0.72;1" dur="${t(3.5 + r() * 2.5)}s" begin="-${t(r() * 3)}s" repeatCount="indefinite"/>${out}</g>`;
  if (has('jitter')) out = `<g><animateTransform attributeName="transform" type="translate" values="0 0;${t(W * 0.005)} ${t(-H * 0.003)};${t(-W * 0.004)} ${t(H * 0.002)};${t(W * 0.002)} ${t(H * 0.005)};0 0" dur="0.7s" calcMode="discrete" repeatCount="indefinite"/>${out}</g>`;
  if (has('sweep')) out += `<rect x="${X}" y="${Y}" width="${W}" height="${t(H * 0.06)}" fill="#ffffff" opacity="0.07"><animateTransform attributeName="transform" type="translate" values="0 ${t(-H * 0.08)};0 ${t(H * 1.02)}" dur="${t(4 + r() * 3)}s" begin="-${t(r() * 4)}s" repeatCount="indefinite"/></rect>`;
  if (has('rise')) for (let i = 0; i < 6; i++) { const x = X + r() * W, d = 5 + r() * 5, b = r() * 8; out += `<circle cx="${t(x)}" cy="${t(Y + H * 0.92)}" r="${t(W * (0.004 + r() * 0.006))}" fill="none" stroke="#e8f0ec" stroke-width="${t(W * 0.0025)}" opacity="0"><animate attributeName="opacity" values="0;0.6;0" dur="${t(d)}s" begin="-${t(b)}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;${t((r() - 0.5) * W * 0.04)} ${t(-H * 0.35)}" dur="${t(d)}s" begin="-${t(b)}s" repeatCount="indefinite"/></circle>`; }
  return out;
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

  function renderSVG(piece, opts) {
    const animate = !!(opts && opts.animate);
    const t = piece.traits;
    const rng = mulberry32(hashSeed(piece.seed, 'render'));
    const uid = (piece.seed >>> 0).toString(36);
    const bg = findTrait('background', t.background);
    const bgBase = bg.hex;
    const darkBg = luma(bgBase) < 110;
    const ink = darkBg ? '#ecebe6' : '#141414';
    const solidFace = t.coat === 'solid_face';
    // coloured (1/1) backgrounds: head/ear fills use a neutral paper tone, never the background colour
    const fillBase = bg.exclusive ? (darkBg ? '#141414' : '#f3f3f1') : bgBase;
    // coat colour: Ink keeps the original look (the coat takes the background tone); real colours fill head, ears and neck.
    // Solid face on a coloured coat is a real dark mask (muzzle, bridge and round the eyes, like a mastiff or pug);
    // the features are then drawn for that mask.
    const cc = findTrait('coatColor', t.coatColor || 'ink'), classic = !cc || !cc.hex;
    const coatHex = classic ? fillBase : cc.hex;
    const masked = solidFace && !classic, maskHex = mixHex(coatHex, '#000000', 0.82);
    const headFill = solidFace ? (classic ? ink : mixHex(coatHex, '#000000', 0.2)) : coatHex;
    const neckFill = masked ? coatHex : headFill;
    const faceFill = headFill; void maskHex;
    // features flip to whatever reads on the face: light on dark coats, dark on light ones
    const featInk = classic ? (solidFace ? (darkBg ? '#141414' : '#f3f3f1') : ink) : (luma(faceFill) < 128 ? '#ecebe6' : '#141414');
    const coatInk = classic ? ink : (luma(headFill) < 128 ? '#ecebe6' : '#141414');
    const eyeT = findTrait('eyeColor', t.eyeColor);
    let eyeHex = eyeT && eyeT.hex;
    if (eyeHex && t.eyeColor === 'white' && !darkBg && !solidFace) eyeHex = '#aab4ff';

    const P = HEAD[t.headShape];
    const hp = headPts(rng, t.headShape);
    const headD = closedD(hp);
    const tilt = jit(rng, 5);

    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}">`;
    svg += `<defs>` +
      (animate ? `<radialGradient id="eg${uid}"><stop offset="0" stop-color="${eyeHex || '#ffffff'}"/><stop offset="0.45" stop-color="${eyeHex || '#ffffff'}" stop-opacity="0.8"/><stop offset="1" stop-color="${eyeHex || '#ffffff'}" stop-opacity="0"/></radialGradient>` : '') +
      `<filter id="gl${uid}" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="2.5"/></filter>` +
      `<filter id="bl${uid}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>` +
      `<clipPath id="hc${uid}"><path d="${headD}"/></clipPath></defs>`;

    { const bgm = backgroundMarkup(rng, t.background, bgBase, ink, uid, animate);
      svg += animate ? sceneWrap(liveBg(bgm, piece.seed, piece.index), t.background === 'smoke' ? 'rise' : '' /* the scene holds still, only its specks move (as in Gen 3); fading it let the page show through as a grey flash */, piece.seed, piece.index, WIDTH, HEIGHT) + ambientBg(0, 0, WIDTH, HEIGHT, uid + '_' + piece.index, piece.seed, piece.index) : bgm; }

    const headStart = svg.length;
    // live: only the head moves (ears, head, face), pivoting where it meets the neck; the neck and chest stay put.
    // Inside the head group's scale, so distances are divided by HEAD_SCALE.
    const hmv = animate ? liveHeadMove(mulberry32(hashSeed(piece.seed, 'headmove') ^ (piece.index * 131)), HX, HY + P.ry * 0.75, 1 / HEAD_SCALE, 0.8) : null;
    svg += `<g transform="translate(${HX},${HY}) scale(${HEAD_SCALE}) rotate(${f(tilt)}) translate(${-HX},${-HY})">`;

    /* neck and chest: the head sits on a furry neck that widens into the chest and runs off the bottom of the frame.
       Own seeded stream, so the head itself is unchanged by it. */
    {
      const nr = mulberry32(hashSeed(piece.seed, 'dog-neck'));
      const bot = HY + 175, w0 = P.rx * 0.6, y0 = HY + P.ry * 0.35, w1 = P.rx * 1.25 + nr() * 10;
      const side = (sd) => { const pts = []; for (let k = 0; k <= 8; k++) { const u = k / 8; pts.push([HX + sd * (w0 + (w1 - w0) * Math.pow(u, 0.8)) + jit(nr, 1.5), y0 + (bot - y0) * u]); } return pts; };
      const L = side(-1), R = side(1);
      svg += `<path d="${closedD(L.concat(R.slice().reverse()))}" fill="${neckFill}"/>`;
      // ruff: fur tufts along both sides of the neck, pointing out and down
      for (const pts of [L, R]) {
        const sd = pts === L ? -1 : 1;
        let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
        for (let k = 0; k < pts.length - 1; k++) {
          const [xa, ya] = pts[k], [xb, yb] = pts[k + 1];
          const m = 1 + (nr() < 0.6 ? 1 : 1);
          for (let q = 1; q <= m; q++) {
            const u = q / m, x = xa + (xb - xa) * u, y = ya + (yb - ya) * u, tl = 5 + nr() * 4, dn = 7 + nr() * 4;
            const tx = x + sd * tl, ty = y + dn - (yb - ya) * 0.35;
            d += `Q${f(x + sd * tl * 0.3 - (xb - xa) * 0.2)},${f(y - (yb - ya) * 0.3)} ${f(tx)},${f(ty)}Q${f(x + sd * tl * 0.2)},${f(y + dn * 0.2)} ${f(x)},${f(y)}`;
          }
        }
        svg += `<path d="${d}" fill="${neckFill}" stroke="${ink}" stroke-width="${f(LW * 0.9)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      // chest fur: soft V strokes down the middle, in a tone blended with the coat
      const tone = mixHex(neckFill, classic ? (solidFace ? featInk : ink) : coatInk, 0.4);
      let cd = '';
      for (let k = 0; k < 9; k++) {
        const x = HX + jit(nr, P.rx * 0.75), y = HY + P.ry + 8 + nr() * (bot - HY - P.ry - 10), len = 6 + nr() * 6, lean = (x < HX ? 1 : -1) * (0.3 + nr() * 0.3);
        cd += `M${f(x)},${f(y)}l${f(lean * len)},${f(len)}`;
      }
      svg += `<path d="${cd}" fill="none" stroke="${tone}" stroke-width="1.2" stroke-linecap="round" opacity=".55"/>`;
      // collar goes over the chest fur
      if (t.collar && t.collar !== 'none') svg += collarMarkup(mulberry32(hashSeed(piece.seed, 'dog-collar')), t.collar, P, w0, w1, y0, bot, ink);
    }

    if (hmv) svg += hmv.open;
    /* ears */
    const earL = earPts(rng, t.ears, P, -1), earR = earPts(rng, t.ears, P, 1);
    const earFill = t.earTone === 'solid' ? (classic ? ink : mixHex(coatHex, '#000000', 0.5)) : coatHex;
    const drawEar = (pts, side) => {
      let s = sketch(rng, pts, true, ink, { fill: earFill });
      if (t.earTone === 'hatched') {
        const id = `ec${uid}${side < 0 ? 'l' : 'r'}`;
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
        s += `<clipPath id="${id}"><path d="${closedD(pts)}"/></clipPath><g clip-path="url(#${id})">` +
          hatchLines(rng, Math.min(...xs) - 4, Math.min(...ys) - 4, Math.max(...xs) + 4, Math.max(...ys) + 4, 5, side * 38, ink, 1.1, 0.85) + `</g>`;
      }
      // v2 ear detail (own seeded stream, so traits and the rest of the piece are unchanged):
      // a soft inner ear with its own contour, fur ticks along the outer edge, a fold crease on
      // floppy / folded / rose ears
      {
        const dr = mulberry32(hashSeed(piece.seed, 'ear-detail' + side));
        const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
        const solidEar = t.earTone === 'solid', contrast = ink === '#ecebe6' ? '#141414' : '#ecebe6', line = solidEar ? contrast : ink;
        const inner = pts.map(p => [cx + (p[0] - cx) * 0.6, cy + (p[1] - cy) * 0.6 + 3]);
        dr(); dr(); void line;
        if (t.ears === 'perky' || t.ears === 'rose') {
          // the inside of an upright ear: warm skin tone, darker deep in the base, pale fur tufts growing in from the edge
          const skin = mixHex(earFill, t.vibe === 'cute' ? '#eaa2a6' : '#b67c78', 0.55);
          s += `<path d="${closedD(inner)}" fill="${skin}"/>`;
          const deep = pts.map(p => [cx + (p[0] - cx) * 0.32, cy + (p[1] - cy) * 0.32 + 8]);
          s += `<path d="${closedD(deep)}" fill="${mixHex(skin, '#000000', 0.3)}" opacity=".55"/>`;
          let tufts = '';
          for (let k = 1; k < inner.length - 1; k++) { const [x, y] = inner[k], vx = cx - x, vy = cy + 6 - y, L = Math.hypot(vx, vy) || 1; tufts += `M${f(x)},${f(y)}l${f(vx / L * 7)},${f(vy / L * 7 + 2)}`; }
          s += `<path d="${tufts}" fill="none" stroke="${mixHex(earFill, '#f4efe6', 0.6)}" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>`;
        } else {
          // an ear flap seen from the front: just a soft shadow where it folds
          s += `<path d="${closedD(inner)}" fill="${mixHex(earFill, '#000000', 0.35)}" opacity=".3"/>`;
        }
        // fur ticks: short strokes pointing outward along the ear's outer edge
        let ticks = '';
        for (let k = 1; k < pts.length - 1; k++) {
          const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
          for (let m = 0; m < 2; m++) {
            if (m) { dr(); dr(); dr(); dr(); continue; }
            const tt = 0.25 + m * 0.45 + dr() * 0.1, x = x0 + (x1 - x0) * tt, y = y0 + (y1 - y0) * tt;
            const vx = x - cx, vy = y - cy, L = Math.hypot(vx, vy) || 1, len = 4 + dr() * 4;
            ticks += `M${f(x - vx / L * 1.5)},${f(y - vy / L * 1.5)}l${f(vx / L * len + jit(dr, 1.2))},${f(vy / L * len + jit(dr, 1.2))}`;
          }
        }
        s += `<path d="${ticks}" stroke="${ink}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".9"/>`;
        if (t.ears !== 'perky') {
          const a0 = pts[1], a1 = pts[Math.min(pts.length - 2, 3)];
          s += `<path d="${wob(dr, [[a0[0] * 0.7 + cx * 0.3, a0[1] * 0.7 + cy * 0.3], [cx, cy], [a1[0] * 0.7 + cx * 0.3, a1[1] * 0.7 + cy * 0.3]], false, 1, 5)}" fill="none" stroke="${line}" stroke-width="1.7" stroke-linecap="round" opacity=".75"/>`;
        }
      }
      if (solidFace && t.earTone === 'solid') {
        // solid ear on a solid face: light inner contour + fold stroke so the ear separates from the head
        const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
        const inner = pts.map(p => [cx + (p[0] - cx) * 0.62, cy + (p[1] - cy) * 0.62]);
        s += `<path d="${wob(rng, inner, true, 1.1, 6)}" fill="none" stroke="${featInk}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" opacity=".7" stroke-dasharray="${f(14 + rng() * 10)} ${f(4 + rng() * 5)}"/>`;
        s += `<path d="${wob(rng, [[cx + side * 3, cy - 12], [cx - side * 2, cy + 14]], false, 1, 5)}" fill="none" stroke="${featInk}" stroke-width="1" stroke-linecap="round" opacity=".5"/>`;
      }
      return s;
    };
    const twitch = (markup, pts, side) => {
      if (!animate) return markup;
      const bx = (pts[0][0] + pts[pts.length - 1][0]) / 2, by = (pts[0][1] + pts[pts.length - 1][1]) / 2;
      const tr = mulberry32(hashSeed(piece.seed, 'ear-twitch')), d = (3 + tr() * 3).toFixed(2), k = (0.3 + tr() * 0.4).toFixed(2);
      const amt = (EARS[t.ears].front ? 4 : 7) * side;
      return `<g><animateTransform attributeName="transform" type="rotate" values="0 ${f(bx)} ${f(by)};0 ${f(bx)} ${f(by)};${amt} ${f(bx)} ${f(by)};0 ${f(bx)} ${f(by)};0 ${f(bx)} ${f(by)}" keyTimes="0;${k};${(+k + 0.05).toFixed(2)};${(+k + 0.12).toFixed(2)};1" dur="${d}s" repeatCount="indefinite"/>${markup}</g>`;
    };
    if (!EARS[t.ears].front) svg += twitch(drawEar(earL, -1), earL, -1) + twitch(drawEar(earR, 1), earR, 1);

    /* fur drawn behind the head fill (roots get covered) */
    if (t.fur === 'spiky') {
      const n = 16 + Math.floor(rng() * 8);
      let d = '';
      for (let i = 0; i < n; i++) {
        const a = -Math.PI * 0.8 + (i / (n - 1)) * Math.PI * 0.6 + jit(rng, 0.05); // crown only: spikes out the sides read as cat whiskers
        const r0 = 0.75, r1 = 1 + (0.14 + rng() * 0.16) * 0.6;
        if (i % 2) { jit(rng, 0.04); continue; }
        d += `M${f(HX + Math.cos(a) * P.rx * r0)},${f(HY + Math.sin(a) * P.ry * r0)}L${f(HX + Math.cos(a + jit(rng, 0.04)) * P.rx * r1)},${f(HY + Math.sin(a) * P.ry * r1 - (t.headShape === 'pointed' ? 18 * Math.max(0, -Math.sin(a)) * (1 - Math.abs(Math.cos(a))) : 0))}`;
      }
      svg += `<path d="${d}" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/>`;
    } else if (t.fur === 'tuft') {
      const top = Math.min(...hp.map(p => p[1]));
      const n = 3 + Math.floor(rng() * 3);
      for (let i = 0; i < n; i++) {
        const x = HX + (i - (n - 1) / 2) * 11 + jit(rng, 3);
        svg += sketch(rng, [[x - 5, top + 12], [x + jit(rng, 6), top - 16 - rng() * 14], [x + 5, top + 12]], false, ink, { w: 1.8, step: 6, ghost: false });
      }
    }

    /* head */
    svg += `<path d="${headD}" fill="${headFill}"/>`;
    svg += `<g clip-path="url(#hc${uid})">` + coatMarkup(rng, t.coat, P, coatInk, uid) + (solidFace ? ((d) => masked ? '' : d)(solidFaceDepth(rng, P, hp, featInk)) : '') + `</g>`;
    svg += sketch(rng, hp, true, ink, { step: 8 });
    {
      const cr = mulberry32(hashSeed(piece.seed, 'dog-cheeks'));
      let d = '';
      for (let i = 0; i < hp.length; i++) {
        const [xa, ya] = hp[i], [xb, yb] = hp[(i + 1) % hp.length], L = Math.hypot(xb - xa, yb - ya), n = Math.max(1, Math.round(L / (t.fur === 'shaggy' ? 9 : 13)));
        for (let k = 0; k < n; k++) {
          const u = (k + 0.5) / n, x = xa + (xb - xa) * u, y = ya + (yb - ya) * u;
          if (y < HY + P.ry * (t.fur === 'shaggy' ? -0.4 : 0.05) || y > HY + P.ry * 0.78 || Math.abs(x - HX) < P.rx * 0.4) continue;
          const vx = x - HX, vy = y - HY, vl = Math.hypot(vx, vy), ox = vx / vl, oy = vy / vl, tl = (t.fur === 'shaggy' ? 7 : 4) + cr() * 3;
          // a tuft: out from the line and swept downward
          d += `M${f(x - ox * 2)},${f(y - oy * 2 - 3)}Q${f(x + ox * tl * 0.6)},${f(y + oy * tl * 0.4)} ${f(x + ox * tl)},${f(y + oy * tl + 4)}`;
        }
      }
      svg += `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${f(LW * 0.8)}" stroke-linecap="round"/>`;
    }

    if (EARS[t.ears].front) svg += twitch(drawEar(earL, -1), earL, -1) + twitch(drawEar(earR, 1), earR, 1);

    if (t.fur === 'shaggy') {
      const n = 5 + Math.floor(rng() * 4);
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1;
        const a = -Math.PI / 2 + side * (0.25 + rng() * 0.9);
        rng(); rng(); rng(); rng(); void a; // same draws as before, so the rest of the face keeps its layout
      }
    }

    if (t.fur === 'shaggy') {
      // topknot: a few soft curls sitting on the crown, rooted on the outline
      const tr = mulberry32(hashSeed(piece.seed, 'dog-topknot'));
      let d = '';
      for (let k = 0; k < 7; k++) {
        const a = -Math.PI / 2 + (k - 3) * 0.16 + jit(tr, 0.04), p = rayHit(hp, a); if (!p) continue;
        const len = 9 + tr() * 6, sd = k < 3 ? -1 : 1;
        d += `M${f(p[0])},${f(p[1] + 3)}q${f(sd * 2)},${f(-len * 0.8)} ${f(sd * len * 0.55)},${f(-len * 0.7)}`;
      }
      svg += `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${f(LW * 0.85)}" stroke-linecap="round"/>`;
    }
    svg += featureMarkup(rng, t, P, ink, featInk, faceFill, eyeHex, uid, animate);
    if (hmv) svg += hmv.close;
    svg += `</g>`;
    // compensate the head scale, then boost weights so lines read bold; a small seeded per-stroke
    // variation mimics uneven pen pressure
    const prng = mulberry32(hashSeed(piece.seed, 'pressure'));
    svg = svg.slice(0, headStart) + svg.slice(headStart).replace(/ stroke-width="([\d.]+)"/g, (m, w) => ` stroke-width="${f(parseFloat(w) * LINE_BOOST * (0.88 + prng() * 0.24) / HEAD_SCALE)}"`);
    return svg + `</svg>`;
  }

  // dark face mask: round both eyes and down the bridge into the muzzle, soft-edged where it meets the coat
  function maskMarkup(P, hex, uid) {
    const ey = HY + P.eyeY, ex = P.rx * 0.38, py = HY + P.noseY;
    const pts = [[HX - ex - 22, ey - 6], [HX - ex, ey - 20], [HX - 8, ey - 12], [HX + 8, ey - 12], [HX + ex, ey - 20], [HX + ex + 22, ey - 6],
      [HX + ex + 16, ey + 16], [HX + 34, py - 4], [HX + 40, py + 24], [HX + 26, py + 52], [HX - 26, py + 52], [HX - 40, py + 24], [HX - 34, py - 4], [HX - ex - 16, ey + 16]];
    let d = 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + 'Z';
    return `<defs><filter id="mk${uid}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter></defs><path d="${d}" fill="${hex}" filter="url(#mk${uid})" stroke="${hex}" stroke-width="6" stroke-linejoin="round"/>`;
  }
  function collarMarkup(r, style, P, w0, w1, y0, bot, ink) {
    const y = Math.max(HY + P.ry, HY + P.noseY + 50) + 8, sag = 10, u = (y - y0) / (bot - y0), w = (w0 + (w1 - w0) * Math.pow(u, 0.8)) + 2; // below the chin and the snout, edge to edge
    const at = (k) => { const x = HX - w + 2 * w * k; return [x, y + sag * (1 - Math.pow(2 * k - 1, 2))]; }; // k: 0..1 across the neck
    const band = (h) => { const top = [], btm = []; for (let i = 0; i <= 16; i++) { const [x, yy] = at(i / 16); top.push([x, yy - h / 2]); btm.push([x, yy + h / 2]); } return closedD(top.concat(btm.reverse())); };
    let s = '';
    // the back of the collar showing above the front band at both sides, where it wraps round the neck
    const back = (col, h) => { let d = ''; for (const sd of [-1, 1]) { const x0 = HX + sd * w, x1 = HX + sd * (w - 14); d += 'M' + f(x0) + ',' + f(y - h * 0.3) + 'Q' + f(HX + sd * (w - 6)) + ',' + f(y - h * 1.1) + ' ' + f(x1) + ',' + f(y - h * 0.9); } return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + f(h * 0.7) + '" stroke-linecap="round" opacity=".85"/>'; };
    if (style === 'leather') {
      s += `<path d="${band(10)}" fill="#7a3a1c" stroke="#1a0f08" stroke-width="1.6" stroke-linejoin="round"/>`;
      let st = ''; for (let i = 0; i < 16; i++) { const [xa, ya] = at(i / 16 + 0.01), [xb, yb] = at(i / 16 + 0.04); st += `M${f(xa)},${f(ya - 2.5)}L${f(xb)},${f(yb - 2.5)}M${f(xa)},${f(ya + 2.5)}L${f(xb)},${f(yb + 2.5)}`; }
      s += `<path d="${st}" stroke="#d9a877" stroke-width=".9" opacity=".8"/>`;
      const [cx, cy] = at(0.5 + (r() - 0.5) * 0.1);
      s += `<path d="M${f(cx)},${f(cy + 4)}l0,5" stroke="#9aa0a4" stroke-width="1.6"/><circle cx="${f(cx)}" cy="${f(cy + 15)}" r="7" fill="#d6b24a" stroke="#3a2a08" stroke-width="1.4"/><circle cx="${f(cx - 2)}" cy="${f(cy + 13)}" r="2" fill="#fff3c4" opacity=".7"/>`;
    } else if (style === 'spiked') {
      s += `<path d="${band(11)}" fill="#1b1b1d" stroke="#000" stroke-width="1.4" stroke-linejoin="round"/>`;
      for (let i = 1; i < 10; i++) {
        const k = i / 10, [x, yy] = at(k), [x2, y2] = at(k + 0.01), ang = Math.atan2(y2 - yy, x2 - x), nx = Math.sin(ang), ny = -Math.cos(ang);
        const L = 9 + r() * 2, bw = 3.6;
        s += `<path d="M${f(x - Math.cos(ang) * bw)},${f(yy - Math.sin(ang) * bw)}L${f(x - nx * -L)},${f(yy - ny * -L)}L${f(x + Math.cos(ang) * bw)},${f(yy + Math.sin(ang) * bw)}Z" fill="#d3d7da" stroke="#2a2c2e" stroke-width="1" stroke-linejoin="round" transform="rotate(180 ${f(x)} ${f(yy)})"/>`;
      }
    } else if (style === 'chain') {
      for (let i = 0; i <= 13; i++) {
        const [x, yy] = at(i / 13), [x2, y2] = at(Math.min(1, i / 13 + 0.01)), ang = Math.atan2(y2 - yy, x2 - x) * 180 / Math.PI;
        s += i % 2 ? `<ellipse cx="${f(x)}" cy="${f(yy)}" rx="2.2" ry="5" transform="rotate(${f(ang + 90)} ${f(x)} ${f(yy)})" fill="none" stroke="#b6bcc0" stroke-width="2.4"/>`
                   : `<ellipse cx="${f(x)}" cy="${f(yy)}" rx="5.6" ry="3.4" transform="rotate(${f(ang)} ${f(x)} ${f(yy)})" fill="none" stroke="#c7ccd0" stroke-width="2.4"/>`;
      }
      s = `<g stroke-linecap="round">${s}</g>`;
    } else if (style === 'barbed') {
      // two twisted strands with barbs, a little rust and blood where it bites in
      let a = '', b = '';
      for (let i = 0; i <= 40; i++) { const k = i / 40, [x, yy] = at(k); a += (i ? 'L' : 'M') + f(x) + ',' + f(yy + Math.sin(k * 44) * 2.4); b += (i ? 'L' : 'M') + f(x) + ',' + f(yy - Math.sin(k * 44) * 2.4); }
      s += `<path d="${a}" fill="none" stroke="#8c9094" stroke-width="1.8"/><path d="${b}" fill="none" stroke="#6f7376" stroke-width="1.8"/>`;
      let barbs = '';
      for (let i = 1; i < 8; i++) { const [x, yy] = at(i / 8 + (r() - 0.5) * 0.03); barbs += `M${f(x - 4)},${f(yy - 5)}L${f(x + 4)},${f(yy + 5)}M${f(x + 4)},${f(yy - 5)}L${f(x - 4)},${f(yy + 5)}`; }
      s += `<path d="${barbs}" stroke="#a3a7aa" stroke-width="1.5" stroke-linecap="round"/>`;
      for (let i = 0; i < 3; i++) { const [x, yy] = at(0.15 + r() * 0.7), len = 5 + r() * 7; s += `<path d="M${f(x - 1.4)},${f(yy + 3)}L${f(x - 0.9)},${f(yy + 3 + len)}Q${f(x)},${f(yy + 6 + len)} ${f(x + 0.9)},${f(yy + 3 + len)}L${f(x + 1.4)},${f(yy + 3)}Z" fill="#a0081a" opacity=".85"/>`; }
    }
    return s;
  }

  function backgroundMarkup(rng, id, base, ink, uid, animate) {
    let s = `<rect width="${WIDTH}" height="${HEIGHT}" fill="${base}"/>`;
    const dots = (n, col, rmin, rmax, omin, omax) => {
      let o = '';
      for (let i = 0; i < n; i++) o += `<circle cx="${f(rng() * WIDTH)}" cy="${f(rng() * HEIGHT)}" r="${f(rmin + rng() * (rmax - rmin))}" fill="${col}" opacity="${f(omin + rng() * (omax - omin))}"/>`;
      return o;
    };
    const blobs = (n, cols, op) => {
      // animated version: soft-edged gradient ellipses instead of a live 16px blur (same look, far cheaper
      // to redraw every frame). The rng draws are identical, so the scene layout is the same.
      if (animate) {
        let o = '', defs = '';
        cols.forEach((c, k) => { defs += `<radialGradient id="sb${uid}${k}"><stop offset="0" stop-color="${c}" stop-opacity="${op}"/><stop offset="0.62" stop-color="${c}" stop-opacity="${op}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`; });
        for (let i = 0; i < n; i++) { const cx = rng() * WIDTH, cy = rng() * HEIGHT, rx = 40 + rng() * 70, ry = 30 + rng() * 50; o += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx + 26)}" ry="${f(ry + 26)}" fill="url(#sb${uid}${i % cols.length})"/>`; }
        return `<defs>${defs}</defs>` + o;
      }
      let o = `<g filter="url(#bl${uid})">`;
      for (let i = 0; i < n; i++) o += `<ellipse cx="${f(rng() * WIDTH)}" cy="${f(rng() * HEIGHT)}" rx="${f(40 + rng() * 70)}" ry="${f(30 + rng() * 50)}" fill="${cols[i % cols.length]}" opacity="${op}"/>`;
      return o + '</g>';
    };
    const scribbles = (n, col, op) => {
      let o = '';
      for (let i = 0; i < n; i++) {
        const x = rng() * WIDTH, y = rng() * HEIGHT;
        const pts = [];
        for (let k = 0; k < 4; k++) pts.push([x + jit(rng, 22), y + jit(rng, 22)]);
        o += `<path d="${wob(rng, pts, false, 1.5, 6)}" fill="none" stroke="${col}" stroke-width=".9" opacity="${op}"/>`;
      }
      return o;
    };
    switch (id) {
      case 'paper': s += dots(40, '#222', 0.6, 1.7, 0.3, 0.7) + scribbles(4 + Math.floor(rng() * 4), '#999', 0.35); break;
      case 'static':
        s += hatchLines(rng, 0, 0, WIDTH, HEIGHT, 5, 35, '#cfcfcc', 0.7, 0.8) + hatchLines(rng, 0, 0, WIDTH, HEIGHT, 7, -35, '#d8d8d5', 0.6, 0.6) + dots(20, '#333', 0.6, 1.4, 0.3, 0.6);
        break;
      case 'void': {
        s += dots(70, '#ffffff', 0.5, 1.4, 0.25, 0.9);
        for (let i = 0; i < 3; i++) {
          const x = rng() * WIDTH, y = rng() * HEIGHT, r = 3 + rng() * 3;
          s += `<path d="M${f(x - r)},${f(y)}L${f(x + r)},${f(y)}M${f(x)},${f(y - r)}L${f(x)},${f(y + r)}" stroke="#fff" stroke-width=".9" opacity=".8"/>`;
        }
        break;
      }
      case 'fog': s += blobs(8, ['#b4b4b4', '#6c6c6c', '#a0a0a0'], 0.6) + dots(14, '#222', 0.6, 1.3, 0.2, 0.5); break;
      case 'smoke': s += blobs(8, ['#3d3d3d', '#2a2a2a', '#4a4a4a'], 0.75) + dots(20, '#fff', 0.5, 1.1, 0.15, 0.5); break;
      case 'blood': {
        // dark clotted red with spatter and a few runs dripping from the top edge
        s += blobs(7, ['#4a0a0e', '#1a0204', '#5c0d12'], 0.8) + dots(26, '#8a0a14', 0.8, 3.2, 0.35, 0.8);
        for (let i = 0; i < 4; i++) {
          const x = 30 + rng() * (WIDTH - 60), len = 40 + rng() * 120, w = 2 + rng() * 3;
          s += `<path d="M${f(x - w)},0L${f(x - w * 0.7)},${f(len)}Q${f(x)},${f(len + w * 3)} ${f(x + w * 0.7)},${f(len)}L${f(x + w)},0Z" fill="#6e0a10" opacity=".85"/>`;
        }
        break;
      }
      case 'hatch': s += hatchLines(rng, 0, 0, WIDTH, HEIGHT, 8, 38, '#2b2b2b', 1, 1) + dots(16, '#fff', 0.5, 1.1, 0.15, 0.4); break;
      default: s += dots(34, ink, 0.6, 1.6, 0.2, 0.5) + scribbles(3, ink, 0.18); break; // 1/1 flat colours
    }
    return s;
  }

  // Solid face depth: broken inner rim, side hatch shading, brow/cheek contour strokes and a
  // scribbled sheen, all in the light feature ink at low opacity, so the face never reads as a flat blob.
  function solidFaceDepth(rng, P, hp, lite) {
    let s = '';
    const side = rng() < 0.5 ? -1 : 1;
    // broken inner rim following the head outline
    const rim = hp.map(p => [HX + (p[0] - HX) * 0.86, HY + (p[1] - HY) * 0.86]);
    s += `<path d="${wob(rng, rim, true, 1.3, 7)}" fill="none" stroke="${lite}" stroke-width="1.1" stroke-linecap="round" opacity=".45" stroke-dasharray="${f(20 + rng() * 18)} ${f(8 + rng() * 10)} ${f(6 + rng() * 6)} ${f(10 + rng() * 8)}"/>`;
    // hatch shading on one side (light side of the face)
    const xa = side < 0 ? HX - P.rx - 10 : HX + P.rx * 0.35, xb = side < 0 ? HX - P.rx * 0.35 : HX + P.rx + 10;
    s += hatchLines(rng, xa, HY - P.ry - 20, xb, HY + P.ry + 20, 5.5, side * 42, lite, 0.9, 0.28);
    // brow ridge + cheek contours
    const ey = HY + P.eyeY;
    for (const sd of [-1, 1]) {
      const ex = HX + sd * P.rx * 0.38;
      s += `<path d="${wob(rng, [[ex - 14, ey - 18], [ex, ey - 23], [ex + 14, ey - 18]], false, 1, 5)}" fill="none" stroke="${lite}" stroke-width="1" stroke-linecap="round" opacity=".35"/>`;
      s += `<path d="${wob(rng, [[HX + sd * P.rx * 0.62, ey + 14], [HX + sd * P.rx * 0.55, HY + P.noseY + 18], [HX + sd * P.rx * 0.32, HY + P.noseY + 34]], false, 1.2, 6)}" fill="none" stroke="${lite}" stroke-width="1.1" stroke-linecap="round" opacity=".4"/>`;
    }
    // muzzle mound around nose/mouth
    const ny = HY + P.noseY;
    s += `<path d="${wob(rng, [[HX - 26, ny - 12], [HX - 30, ny + 12], [HX - 14, ny + 30], [HX + 14, ny + 30], [HX + 30, ny + 12], [HX + 26, ny - 12]], false, 1.2, 6)}" fill="none" stroke="${lite}" stroke-width="1.1" stroke-linecap="round" opacity=".38"/>`;
    // scribbled sheen near the top of the head
    const sx = HX - side * P.rx * 0.35, sy = HY - P.ry * 0.55;
    let d = '';
    for (let k = 0; k < 7; k++) d += (k ? 'L' : 'M') + f(sx + (k % 2 ? 14 : -14) + jit(rng, 3)) + ',' + f(sy + k * 2.6 + jit(rng, 1.5));
    s += `<path d="${d}" fill="none" stroke="${lite}" stroke-width="1" stroke-linejoin="round" opacity=".4"/>`;
    return s;
  }

  function coatMarkup(rng, coat, P, ink, uid) {
    const eyeY = HY + P.eyeY, ex = P.rx * 0.38;
    const avoid = [[HX - ex, eyeY, 20], [HX + ex, eyeY, 20], [HX, HY + P.noseY + 8, 26]];
    const clear = (x, y, r) => avoid.every(a => Math.hypot(x - a[0], y - a[1]) > a[2] + r);
    let s = '';
    switch (coat) {
      case 'spots': {
        let placed = 0, tries = 0; const n = 4 + Math.floor(rng() * 5);
        while (placed < n && tries++ < 200) {
          const a = rng() * Math.PI * 2, rr = Math.sqrt(rng());
          const x = HX + Math.cos(a) * P.rx * rr, y = HY + Math.sin(a) * P.ry * rr, r = 5 + rng() * 7;
          if (!clear(x, y, r)) continue;
          s += `<path d="${closedD(ellipsePts(rng, x, y, r, r * (0.7 + rng() * 0.4), 6, 0.25))}" fill="${ink}"/>`;
          placed++;
        }
        break;
      }
      case 'scars': {
        // stitched gashes across the head, kept off the eyes and snout
        const n = 2 + Math.floor(rng() * 2);
        for (let i = 0, tries = 0; i < n && tries < 60; tries++) {
          const x = HX + jit(rng, P.rx * 0.8), y = HY + jit(rng, P.ry * 0.8), a = jit(rng, 1.2), L = 18 + rng() * 16;
          const x0 = x - Math.cos(a) * L, y0 = y - Math.sin(a) * L, x1 = x + Math.cos(a) * L, y1 = y + Math.sin(a) * L;
          if (!clear(x, y, L * 0.7)) continue;
          s += `<path d="M${f(x0)},${f(y0)}L${f(x1)},${f(y1)}" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`;
          for (let k = 1; k < 5; k++) {
            const t = k / 5, px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t, nx = -Math.sin(a) * 5, ny = Math.cos(a) * 5;
            s += `<path d="M${f(px - nx)},${f(py - ny)}L${f(px + nx)},${f(py + ny)}" stroke="${ink}" stroke-width="1.3" stroke-linecap="round"/>`;
          }
          i++;
        }
        break;
      }
      case 'blood': {
        // spatter across the crown with a couple of runs down the face
        for (let i = 0; i < 14; i++) {
          const a = -Math.PI / 2 + jit(rng, 1.3), rr = 0.35 + rng() * 0.6;
          s += `<circle cx="${f(HX + Math.cos(a) * P.rx * rr)}" cy="${f(HY + Math.sin(a) * P.ry * rr)}" r="${f(1.2 + rng() * 4.5)}" fill="#b0001a" opacity=".9"/>`;
        }
        for (let i = 0; i < 2; i++) {
          const x = HX + jit(rng, P.rx * 0.6), y = HY - P.ry * 0.55, len = 30 + rng() * 40;
          s += `<path d="M${f(x - 2.5)},${f(y)}L${f(x - 1.8)},${f(y + len)}Q${f(x)},${f(y + len + 7)} ${f(x + 1.8)},${f(y + len)}L${f(x + 2.5)},${f(y)}Z" fill="#b0001a" opacity=".9"/>`;
        }
        break;
      }
      case 'eye_patch': {
        const side = rng() < 0.5 ? -1 : 1;
        const cx = HX + side * ex, cy = eyeY, r = 24;
        let d = ''; const n = 16;
        for (let k = 0; k <= n; k++) {
          const yy = cy - r + (2 * r * k) / n, half = Math.sqrt(Math.max(0, r * r - (yy - cy) * (yy - cy)));
          const x = cx + (k % 2 ? half : -half) + jit(rng, 2);
          d += (k ? 'L' : 'M') + f(x) + ',' + f(yy + jit(rng, 1.5));
        }
        s += `<path d="${d}" fill="none" stroke="${ink}" stroke-width="1.7" stroke-linejoin="round"/>`;
        break;
      }
      case 'hatch_shade': {
        const side = rng() < 0.5 ? -1 : 1;
        const xa = side < 0 ? HX - P.rx - 10 : HX + P.rx * 0.2, xb = side < 0 ? HX - P.rx * 0.2 : HX + P.rx + 10;
        s += hatchLines(rng, xa, HY - P.ry - 30, xb, HY + P.ry + 30, 6, 40, ink, 1.1, 0.75);
        break;
      }
      case 'blaze': {
        const stripe = 12 + rng() * 6;
        for (const side of [-1, 1]) {
          const pts = [[HX + side * stripe, HY - P.ry - 40], [HX + side * (P.rx + 30), HY - P.ry - 40],
            [HX + side * (P.rx + 30), eyeY + 34], [HX + side * P.rx * 0.6, eyeY + 28], [HX + side * (stripe + 16), eyeY + 12], [HX + side * (stripe + 4), eyeY - 14]]
            .map(p => [p[0] + jit(rng, 3), p[1] + jit(rng, 3)]);
          s += `<path d="${closedD(pts)}" fill="${ink}"/>`;
        }
        break;
      }
    }
    return s;
  }


  // animate only: brows come alive - they lift, hold, settle, and give a small twitch later in the cycle.
  // Timing comes from its own seeded stream, so stills and every other animation stay exactly the same.
  function liveBrows(markup, r, amp) {
    const dur = (5 + r() * 3).toFixed(2), at = (r() * 5).toFixed(2), a = amp.toFixed(1), t = (amp * 0.4).toFixed(1);
    return '<g><animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -' + a + ';0 -' + a + ';0 0;0 0;0 -' + t + ';0 0;0 0" keyTimes="0;0.3;0.36;0.5;0.56;0.72;0.75;0.78;1" dur="' + dur + 's" begin="-' + at + 's" repeatCount="indefinite"/>' + markup + '</g>';
  }
  // dog nose seen from the front: wide leather pad, flat-ish top, rounded down to a point at the groove,
  // two comma nostrils and a centre groove. solid: filled; otherwise an outlined nose.
  function dogNose(rng, x, y, w, h, ink, paper, solid) {
    const pts = [[x - w, y - h * 0.55], [x - w * 0.5, y - h * 0.85], [x + w * 0.5, y - h * 0.85], [x + w, y - h * 0.55], [x + w * 0.95, y + h * 0.05],
      [x + w * 0.45, y + h * 0.55], [x, y + h * 0.7], [x - w * 0.45, y + h * 0.55], [x - w * 0.95, y + h * 0.05]];
    const hole = solid ? paper : ink;
    let s = sketch(rng, pts, true, ink, { fill: solid ? ink : paper, w: 1.7, ghost: false, step: 4 });
    for (const sd of [-1, 1]) s += `<path d="M${f(x + sd * w * 0.22)},${f(y - h * 0.02)}Q${f(x + sd * w * 0.62)},${f(y - h * 0.28)} ${f(x + sd * w * 0.68)},${f(y + h * 0.18)}Q${f(x + sd * w * 0.45)},${f(y + h * 0.1)} ${f(x + sd * w * 0.22)},${f(y - h * 0.02)}Z" fill="${hole}"/>`;
    s += `<path d="M${f(x)},${f(y + h * 0.12)}L${f(x)},${f(y + h * 0.7)}" stroke="${hole}" stroke-width="1.1" stroke-linecap="round"/>`;
    if (solid) s += `<ellipse cx="${f(x - w * 0.35)}" cy="${f(y - h * 0.5)}" rx="${f(w * 0.25)}" ry="${f(h * 0.13)}" fill="${paper}" opacity=".45"/>`;
    return s;
  }
  function mixHex(a, b, k) {
    const p = (h) => /^#[0-9a-f]{6}$/i.test(h) ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : null;
    const A = p(a), B = p(b); if (!A || !B) return b;
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
  }
  let mouthClipN = 0;
  function featureMarkup(rng, t, P, ink, featInk, headFill, eyeHex, uid, animate) {
    // seeded SMIL motion (lightbox / export only): glow pulse + spinning spiral/starburst
    const arng = mulberry32(hashSeed(uid, 'anim'));
    const pulseDur = f(1.8 + arng() * 1.6), spinDur = f(4 + arng() * 5), spinDir = arng() < 0.5 ? -1 : 1;
    const spin = (inner, x, y) => animate
      ? `<g>${inner}<animateTransform attributeName="transform" type="rotate" from="0 ${f(x)} ${f(y)}" to="${360 * spinDir} ${f(x)} ${f(y)}" dur="${spinDur}s" repeatCount="indefinite"/></g>`
      : inner;
    let s = '';
    const halo = t.coat === 'blaze';
    const col = eyeHex || featInk;
    const ex = P.rx * 0.38;
    const eyes = [-1, 1].map(side => ({
      x: HX + side * (ex + jit(rng, 3)), y: HY + P.eyeY + jit(rng, 3), r: 10 + jit(rng, 2)
    }));
    const glow = (x, y, r) => !eyeHex || t.vibe === 'cute' ? '' : animate
      ? `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 4)}" fill="url(#eg${uid})" opacity=".75"><animate attributeName="opacity" values=".4;.95;.4" dur="${pulseDur}s" repeatCount="indefinite"/></circle>`
      : `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${eyeHex}" opacity=".75" filter="url(#gl${uid})"/>`;

    let muzzleFill = headFill, muzzleInk = featInk;
    /* snout: cheek pads around the nose and mouth, and the bridge running up between the eyes. It reaches a little
       past the jaw line, the way a dog's muzzle sticks out from the head. Own seeded stream. */
    {
      const dr = mulberry32(hashSeed(String(uid), 'dog-snout'));
      const px = HX, py = HY + P.noseY, k = 1 + jit(dr, 0.06);
      const pad = [[-13, -13], [-26, -7], [-34, 8], [-34, 28], [-25, 44], [0, 50], [25, 44], [34, 28], [34, 8], [26, -7], [13, -13]]
        .map(([x, y]) => [px + x * k + jit(dr, 1.2), py + y + jit(dr, 1.2)]);
      if (t.muzzle === 'snout_line') { muzzleFill = luma(headFill) < 128 ? mixHex(headFill, '#efe9dc', 0.8) : mixHex(headFill, '#1c1714', 0.78); muzzleInk = luma(muzzleFill) < 128 ? '#ecebe6' : '#141414'; }
      s += `<path d="${closedD(pad)}" fill="${muzzleFill}"/>`;
      s += `<path d="${wob(dr, pad.slice(1, -1), false, 0.9, 6)}" fill="none" stroke="${featInk}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`;
      // bridge: the stop between the eyes down to the nose
      const eyTop = Math.max(eyes[0].y, eyes[1].y) + 2;
      if (py - 13 - eyTop > 6) for (const sd of [-1, 1])
        s += `<path d="${wob(dr, [[px + sd * 9, eyTop], [px + sd * 11, (eyTop + py - 13) / 2], [px + sd * 13, py - 13]], false, 0.6, 5)}" fill="none" stroke="${featInk}" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>`;
      // centre crease where the two pads meet under the nose
      s += `<path d="${wob(dr, [[px, py + 14], [px, py + 22]], false, 0.4, 4)}" fill="none" stroke="${featInk}" stroke-width="1.2" stroke-linecap="round" opacity=".5"/>`;
    }

    /* facial fur: short strokes in a blended tone over the cheeks around the snout, a few up the forehead and a
       tuft under the chin. Own seeded stream; kept off the eyes and out of the snout. */
    {
      const fr = mulberry32(hashSeed(String(uid), 'dog-fur')), furTone = mixHex(headFill, featInk, 0.42);
      const px = HX, py = HY + P.noseY;
      const offEyes = (x, y) => eyes.every(e => Math.hypot(x - e.x, y - e.y) > e.r + 9);
      let d = '';
      for (const sd of [-1, 1]) {
        let placed = 0;
        for (let tries = 0; placed < 8 && tries < 120; tries++) {
          const x = px + sd * (30 + fr() * (P.rx * 0.62 - 26)), y = eyes[0].y + 8 + fr() * (py + 36 - eyes[0].y - 8);
          if (!offEyes(x, y) || (Math.abs(x - px) < 38 && y > py - 16)) continue;
          // strokes lean outward and down, like fur brushed back from the snout
          const len = 4 + fr() * 4, ang = Math.PI / 2 - sd * (0.7 + fr() * 0.5);
          d += `M${f(x)},${f(y)}l${f(Math.cos(ang) * len)},${f(Math.sin(ang) * len)}`;
          placed++;
        }
      }
      const top = Math.min(eyes[0].y, eyes[1].y) - 28;
      for (let k = 0; k < 5; k++) { const x = px + (k - 2) * 4.5 + jit(fr, 1.2), y = top + jit(fr, 4); d += `M${f(x)},${f(y + 8)}l${f(jit(fr, 1.5))},${f(-5 - fr() * 3)}`; }
      for (let k = 0; k < 6; k++) { const x = px + (k - 2.5) * 4 + jit(fr, 1), y = py + 50 + jit(fr, 1.5); d += `M${f(x)},${f(y)}l${f(jit(fr, 1.5))},${f(3 + fr() * 3)}`; }
      s += `<path d="${d}" fill="none" stroke="${furTone}" stroke-width="1.1" stroke-linecap="round" opacity=".55"/>`;
    }

    /* shading: soft value shadows so the face has form (sockets, the stop beside the bridge, cheek hollows) */
    {
      const lightFace = luma(headFill) > 110, py = HY + P.noseY;
      const shade = lightFace ? mixHex(headFill, '#000000', 0.32) : mixHex(headFill, featInk, 0.3);
      s += `<defs><radialGradient id="sh${uid}"><stop offset="0" stop-color="${shade}" stop-opacity="${lightFace ? '.7' : '.5'}"/><stop offset="1" stop-color="${shade}" stop-opacity="0"/></radialGradient></defs>`;
      const blob = (x, y, rx, ry, rot) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" transform="rotate(${f(rot)} ${f(x)} ${f(y)})" fill="url(#sh${uid})"/>`;
      if (lightFace) {
        // shadows in the hollows: eye sockets, the stop beside the bridge, under the cheekbones
        for (const e of eyes) {
          const sd = e.x < HX ? -1 : 1;
          s += blob(e.x, e.y - 2, e.r * 2.2, e.r * 1.7, 0);
          s += blob(HX + sd * 14, (e.y + py) / 2 - 2, 7, (py - e.y) * 0.6, sd * -8);
          s += blob(HX + sd * (P.rx * 0.58), py + 12, P.rx * 0.22, 14, sd * 25);
        }
      } else {
        // dark coats: catch light on the raised parts instead: brow ridges, top of the muzzle, cheekbones
        for (const e of eyes) {
          const sd = e.x < HX ? -1 : 1;
          s += blob(e.x - sd * 3, e.y - e.r - 16, e.r * 1.6, 6, sd * 12);
          s += blob(e.x - sd * 8, e.y + e.r + 10, e.r * 1.5, 7, sd * -20);
        }
        s += blob(HX, (eyes[0].y + py) / 2 + 2, 7, (py - eyes[0].y) * 0.45, 0);
      }
    }

    if (t.vibe === 'cute') for (const e of eyes) {
      const sd = e.x < HX ? -1 : 1;
      s += `<ellipse cx="${f(e.x + sd * 6)}" cy="${f(e.y + e.r + 13)}" rx="9" ry="5" fill="#ff7d8e" opacity=".32"/>`;
    }

    /* eyes */
    // animate: every eye blinks (both together, own seeded rhythm per piece); pupils glance around
    const er = mulberry32(hashSeed(String(uid), 'eyes-anim'));
    er(); const blinkAt = er(), lookDur = (4 + er() * 3).toFixed(2);
    const look = (inner) => animate ? `<g><animateTransform attributeName="transform" type="translate" values="0 0;0 0;2.6 0;2.6 0;-2.6 0.6;-2.6 0.6;0 0" keyTimes="0;0.2;0.28;0.48;0.56;0.8;1" dur="${lookDur}s" repeatCount="indefinite"/>${inner}</g>` : inner;
    {
      for (const e of eyes) {
        const { x, y, r } = e;
        if (halo) s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 7)}" fill="${headFill}"/>`;
        const halo5 = glow(x, y, r * (t.eyes === 'hollow' ? 1.3 : 1.45));
        if (!animate) s += halo5;
        const eyeStart = s.length; let tear = '';
        // every eye is a real eye: a coloured iris with a darker rim, a pupil and two catch-lights. Each style adds its
        // own twist on top (spiral or starburst iris, slit pupil, a dead clouded eye, a black eye, a bloody tear).
        const iris = eyeHex || '#6b4a24';
        const realEye = (R, ir, o) => {
          o = o || {};
          let e = sketch(rng, circ(rng, x, y, R), true, featInk, { fill: ir, w: 1.8, ghost: false });
          e += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(R * 0.9)}" fill="none" stroke="#000000" stroke-opacity=".35" stroke-width="${f(R * 0.18)}"/>`;
          if (o.inner) e += o.inner;
          let p = o.pupil === 'slit'
            ? `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(R * 0.16)}" ry="${f(R * 0.72)}" fill="#0b0908"${animate ? `><animate attributeName="rx" values="${f(R * 0.16)};${f(R * 0.16)};${f(R * 0.38)};${f(R * 0.16)}" keyTimes="0;0.5;0.7;1" dur="${lookDur}s" repeatCount="indefinite"/></ellipse>` : '/>'}`
            : (o.pupil === 0 ? '' : `<circle cx="${f(x)}" cy="${f(y + 0.4)}" r="${f(R * (o.pupil || 0.5))}" fill="#0b0908"${o.dim ? ' opacity=".45"' : ''}/>`);
          if (o.pin) p += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(R * 0.22)}" fill="${o.pin}"/>`;
          p += `<circle cx="${f(x - R * 0.32)}" cy="${f(y - R * 0.36)}" r="${f(R * (o.dim ? 0.16 : 0.26))}" fill="#ffffff"${o.dim ? ' opacity=".6"' : ''}/><circle cx="${f(x + R * 0.3)}" cy="${f(y + R * 0.3)}" r="${f(R * 0.11)}" fill="#ffffff" opacity=".85"/>`;
          return e + (o.pupil === 'slit' ? p : look(p));
        };
        switch (t.eyes) {
          case 'ring': s += realEye(r * 1.15, iris, { pupil: 0.5 }); break;
          case 'dot': s += realEye(r * 0.95, iris, { pupil: 0.68 }); break;
          case 'third_eye': s += realEye(r * 1.15, iris, { pupil: 0.5 }); break;
          case 'slit': s += realEye(r * 1.15, iris, { pupil: 'slit' }); break;
          case 'hollow': s += realEye(r * 1.15, '#0d0b0a', { pupil: 0, pin: eyeHex || '#c9a060' }); break;
          case 'spiral': {
            const R = r * 1.15, pts = [];
            for (let k = 0; k < 30; k++) { const a = k * 0.62, rr = R * 0.3 + (k / 30) * R * 0.55; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
            s += realEye(R, iris, { pupil: 0.28, inner: spin(`<path d="${wob(rng, pts, false, 0.3, 3)}" fill="none" stroke="${mixHex(iris, '#000000', 0.5)}" stroke-width="1.3" stroke-linecap="round"/>`, x, y) });
            break;
          }
          case 'starburst': {
            const R = r * 1.15; let d = '';
            for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + jit(rng, 0.12); d += `M${f(x + Math.cos(a) * R * 0.32)},${f(y + Math.sin(a) * R * 0.32)}L${f(x + Math.cos(a) * R * 0.8)},${f(y + Math.sin(a) * R * 0.8)}`; }
            const uh = [...String(uid)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 0), ray = spin(`<path d="${d}" stroke="${mixHex(iris, '#ffffff', 0.55)}" stroke-width="1.2" stroke-linecap="round"/>`, x, y);
            s += realEye(R, iris, { pupil: 0.3, inner: animate ? sparkFlash(ray, 1.6 + (Math.abs(x * 7 + y * 3 + uh) % 13) / 10, (Math.abs(x * 3 + uh) % 17) / 10, 0.55) : ray });
            break;
          }
          case 'x_mark': {
            // a dead, clouded eye with the X scratched over it
            const R = r * 1.15, k = R * 0.5;
            s += realEye(R, mixHex(iris, '#d9dde0', 0.68), { pupil: 0.3, dim: true });
            s += `<path d="M${f(x - k)},${f(y - k)}L${f(x + k)},${f(y + k)}M${f(x + k)},${f(y - k)}L${f(x - k)},${f(y + k)}" stroke="${eyeHex || '#3a2a1c'}" stroke-width="2.2" stroke-linecap="round"/>`;
            break;
          }
          case 'bleeding': {
            const R = r * 1.15;
            s += realEye(R, iris, { pupil: 0.5 });
            const len = 16 + rng() * 18, bx = x + jit(rng, 3);
            tear = `<path d="M${f(bx - 2.4)},${f(y + R - 1)}L${f(bx - 1.6)},${f(y + R + len)}Q${f(bx)},${f(y + R + len + 6)} ${f(bx + 1.6)},${f(y + R + len)}L${f(bx + 2.4)},${f(y + R - 1)}Z" fill="#c0001a"/>`;
            break;
          }
          case 'puppy': s += realEye(r * 1.3, eyeHex || '#3a2416', { pupil: 0.62 }); break;
        }
        // almond lids: inner corner low toward the nose, outer corner a little higher; heavier upper lid, which
        // comes down over the eye in a blink (drop: 0 open, 1 half, 2 shut)
        const almond = (drop) => {
          if (t.eyes === 'puppy') return '';
          const sd = x < HX ? -1 : 1, R = t.eyes === 'hollow' ? r * 1.15 : r;
          const ix = x + sd * R * 1.75, iy = y + R * 0.3, ox = x - sd * R * 1.7, oy = y - R * 0.15;
          let a = '';
          if (drop < 2) a += `<path d="M${f(ix)},${f(iy)}Q${f(x + sd * R * 0.2)},${f(y - R * (drop ? 0.3 : 1.75))} ${f(ox)},${f(oy)}" fill="none" stroke="${featInk}" stroke-width="2.2" stroke-linecap="round"/>`;
          a += `<path d="M${f(ix)},${f(iy)}Q${f(x)},${f(y + R * 1.55)} ${f(ox)},${f(oy)}" fill="none" stroke="${featInk}" stroke-width="${drop < 2 ? 1.3 : 2.2}" stroke-linecap="round"${drop < 2 ? ' opacity=".8"' : ''}/>`;
          return a + `<path d="M${f(ix)},${f(iy)}q${f(sd * 2)},${f(5)} ${f(sd * 1)},${f(10)}" fill="none" stroke="${featInk}" stroke-width="1.2" stroke-linecap="round" opacity=".6"/>`;
        };
        if (animate) {
          const ball = s.slice(eyeStart), reach = r * 1.3 + 4;
          s = s.slice(0, eyeStart) + lidPose(0, blinkAt, halo5 + ball + almond(0)) + lidPose(0.5, blinkAt, lidHalf(halo5 + ball, [[x, y, reach]]) + almond(1))
            + lidPose(1, blinkAt, t.eyes === 'puppy' ? lidShut(x, y, r * 1.3, featInk, 2.4) : almond(2)) + tear;
        } else s += tear + almond(0);
      }
    }

    /* brows: real dog brows. Dogs have no brow hair line; they have brow "pips" (the tan spots of a Rottweiler or
       Doberman) over a muscle that lifts the inner brow. Angry: the pips tilt down toward the nose with a few fur ticks
       along the top. Snarl: the skin of the nose bridge bunches into wrinkles. Own seeded stream, so the rest of the
       face keeps its layout. */
    const br = mulberry32(hashSeed(String(uid), 'dog-brows'));
    // tones a little off the head colour, so brows and fur blend into the face instead of sitting on it
    const browTone = mixHex(headFill, featInk, 0.22), browHair = mixHex(headFill, featInk, 0.5);
    let browM = '';
    if (t.brows === 'angry' || t.brows === 'scarred') {
      for (const e of eyes) {
        const side = e.x < HX ? -1 : 1, bx = e.x - side * 2, by = e.y - e.r - 12, rot = side * 20 + jit(br, 4), a = rot * Math.PI / 180;
        const rx = 11 + br() * 1.5, ry = 5.6 + br();
        const pip = ellipsePts(br, bx, by, rx, ry, 10, 0.07)
          .map(([x, y]) => { const dx = x - bx, dy = y - by; return [bx + dx * Math.cos(a) - dy * Math.sin(a), by + dx * Math.sin(a) + dy * Math.cos(a)]; });
        browM += `<path d="${closedD(pip)}" fill="${browTone}" opacity=".9"/>`;
        // brow hairs: short strokes laid along the patch, growing out from the nose side and lifting at the tips
        let hairs = '';
        for (let k = 0; k < 9; k++) {
          const u = -0.95 + k * 0.24 + jit(br, 0.05), v = jit(br, 0.55);
          const x = bx + Math.cos(a) * u * rx - Math.sin(a) * v * ry, y = by + Math.sin(a) * u * rx + Math.cos(a) * v * ry;
          const len = 4.5 + br() * 3, ang = a + (side < 0 ? Math.PI : 0) - side * 0.35 + jit(br, 0.2);
          hairs += `M${f(x)},${f(y)}l${f(-side * Math.abs(Math.cos(ang)) * len)},${f(-Math.abs(Math.sin(ang)) * len - 1)}`;
        }
        browM += `<path d="${hairs}" fill="none" stroke="${browHair}" stroke-width="1.2" stroke-linecap="round" opacity=".9"/>`;
      }
    }
    const lines = [];
    const browIdx = [];
    if (t.brows === 'scarred') {
      // a slash straight down through the left eye, stitched shut
      const e = eyes[0], x0 = e.x + 8, y0 = e.y - 30, x1 = e.x - 10, y1 = e.y + 26;
      lines.push([[x0, y0], [x1, y1]]);
      for (let k = 1; k < 5; k++) { const t2 = k / 5, px = x0 + (x1 - x0) * t2, py = y0 + (y1 - y0) * t2; lines.push([[px - 5, py - 2], [px + 5, py + 2]]); }
    }
    if (t.brows === 'soft') {
      for (const e of eyes) {
        const side = e.x < HX ? -1 : 1, bx = e.x - side * 1, by = e.y - e.r * (t.eyes === 'puppy' ? 1.3 : 1) - 12, rot = -side * 16 + jit(br, 3), a = rot * Math.PI / 180;
        const pip = ellipsePts(br, bx, by, 9.5, 4.8, 10, 0.06).map(([x, y]) => { const dx = x - bx, dy = y - by; return [bx + dx * Math.cos(a) - dy * Math.sin(a), by + dx * Math.sin(a) + dy * Math.cos(a)]; });
        browM += `<path d="${closedD(pip)}" fill="${browTone}" opacity=".85"/>`;
        let hairs = '';
        for (let k = 0; k < 6; k++) { const u = -0.8 + k * 0.32, x = bx + Math.cos(a) * u * 9.5, y = by + Math.sin(a) * u * 9.5 - 2; hairs += `M${f(x)},${f(y)}l${f(side * 1.2)},${f(-3.5 - br() * 2)}`; }
        browM += `<path d="${hairs}" fill="none" stroke="${browHair}" stroke-width="1.1" stroke-linecap="round" opacity=".85"/>`;
      }
    }
    if (t.brows === 'wrinkles') {
      // snarl: the nose bridge bunches up into short curved folds, and the inner brows pull down and in
      const top = Math.max(eyes[0].y, eyes[1].y) + 4, bot = HY + P.noseY - 16, n = 3;
      let d = '';
      for (let i = 0; i < n; i++) {
        const y = top + (bot - top) * (i + 0.5) / n, w = 9 + i * 2.5;
        d += wob(br, [[HX - w, y + 2], [HX - w * 0.4, y - 2], [HX + w * 0.4, y - 2], [HX + w, y + 2]], false, 0.5, 4);
      }
      for (const e of eyes) { const side = e.x < HX ? -1 : 1; d += wob(br, [[e.x + side * 6, e.y - e.r - 9], [e.x - side * 9, e.y - e.r - 4]], false, 0.5, 4); }
      browM += `<path d="${d}" fill="none" stroke="${browHair}" stroke-width="1.6" stroke-linecap="round"/>`;
    }

    // everything from here on sits on the muzzle, so it is drawn in the muzzle's ink
    const faceInk = featInk; featInk = muzzleInk;
    /* muzzle */
    const ny = HY + P.noseY + jit(rng, 2), nx = HX + jit(rng, 2);
    if (t.muzzle === 'whisker_dots') {
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++)
        s += `<circle cx="${f(nx + side * (16 + i * 6 + jit(rng, 1.5)))}" cy="${f(ny + 8 + (i % 2) * 5 + jit(rng, 1))}" r="1.6" fill="${featInk}"/>`;
    } else if (t.muzzle === 'jowls') {
      for (const side of [-1, 1])
        lines.push([[nx + side * 26, ny + 14], [nx + side * 30, ny + 30], [nx + side * 24, ny + 46], [nx + side * 14, ny + 42]]);
    }

    /* mouth */
    const FS = 1.3; // face-feature scale (mouth + nose)
    // Every mouth is an upper jaw (lips, upper teeth: never moves) and a lower jaw (chin, lower teeth, tongue) that
    // drops open when animated. mawMs: dark fills behind everything; ms/mlines: upper jaw; lowMs/lowLines: lower jaw.
    const mlines = [], lowLines = []; let ms = '', lowMs = '', mawMs = '', lowMaw = '';
    let mBot = 4, mHalf = 9, mReach = 0; // closed mouth depth and half-width: sizes the opening when the jaw drops
    const my = ny + 12;
    const tooth = '#f2eee4', gum = '#9a3a48', maw = '#1f0b0d', tongueC = '#e2707e';
    const lips = (dy) => { for (const sd of [-1, 1]) mlines.push([[nx, my], [nx + sd * 5, my + 3.5 + dy * 0.3], [nx + sd * 11, my + 3 + dy * 0.7], [nx + sd * 16, my - 1 + dy]]); };
    const philtrum = () => mlines.push([[nx, ny + 7], [nx, my]]);
    const chin = (y) => lowLines.push([[nx - 7, y], [nx, y + 2], [nx + 7, y]]);
    // a dog canine: a slim cone that curves in toward the middle of the mouth at its tip
    const canine = (x, y0, len, up, w) => { w = w || 2.1; const d = up ? -1 : 1, lean = x < nx ? 1 : -1;
      return `<path d="M${f(x - w)},${f(y0)}Q${f(x - w * 0.8 + lean * 0.4)},${f(y0 + d * len * 0.65)} ${f(x + lean * 1.1)},${f(y0 + d * len)}Q${f(x + w * 0.7 + lean * 0.4)},${f(y0 + d * len * 0.55)} ${f(x + w)},${f(y0)}Z" fill="${tooth}" stroke="${featInk}" stroke-width="0.9" stroke-linejoin="round"/>`; };
    const incisors = (y0, n, half, h, up) => { let o = ''; for (let i = 0; i < n; i++) { const x = nx - half + (i + 0.5) * (2 * half / n); o += `<rect x="${f(x - half / n + 0.4)}" y="${f(up ? y0 - h : y0)}" width="${f(2 * half / n - 0.8)}" height="${f(h)}" rx="0.9" fill="${tooth}"/>`; } return o; };
    switch (t.mouth) {
      case 'fangs':
        philtrum(); lips(0); chin(my + 9); mBot = 3; mHalf = 10;
        ms += canine(nx - 7, my + 2.6, 8) + canine(nx + 7, my + 2.6, 8);
        break;
      case 'drool': {
        philtrum(); lips(0); chin(my + 9); mBot = 3; mHalf = 10;
        ms += canine(nx - 7, my + 2.6, 8) + canine(nx + 7, my + 2.6, 8);
        const dx = nx + 14, len = 14 + rng() * 10;
        ms += `<path d="M${f(dx - 1.6)},${f(my + 1)}L${f(dx - 1)},${f(my + len)}Q${f(dx)},${f(my + len + 5)} ${f(dx + 1)},${f(my + len)}L${f(dx + 1.6)},${f(my + 1)}Z" fill="#dfe6ea" opacity=".75"/>`;
        break;
      }
      case 'snarl': {
        // a dog's snarl: the upper lip wrinkles up off pink gums, the mouth corners pull far back, small front teeth
        // and long curved canines; the lower canines stand in front of the uppers
        mlines.push([[nx, ny + 7], [nx, my - 3]]); mBot = 11; mHalf = 15;
        mawMs += `<path d="M${f(nx - 16)},${f(my + 2)}Q${f(nx - 10)},${f(my - 4)} ${f(nx)},${f(my - 2.5)}Q${f(nx + 10)},${f(my - 4)} ${f(nx + 16)},${f(my + 2)}L${f(nx + 14)},${f(my + 6)}L${f(nx - 14)},${f(my + 6)}Z" fill="${maw}"/>`;
        lowMaw += `<path d="M${f(nx - 14)},${f(my + 5)}L${f(nx + 14)},${f(my + 5)}Q${f(nx + 11)},${f(my + 11)} ${f(nx)},${f(my + 11.5)}Q${f(nx - 11)},${f(my + 11)} ${f(nx - 14)},${f(my + 5)}Z" fill="${maw}"/>`;
        ms += `<path d="M${f(nx - 15)},${f(my + 1.5)}Q${f(nx - 10)},${f(my - 3)} ${f(nx)},${f(my - 1.6)}Q${f(nx + 10)},${f(my - 3)} ${f(nx + 15)},${f(my + 1.5)}Q${f(nx)},${f(my + 0.6)} ${f(nx - 15)},${f(my + 1.5)}Z" fill="${gum}"/>`;
        ms += incisors(my + 0.4, 6, 5.5, 2.6) + canine(nx - 10, my + 0.6, 7.5) + canine(nx + 10, my + 0.6, 7.5);
        lowMs += `<path d="M${f(nx - 9)},${f(my + 9.6)}Q${f(nx)},${f(my + 8.6)} ${f(nx + 9)},${f(my + 9.6)}L${f(nx + 8)},${f(my + 11)}Q${f(nx)},${f(my + 11.6)} ${f(nx - 8)},${f(my + 11)}Z" fill="${gum}"/>`;
        lowMs += incisors(my + 9.6, 4, 4, 2.2, true) + canine(nx - 7, my + 10, 5.2, true, 1.8) + canine(nx + 7, my + 10, 5.2, true, 1.8);
        mlines.push([[nx - 17, my + 2], [nx - 10, my - 4], [nx, my - 2.5], [nx + 10, my - 4], [nx + 17, my + 2]]);
        for (const sd of [-1, 1]) {
          mlines.push([[nx + sd * 17, my + 2], [nx + sd * 21, my + 6], [nx + sd * 20, my + 9]]);
          mlines.push([[nx + sd * 4, my - 8], [nx + sd * 8, my - 9], [nx + sd * 11, my - 7]]);
        }
        lowLines.push([[nx - 15, my + 5.5], [nx - 10, my + 11], [nx, my + 12.2], [nx + 10, my + 11], [nx + 15, my + 5.5]]);
        chin(my + 14.5);
        break;
      }
      case 'frown':
        philtrum(); lips(6); chin(my + 11); mBot = 5;
        break;
      case 'open': {
        // howl: the jaw hangs open. Small front teeth and canines along the top; the tongue lies flat in the floor
        // of the mouth with its tip curled up, and the lower canines stand at the corners of the jaw, clear of it.
        philtrum(); lips(-1); mBot = 15; mHalf = 10;
        mawMs += `<ellipse cx="${f(nx)}" cy="${f(my + 7)}" rx="10" ry="7.5" fill="${maw}"/>`;
        ms += incisors(my - 0.3, 4, 3.6, 1.8) + canine(nx - 6.6, my + 1.1, 4.6) + canine(nx + 6.6, my + 1.1, 4.6);
        lowMs += `<path d="M${f(nx - 5.8)},${f(my + 13.6)}Q${f(nx - 6)},${f(my + 9)} ${f(nx)},${f(my + 8.6)}Q${f(nx + 6)},${f(my + 9)} ${f(nx + 5.8)},${f(my + 13.6)}Q${f(nx)},${f(my + 14.8)} ${f(nx - 5.8)},${f(my + 13.6)}Z" fill="${tongueC}"/>`;
        lowMs += `<path d="M${f(nx)},${f(my + 10)}L${f(nx)},${f(my + 13)}" stroke="#b84a5a" stroke-width="0.9" stroke-linecap="round"/>`;
        lowMs += canine(nx - 8, my + 11.4, 3.4, true, 1.6) + canine(nx + 8, my + 11.4, 3.4, true, 1.6);
        lowMs += `<path d="M${f(nx - 10)},${f(my + 7)}Q${f(nx - 9)},${f(my + 14.5)} ${f(nx)},${f(my + 14.6)}Q${f(nx + 9)},${f(my + 14.5)} ${f(nx + 10)},${f(my + 7)}" fill="none" stroke="${featInk}" stroke-width="1.3"/>`;
        ms += `<path d="M${f(nx - 10)},${f(my + 7)}Q${f(nx - 9)},${f(my - 0.6)} ${f(nx)},${f(my - 0.6)}Q${f(nx + 9)},${f(my - 0.6)} ${f(nx + 10)},${f(my + 7)}" fill="none" stroke="${featInk}" stroke-width="1.3"/>`;
        chin(my + 17);
        break;
      }
      case 'stitched': {
        philtrum(); lips(1); chin(my + 9); mBot = 3;
        for (let i = -2; i <= 2; i++) { const x = nx + i * 6, yy = my + 2.5 + Math.abs(i) * 0.6; mlines.push([[x - 1.5, yy - 4], [x + 1.5, yy + 4]]); }
        break;
      }
      case 'teeth': {
        // grimace: lips drawn back off a clenched bite, upper teeth over lower, gum line above
        mlines.push([[nx, ny + 7], [nx, my - 1.2]]); mBot = 9; mHalf = 14;
        ms += `<path d="M${f(nx - 14)},${f(my)}Q${f(nx)},${f(my - 2)} ${f(nx + 14)},${f(my)}L${f(nx + 13.6)},${f(my + 4.4)}L${f(nx - 13.6)},${f(my + 4.4)}Z" fill="${tooth}" stroke="${featInk}" stroke-width="1.3" stroke-linejoin="round"/>`;
        ms += `<path d="M${f(nx - 13)},${f(my + 0.5)}Q${f(nx)},${f(my - 1.2)} ${f(nx + 13)},${f(my + 0.5)}" fill="none" stroke="${gum}" stroke-width="1.6"/>`;
        lowMs += `<path d="M${f(nx - 13.6)},${f(my + 4.4)}L${f(nx + 13.6)},${f(my + 4.4)}L${f(nx + 13)},${f(my + 8)}Q${f(nx)},${f(my + 10)} ${f(nx - 13)},${f(my + 8)}Z" fill="${tooth}" stroke="${featInk}" stroke-width="1.3" stroke-linejoin="round"/>`;
        let du = '', dl = '';
        for (let i = -3; i <= 3; i++) { du += `M${f(nx + i * 3.8)},${f(my + 0.4)}L${f(nx + i * 3.8)},${f(my + 4.4)}`; dl += `M${f(nx + i * 3.8)},${f(my + 4.4)}L${f(nx + i * 3.8 * 0.96)},${f(my + 8.6)}`; }
        ms += `<path d="${du}" stroke="#8a8378" stroke-width="0.9"/>`; lowMs += `<path d="${dl}" stroke="#8a8378" stroke-width="0.9"/>`;
        break;
      }
      case 'jaws': {
        // bear-trap jaws: jagged teeth hanging from the top, a row rising from the bottom jaw
        mlines.push([[nx, ny + 7], [nx, my - 1.8]]); mBot = 12; mHalf = 15;
        const L = nx - 15, R = nx + 15, topY = (x) => { const u = (x - L) / (R - L); return my - 6 * u * (1 - u); };
        mawMs += `<path d="M${f(L)},${f(my)}Q${f(nx)},${f(my - 3)} ${f(R)},${f(my)}L${f(R - 1.6)},${f(my + 6)}L${f(L + 1.6)},${f(my + 6)}Z" fill="${maw}"/>`;
        lowMaw += `<path d="M${f(L + 1.4)},${f(my + 5)}L${f(R - 1.4)},${f(my + 5)}L${f(R - 3)},${f(my + 11)}Q${f(nx)},${f(my + 13)} ${f(L + 3)},${f(my + 11)}Z" fill="${maw}"/>`;
        let up = `M${f(L + 0.8)},${f(topY(L + 0.8))}`; const nU = 6, wU = (R - L - 1.6) / nU;
        for (let i = 0; i < nU; i++) { const x0 = L + 0.8 + i * wU; up += `L${f(x0 + wU / 2)},${f(my + 6)}L${f(x0 + wU)},${f(topY(x0 + wU))}`; }
        ms += `<path d="${up}Z" fill="${tooth}" stroke-linejoin="round"/>`;
        ms += `<path d="M${f(L + 1.6)},${f(my + 6)}L${f(L)},${f(my)}Q${f(nx)},${f(my - 3)} ${f(R)},${f(my)}L${f(R - 1.6)},${f(my + 6)}" fill="none" stroke="${featInk}" stroke-width="1.5" stroke-linejoin="round"/>`;
        const bot = (x) => { const u = (x - L - 3) / (R - L - 6); return my + 11 + 4 * u * (1 - u); };
        let dn = `M${f(L + 3.6)},${f(bot(L + 3.6))}`; const nD = 5, wD = (R - L - 7.2) / nD;
        for (let i = 0; i < nD; i++) { const x0 = L + 3.6 + i * wD; dn += `L${f(x0 + wD / 2)},${f(my + 5)}L${f(x0 + wD)},${f(bot(x0 + wD))}`; }
        lowMs += `<path d="${dn}Z" fill="${tooth}" stroke-linejoin="round"/>`;
        lowMs += `<path d="M${f(L + 1.6)},${f(my + 6)}L${f(L + 3)},${f(my + 11)}Q${f(nx)},${f(my + 13)} ${f(R - 3)},${f(my + 11)}L${f(R - 1.6)},${f(my + 6)}" fill="none" stroke="${featInk}" stroke-width="1.5" stroke-linejoin="round"/>`;
        for (const sd of [-1, 1]) mlines.push([[nx + sd * 15, my], [nx + sd * 18, my + 3], [nx + sd * 17, my + 7]]);
        chin(my + 15);
        break;
      }
      case 'smile':
        // happy dog: the lip corners curl up, a hint of open mouth under the nose
        philtrum(); lips(-5); chin(my + 8); mBot = 6; mHalf = 8;
        mawMs += `<path d="M${f(nx - 7)},${f(my + 2.6)}Q${f(nx)},${f(my + 7)} ${f(nx + 7)},${f(my + 2.6)}Z" fill="${maw}"/>`;
        break;
      case 'tongue': {
        // panting: mouth open under the lips, a long pink tongue hanging out with its centre groove
        philtrum(); lips(-3); mBot = 8; mHalf = 13; mReach = 14; // the tongue hangs well below the lip
        mawMs += `<path d="M${f(nx - 14)},${f(my)}Q${f(nx)},${f(my + 14)} ${f(nx + 14)},${f(my)}Q${f(nx)},${f(my + 4)} ${f(nx - 14)},${f(my)}Z" fill="${maw}"/>`;
        lowMs += `<path d="M${f(nx - 6.5)},${f(my + 3)}L${f(nx - 6.5)},${f(my + 15)}Q${f(nx)},${f(my + 22)} ${f(nx + 6.5)},${f(my + 15)}L${f(nx + 6.5)},${f(my + 3)}Z" fill="${tongueC}" stroke="${featInk}" stroke-width="1.1" stroke-linejoin="round"/>`;
        lowMs += `<path d="M${f(nx)},${f(my + 5)}L${f(nx)},${f(my + 14)}" stroke="#b84a5a" stroke-width="1" stroke-linecap="round"/>`;
        break;
      }
    }

    const lineSegs = lines.map(p => wob(rng, p, false, 0.8, 5)), lineD = lineSegs.join('');
    const strokeD = (d) => (halo && d ? `<path d="${d}" fill="none" stroke="${headFill}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` : '') + (d ? `<path d="${d}" fill="none" stroke="${featInk}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` : '');
    if (halo && lineD) s += `<path d="${lineD}" fill="none" stroke="${headFill}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (lineD) s += `<path d="${lineD}" fill="none" stroke="${faceInk}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
    // animate: brows lift and settle (the still art is unchanged by animation)
    if (browM) s += animate ? liveBrows(browM, mulberry32(hashSeed(String(uid), 'brows-anim')), 3.5) : browM;

    /* nose */
    let ns = '';
    switch (t.nose) {
      case 'triangle':
        ns = dogNose(rng, nx, ny, 11, 8, featInk, headFill, true);
        break;
      case 'button':
        ns = dogNose(rng, nx, ny, 8, 6.5, featInk, headFill, true);
        break;
      case 'hollow_o':
        ns = dogNose(rng, nx, ny, 10, 7.5, featInk, headFill, false);
        break;
      case 'skull':
        // upside-down heart: the nasal cavity of a skull
        ns = `<g transform="translate(0 ${f(2 * (ny - 1))}) scale(1 -1)"><path d="${closedD(heartPts(nx, ny - 1, 7))}" fill="${featInk}"/></g>`;
        break;
    }
    // mouth + nose drawn in a scaled group so they read at thumbnail size
    const mD = mlines.map(p => wob(rng, p, false, 0.6, 4)).join(''), lD = lowLines.map(p => wob(rng, p, false, 0.6, 4)).join('');
    const mStroke = (d) => (halo && d ? `<path d="${d}" fill="none" stroke="${headFill}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` : '')
      + (d ? `<path d="${d}" fill="none" stroke="${featInk}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>` : '');
    s += `<g transform="translate(${f(nx)},${f(ny)}) scale(${FS}) translate(${f(-nx)},${f(-ny)})">`;
    // animate (every open or close takes at least 0.4s, so nothing flaps): the lower jaw drops and closes like a real dog's: the upper lip and teeth stay put, the chin, lower
    // teeth and tongue move down and the dark mouth opens between them. Cute pups pant or yawn softly; feral pups
    // snap, chomp or growl. Each pup gets its own style and timing.
    let jawCav = '', jawAnim = '', shut = '', reveal = null;
    if (animate) {
      const ar = mulberry32(hashSeed(String(uid), 'mouth-anim'));
      const kinds = t.vibe === 'cute' ? ['pant', 'pant', 'calm'] : ['snap', 'chomp', 'growl', 'calm'];
      const kind = kinds[Math.floor(ar() * kinds.length)];
      const M = {
        pant:  { v: [0, 0, 1, 1, 0], k: [0, 0.15, 0.45, 0.7, 1], dur: 2.2 + ar() * 0.6, amp: 0.45, spline: true },
        calm:  { v: [0, 0, 1, 1, 0, 0], k: [0, 0.45, 0.55, 0.7, 0.8, 1], dur: 4.5 + ar() * 2, amp: 0.6, spline: true },
        snap:  { v: [0, 0, 1, 1, 0, 0], k: [0, 0.4, 0.55, 0.7, 0.8, 1], dur: 4 + ar() * 1.5, amp: 1 },
        chomp: { v: [0, 0.9, 0, 1, 0, 0], k: [0, 0.12, 0.24, 0.38, 0.5, 1], dur: 4 + ar() * 1.5, amp: 0.9, spline: true },
        growl: { v: [0, 0, 0.55, 0.4, 0.6, 0.38, 0.58, 0.4, 0, 0], k: [0, 0.2, 0.32, 0.4, 0.48, 0.56, 0.64, 0.72, 0.84, 1], dur: 4.5 + ar() * 1.5, amp: 1 }
      }[kind];
      const at = f(ar() * M.dur), dur = f(M.dur), kt = M.k.join(';');
      const spl = M.spline ? ` calcMode="spline" keySplines="${M.k.slice(1).map(() => '0.45 0 0.55 1').join(';')}"` : '';
      const timing = `keyTimes="${kt}" dur="${dur}s" begin="-${at}s" repeatCount="indefinite"${spl}`;
      const drop = (v) => v * M.amp * 8;
      const ry = M.v.map(v => f((v * M.amp * (mBot - 1) + drop(v)) / 2)).join(';');
      const cy = M.v.map(v => f(my + 1 + (v * M.amp * (mBot - 1) + drop(v)) / 2)).join(';');
      jawCav = `<ellipse cx="${f(nx)}" cy="${f(my + 1)}" rx="${f(mHalf * 0.85)}" ry="0" fill="${maw}"><animate attributeName="ry" values="${ry}" ${timing}/><animate attributeName="cy" values="${cy}" ${timing}/></ellipse>`;
      jawAnim = `<animateTransform attributeName="transform" type="translate" values="${M.v.map(v => '0 ' + f(drop(v))).join(';')}" ${timing}/>`;
      // shut: a plain closed dog mouth (lip line, philtrum, chin) shown while the jaw is closed, so no teeth, fangs
      // or tongue show. The real mouth is revealed by an opening that grows from the lip line as the jaw drops.
      const cr = mulberry32(hashSeed(String(uid), 'mouth-closed'));
      const cl = [[[nx, ny + 7], [nx, my]], [[nx - 7, my + 9], [nx, my + 11], [nx + 7, my + 9]]];
      for (const sd of [-1, 1]) cl.push([[nx, my], [nx + sd * 5, my + 3.5], [nx + sd * 11, my + 3], [nx + sd * 16, my - 1]]);
      const cD = cl.map(q => wob(cr, q, false, 0.6, 4)).join('');
      const op = M.v.map(v => f(Math.max(0, 1 - v * 6))).join(';');
      shut = `<g opacity="1"><animate attributeName="opacity" values="${op}" ${timing}/>${mStroke(cD)}</g>`;
      const top = (v) => my + 1 - Math.max(0, v) * 12, bot = (v) => my + 1 + Math.max(0, v) * (mBot + 4 + mReach) + drop(Math.max(0, v)) * 1.1;
      const id = 'mo' + uid + '_' + (++mouthClipN); // unique per render: a pup can be on screen twice (grid + lightbox)
      reveal = `<clipPath id="${id}"><ellipse cx="${f(nx)}" cy="${f(my + 1)}" rx="${f(mHalf + 8)}" ry="0">`
        + `<animate attributeName="cy" values="${M.v.map(v => f((top(v) + bot(v)) / 2)).join(';')}" ${timing}/>`
        + `<animate attributeName="ry" values="${M.v.map(v => f((bot(v) - top(v)) / 2)).join(';')}" ${timing}/></ellipse></clipPath>`;
      reveal = [reveal, `<g clip-path="url(#${id})">`, '</g>'];
    }
    const openMouth = jawCav + mawMs + `<g>${jawAnim}${lowMaw}${lowMs}${mStroke(lD)}</g>` + ms + mStroke(mD);
    s += (reveal ? reveal[0] + shut + reveal[1] + openMouth + reveal[2] : openMouth) + ns + `</g>`;
    {
      const wr = mulberry32(hashSeed(String(uid), 'dog-lips'));
      let lips = '', wh = '';
      for (const sd of [-1, 1]) {
        lips += wob(wr, [[nx + sd * 16, ny + 18], [nx + sd * 24, ny + 22], [nx + sd * 31, ny + 20]], false, 0.4, 4);
        for (let k = 0; k < 4; k++) {
          const x0 = nx + sd * (15 + k * 4.5 + jit(wr, 1)), y0 = ny + 4 + (k % 2) * 5 + jit(wr, 1);
          wh += `M${f(x0)},${f(y0)}m-.01,0a1.1,1.1 0 1,0 .02,0`;
          if (k % 2 === 0 || wr() < 0.4) { const len = 7 + wr() * 5, ang = jit(wr, 0.35) - 0.15; wh += `M${f(x0)},${f(y0)}l${f(sd * Math.cos(ang) * len)},${f(Math.sin(ang) * len)}`; }
        }
      }
      s += `<path d="${lips}" fill="none" stroke="${featInk}" stroke-width="1.5" stroke-linecap="round" opacity=".8"/>`;
      s += `<path d="${wh}" fill="none" stroke="${featInk}" stroke-width="1" stroke-linecap="round" opacity=".7"/>`;
    }
    return s;
  }

  /* --------------------------------------------------------- METADATA */
  function traitName(cat, id) { const t = findTrait(cat, id); return t ? t.name : id; }

  function toMetadata(piece, opts) {
    const o = opts || {};
    const name = (o.collectionName || 'Ink Hounds') + ' #' + piece.index;
    const attributes = CATEGORY_ORDER.map(c => ({ trait_type: CATEGORY_META[c], value: traitName(c, piece.traits[c]) }));
    if (piece.isOneOfOne) attributes.push({ trait_type: 'Edition', value: '1/1' });
    return {
      name,
      description: o.description || 'Scrawled dogs with glowing eyes, generated one at a time.',
      image: (o.imageBase || '') + piece.index + '.png',
      attributes
    };
  }

  function pieceRarityScore(piece) {
    const w = { common: 1, uncommon: 2, rare: 3 };
    let s = 0;
    for (const c of CATEGORY_ORDER) { const t = findTrait(c, piece.traits[c]); s += t ? (t.exclusive ? 4 : w[t.rarity]) : 1; }
    return s;
  }


// ---------- unique character names ----------
// Every piece in a collection gets its own name. Names are a bijective shuffle of
// FIRST x LAST (an affine permutation mod N, keyed by the seed), so within one
// collection no two pieces can ever share a name. Past N pieces a roman numeral
// is appended (II, III, ...), which keeps them unique at any supply.
const NAME_PARTS = (function () {
  // real-sounding names: everyday first names (or street nicknames / dog names) with real surnames
  const FIRST = ["Bruno", "Rocco", "Diesel", "Buster", "Duke", "Bear", "Tank", "Ruby", "Luna", "Bella", "Daisy", "Max", "Rex", "Zeus", "Thor", "Brutus", "Ace", "Blue", "Bo", "Biscuit", "Cooper", "Gus", "Hank", "Jax", "Koda", "Lola", "Moose", "Nala", "Ollie", "Pepper", "Rocky", "Sadie", "Shadow", "Smokey", "Tucker", "Winston", "Ziggy", "Bandit", "Boomer", "Chief", "Dozer", "Fang", "Gunner", "Harley", "Jinx", "Kane", "Mojo", "Ozzy", "Rambo", "Ranger", "Sarge", "Scout", "Spike", "Titan", "Toby", "Trigger", "Vader", "Wolf", "Ash", "Ember", "Cinder", "Knox", "Raven", "Onyx", "Sable", "Bones"];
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
    VERSION, SIZE, WIDTH, HEIGHT, TRAITS, weightedPick, mulberry32, CATEGORY_ORDER, CATEGORY_META, ONE_OF_ONE_EXCLUSIVES, ONE_OF_ONE_PICKERS,
    TIER_FALLBACK, findTrait, traitName, pickByRarity, rollTraits, generateUnique, generateBatch, generateBatchAsync,
    estimateComboSpace, comboKey, renderSVG, toMetadata, pieceRarityScore, hashSeed, luma, isDarkBg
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

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof root !== 'undefined') root.InkPupsGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
