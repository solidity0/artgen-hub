/* ------------------------------------------------------------------------------------------------------------------
   The mind: chooses trait combinations the way someone drawing a series would, instead of rolling each trait alone.

   Every seed gives it a temperament for that batch: ideas it is into, a pull toward warm or cold, traits it keeps going
   back to and traits it stays away from. For each piece it settles on an idea, has the generator sketch many versions
   (ordinary re-rolls, so every rule, lock, tier and 1/1 limit still holds), judges each one and keeps the best:
     - does it fit the idea            - is there one thing to look at, or is everything shouting
     - do the colours belong together  - has it just done this (it remembers the batch so far)
   Now and then it breaks its own rule on purpose. The same seed and settings always give the same choices.
   Source: shared/hub-mind.js. Run node shared/sync.js after editing. */
const HubMind = (function () {
  'use strict';
  // what each trait value says: letters are feelings (q quiet, t tender, p playful, e eerie, f fierce, n noisy), the digit
  // is how loudly it says it. Values not listed are neutral.
  const TASTE = {
    1: { background: 'red:f1 teal_cloud:t0 blue_cloud:t0 cream:q0 starfield:q1 matte_black_stars:q1 rain:q1 lightning:fn2 houses_dusk:t1 houses_twilight:qe1 houses_night:q1 cemetery:e1 cemetery_black:e2 snow:q1 beach:p1 abandoned_city:e1 cave:e1 desert:q1 forest:q1 swamp:e1 static:n2 eclipse:e2 blood_moon:ef2 toxic_haze:en2 deep_ocean:qe1',
      body: 'suit:q0 turtleneck:q0 tank_top:p0 robe:e1 hoodie:t0 tattered:e2 armored:f2 exosuit:fn2',
      headShape: 'round:t0 boxed:q0 monitor:n1 split:ef2 cracked:e2 vented:n1 antenna:p2',
      eyeShape: 'round_glow:t1 radiant_glow:n2 glitch:n3 x_dead:e2 cyclops:pe3 void_stare:e2 jagged_slit:f2 dot_eyes:qt0 spiral:pn2 void_spiral:en3 scan_line:q1 bar_eyes:q1',
      mouth: 'waveform:n1 grin:p1 shout:f2 stitched:e2 none:q0 fangs:f2 zipper:e2 dot_row:q0 circuit_grid:n1',
      accessory: 'none:q0 scatter_dots:p1 scanlines:n1 tears:te2 ash_fall:e1' },
    2: { core: 'broken_ring:q1 split_cross:f1 stacked_bars:q1 nested_frame:q1 spiral_lock:p2 triskel:pe2 singularity:e2 arc_burst:n2 shattered_grid:fn2 diamond_pulse:p1 hex_grid:q1 orbit:t1',
      fracture: 'stable:q0 hairline:q0 cracked:e1 fractured:e1 splintered:f2 shattered:f2 eroded:e1 corrupt:n2 ghost:qe1 dissolved:qe2',
      segments: 'minimal:q0 sparse:q0 dense:n1 swarm:n2 pulse:p1 hive:n1 void_cluster:e2 scatter:p1 dense_hive:n2 ultra:n3',
      field: 'clean_black:q0 crt_scan:q1 grain:q0 heavy_static:n2 interference:n1 bitstorm:n2 burned_signal:e1 phosphor_burn:e1 void_static:e1 overexposed:n3',
      glitch: 'none:q0 flicker:q0 channel_slip:n1 datamosh:n2 pixel_shift:p1 tear:f1 hard_tear:f2 cascade:n2 strobe:n2 corrupt_feed:n3',
      symmetry: 'asymmetric:e1 mirror:q0 radial_2:q0 radial_3:p1 mirror_4:t0 radial_4:q0 radial_6:p1 mirror_radial:t1 radial_8:n1 mirror_radial_4:t1' },
    3: { background: 'white_dots:q0 mustard:p1 stipple:q0 white_clean:q0 sky_blue:t1 sage:q0 light_hatch:q0 eth_blue:p1 newsprint:q0 cross_hatch:q0 dusty_blue:q0 ink_wash:e1 plum:e1 scribble:n1 dusty_rose:t1 black_splat:f1 bottle_green:q1 black_clean:q0 ink_navy:q1 grey_wash:q0 terracotta:t1 chaos:n2 matte_black:q0 matte_black_stars:q1 matte_black_wash:e1 matte_black_splat:f1 matte_black_red_stars:f1',
      headShape: 'round:t0 oval:q0 square:q0 angular:f1 cone:p1 skull:e1 elongated:e0 wide:p0 sunken:e1 abstract:p2',
      headFill: 'outline:q0 light_shade:q0 hatch_shade:q0 heavy_shade:e1 ink_black:e1 splatter:n2',
      hair: 'none:q0 short_messy:p1 long_wild:e2 dreads:q2 bush:p2 bandana:p1 horns:f2 horns_red:f3 tentacles:ep3',
      eyeStyle: 'starburst:p1 round:t0 starburst_lg:p2 hollow_star:e1 hollow_socket:e2 x_eyes:e2 spiral:pn2',
      mouth: 'flat:q0 grin:p1 stitched:e2 snarl:f2 fangs:f2 smirk:p1 frown:q0 wobbly:te1 tongue:p2 pout:t0 buck_tooth:p1 drool:e1',
      clothing: 'none:q0 tshirt:q0 collar:q0 scarf:t1 suit:q1 tank:q0 chains:f2 armor:f2 scarf_classic:t1 chains_classic:f2 armor_classic:f2',
      accessory: 'none:q0 glasses:t1 scar:f1 earring:p1 stud:q0 double_hoop:p1 cross_earring:e1 nose_ring:p1 tattoo_face:f1 graffiti_tag:n1',
      feature: 'none:q0 pointy_ears:p2 twin_antennae:p2', aura: 'none:q0 cosmic:e3 gilded:f2', expression: 'neutral:q0 menacing:f1 goofy:p1 angry:f1 dead:e1 ecstatic:p1',
      mood: 'calm:q0 curious:t0 sleepy:qt0 jittery:n1 shy:t0', inkStyle: 'clean_line:q0 sketchy:t0 heavy_ink:f0 loose:p0 chaotic:n1' },
    4: { vibe: 'friendly:tp1 scary:ef1', background: 'cream:t0 white:q0 concrete:q0 ash:q0 sand:t0 smog:e0 rust_haze:e1 blood_night:f2',
      hair: 'antenna:p1 twin_antenna:p1 cables:n2 fin:f1 none:q0', ears: 'round_oval:t0 pointed:f1 antenna_dish:p1 none:q0 large_round:t1 jagged_broken:e1',
      eyes: 'ring_plain:q0 spiral:pn2 ring_double:t1 asymmetric:p2 void:e2 glare:f2 cracked:e2', mouth: 'grille:q0 vent:q0 zipper:e1 led_bar:n1 fang_grille:f2 jaws:f2',
      internals: 'circuit:q0 hydraulics:q0 gearbox:p1 coolant:q1 reactor:n2', hands: 'claw:f1 broken_stub:e1 pincer:p1 three_finger:t0 hook:f1 magnet:p1 plug:p1',
      headShape: 'box:q0 round:t0 tv:p1 dome:t0 capsule:q0 hex:f0 octagon:q0', arms: 'tube:q0 jointed:q0 spring:p1 telescopic:q0 floating:e2 on_floor:e2 broken:e1',
      sky: 'none:q0 star:t1 comet:p2 blood_moon:ef2', ground: 'light_scribble:q0 medium_scribble:q0 heavy_scribble:n1 scorched:e1',
      companion: 'none:q0 cat:t2 dog:t2 bird:t1 cat_ghost:e2 bunny:t2 robo_dog:p2' },
    5: { vibe: 'cute:tp1 feral:ef1', background: 'void:e0 smoke:q1 paper:q0 blood:f1 fog:q0 hatch:e1 static:n1', headShape: 'round:t0 long:e0 square:f0 pointed:f1', fur: 'smooth:q0 spiky:f2 shaggy:p1 tuft:p1',
      ears: 'perky:p0 floppy_short:t0 rose:q0 floppy_long:t1 folded:q0', coat: 'plain:q0 spots:p1 scars:f2 eye_patch:p1 hatch_shade:e1 blaze:q1 blood:f3 solid_face:e1',
      eyes: 'hollow:e1 ring:q1 dot:t0 slit:f1 bleeding:ef3 spiral:pn2 x_mark:e2 starburst:n2 visor:n2 puppy:t2', brows: 'angry:f1 wrinkles:q0 none:q0 scarred:f1 soft:t0',
      nose: 'triangle:q0 button:t0 hollow_o:q0 skull:e2', mouth: 'fangs:f1 snarl:f2 stitched:e2 teeth:f1 drool:e1 frown:q0 open:n1 jaws:f2 smile:t0 tongue:p1',
      collar: 'none:q0 leather:q0 spiked:f1 chain:f1 barbed:f2', muzzle: 'clean:q0 whisker_dots:t0 jowls:q0 snout_line:q0' },
    6: { vibe: 'cute:tp1 scary:ef1', hairStyle: 'buzz:q0 crew:q0 fade:q0 afro:p2 spiky:f1 durag:q1 mohawk:f2', outfitType: 'tank:q0 stripes:p1 hoodie:t0 overalls:p1 sweater:t0 suit:q1',
      eyeStyle: 'hollow:e1 glowing:n2 void:e2 bleeding:ef3 stitched:e2 button:e2 demon:f2 dot:t0 wide:p1 sleepy:qt0 wink:p1 sparkle:t2',
      accessory: 'none:q0 cap:p1 glasses:t1 earring:p0 chain:f1 horns:f2 black_horns:f2 broken_horns:ef2 broken_black_horns:ef2 cracked_horns:ef2 cracked_black_horns:ef2',
      facialHair: 'none:q0 stubble:q0 mustache:p1 goatee:f0 beard:q1', backdrop: 'none:q0 buildingsSmall:q0 buildingsTall:q1 buildingsSkyline:q1 graves:e1 bats:e1 birds:t1',
      mouth: 'stitched:e2 fangs:f2 grin:p1 gape:e1 bloody:f3 teeth:f1 smile:t0 beam:p1 smirk:p0', scars: 'none:q0 scar:f1 cracks:e1 splatter:fn2 stitches:e1' },
    7: { paper: 'plain:q0 speckled:q0 grid:q1 dots:p1 stripes:n1', headShape: 'block:q0 mask:e1 pot:p1 tin:q0 egg:t0 cube:q0 tall:e0 dome:t0', bodyShape: 'panel_box:q0 trapezoid:q0 barrel:t0 bellows:p1 round:t0 pot:p0 tiny:t1 head_only:e2',
      eyes: 'big_yellow:p1 ringed:q0 googly:p2 mismatched:pe2 beady:q0 sleepy:qt0 cyclops:e2 spiral:n2 hearts:t3 stars:p2', brows: 'none:q0 raised:p0 angry:f1 worried:t1 quirked:p0 unibrow:f1',
      cheeks: 'none:q0 blush:t1 freckles:t0 bandage:f1', nose: 'none:q0 triangle:p0 button:t0 bolt:n1 long:p1 bulb:n1', mouth: 'wide_grin:p1 toothy_box:p1 smile:t0 gap_tooth:p1 zigzag:e1 ooh:t0 grille:q0 fangs:f2 tongue:p1 wonky:e0',
      topper: 'ball_antenna:p1 twin_bobbles:p1 propeller:p2 coil:n1 spark:n2 halo:t2 egg_stick:e1 windup_key:e1 flower_pot:t2 none:q0', ears: 'ball_rods:p0 none:q0 discs:q0 bolts:f0 dish:n1 lollipop:p1 crank:e1 pipes:n1',
      chest: 'dial:q0 buttons:q0 shapes:p1 clock:e1 star:p1 screen:n1 heart:t1 none:q0', legs: 'thin:q0 jointed:q0 wheels:p1 pegs:t0 spring:p1 hover:e1', pose: 'standing:q0 bowlegged:p0 relaxed:t0 lopsided:e0 jumping:n1', confetti: 'busy:n2 some:p1 lots:n2 stars_only:t1 none:q0' },
    8: { body: 'pointy:f1 dome:t0 bean:t0 lumpy:p1 wide:p0 horns:f2 droop:e1', eyes: 'mismatched:p1 twins:t0 lopsided:p1 stacked:e2 cyclops:e2 triple:e2 lots:n3', pupils: 'dots:q0 looking_up:t0 sideways:e0 cross_eyed:p1 sleepy:qt0 spirals:n2',
      mouth: 'none:q0 tiny_smile:t0 wobble:t1 ooh:t0 fang:f1 toothy:f2', arms: 'wave:p1 down:q0 shrug:p0 both_up:n1 reach:e1 none:q0', legs: 'stick:q0 long:e1 bowed:p0 hop:p1 tiny:t0 three:e2',
      flecks: 'confetti:p1 light:q0 splatter:n2 heavy:n2 rainbow:p2 none:q0', sky: 'few_stars:q0 stars:t1 sparkles:p1 none:q0 moon:q1 planets:p2' }
  };
  // where the colours sit: [trait, property, part it plays]
  const COLOUR = {
    1: [['background', 'fill', 'ground'], ['bodyColor', 'hex', 'main'], ['eyeColor', 'hex', 'accent']],
    2: [['palette', 'ink', 'main']],
    3: [['background', 'bg', 'ground'], ['eyeColor', 'hex', 'accent'], ['scarfColor', 'hex', 'accent']],
    4: [['background', 'hex', 'ground'], ['bodyColor', 'hex', 'main'], ['headColor', 'hex', 'main'], ['legColor', 'hex', 'accent'], ['handColor', 'hex', 'accent'], ['eyeColor', 'hex', 'accent'], ['companionColor', 'hex', 'accent']],
    5: [['background', 'hex', 'ground'], ['coatColor', 'hex', 'main'], ['eyeColor', 'hex', 'accent']],
    6: [['background', 'hex', 'ground'], ['skinTone', 'hex', 'main'], ['outfitColor', 'hex', 'main'], ['hairColor', 'hex', 'accent']],
    7: [['background', 'hex', 'ground'], ['palette', 'hex', 'main'], ['shadow', 'hex', 'accent']],
    8: [['background', 'hex', 'ground'], ['bodyColor', 'hex', 'main'], ['eyeColors', 'hex', 'accent'], ['ground', 'hex', 'accent']]
  };
  // colours that sit right on top of each other and must not melt together
  const TOUCH = { 6: [['hairColor', 'skinTone', 0.8], ['outfitColor', 'skinTone', 0.8]], 8: [['eyeColors', 'bodyColor', 3]] };
  // ideas: the feelings it wants, how loud the whole piece may get, how many loud things, how many hues, warm or cold
  const IDEAS = [
    { name: 'a quiet one', want: { q: 1, t: 0.4 }, loud: 0.15, stars: 0, hues: 1 },
    { name: 'one loud thing, everything else shuts up', want: { q: 0.8 }, loud: 0.25, stars: 1, hues: 1 },
    { name: 'soft, but something is off', want: { t: 1, e: 0.6 }, loud: 0.3, stars: 1, hues: 2 },
    { name: 'cold and far away', want: { q: 0.9, e: 0.6 }, loud: 0.25, stars: 1, hues: 1, temp: -1 },
    { name: 'warm and harmless', want: { t: 1, p: 0.5 }, loud: 0.3, stars: 1, hues: 2, temp: 1 },
    { name: 'looking for trouble', want: { f: 1, e: 0.2 }, loud: 0.5, stars: 2, hues: 1 },
    { name: 'barely holding together', want: { e: 1, n: 0.6 }, loud: 0.5, stars: 2, hues: 2 },
    { name: 'far too cheerful', want: { p: 1, n: 0.3 }, loud: 0.45, stars: 2, hues: 3 },
    { name: 'up too late', want: { q: 0.7, e: 0.7 }, loud: 0.25, stars: 1, hues: 1, dark: 1 },
    { name: 'everything at once', want: { n: 1, p: 0.6, f: 0.4 }, loud: 0.75, stars: 4, hues: 3 },
    { name: 'nothing matches, on purpose', want: { p: 0.8, e: 0.6 }, loud: 0.45, stars: 2, hues: 4 },
    { name: 'like an old photograph', want: { q: 1, e: 0.3 }, loud: 0.2, stars: 1, hues: 0 },
    { name: 'small and polite', want: { t: 1, q: 0.6 }, loud: 0.15, stars: 0, hues: 1 },
    { name: 'the one nobody sits next to', want: { e: 1, f: 0.5 }, loud: 0.4, stars: 1, hues: 1 }
  ];
  const FEEL = 'qtpefn';
  const gen = typeof location !== 'undefined' ? (/generator-(\d+)/.exec(location.pathname) || [])[1] : null;
  const round = (v) => Math.round(v * 1e6) / 1e6;
  const words = (v) => String(v).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').replace(/ classic$/, '').replace(/^lots$/, 'lots of').toLowerCase();

  function stream(seed) { // small seeded stream of its own, so nothing else in the generator moves
    let a = (Math.imul((seed | 0) ^ 0x5bd1e995, 0x9e3779b1) ^ Math.floor(seed / 4294967296)) >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function readColour(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return null;
    const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), c = max - min;
    let h = 0; if (c) h = max === r ? ((g - b) / c + 6) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
    return { h: h * 60, c, l: 0.3 * r + 0.59 * g + 0.11 * b, warm: c < 0.16 ? 0 : (h < 1.6 || h > 5.2) ? 1 : (h > 2.2 && h < 4.6) ? -1 : 0 };
  }
  const apart = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

  function profile(g, TRAITS) {
    const say = {}, hue = {};
    for (const k of Object.keys(TASTE[g] || {})) { say[k] = {}; for (const e of TASTE[g][k].split(' ')) { const m = /^(\w+):([a-z]*)(\d)$/.exec(e); say[k][m[1]] = { feel: m[2], loud: +m[3] }; } }
    for (const [k, prop] of COLOUR[g] || []) { hue[k] = {}; for (const v of TRAITS[k] || []) hue[k][v.id] = readColour(v[prop]); }
    return { say, hue, parts: COLOUR[g] || [] };
  }

  // one batch's worth of thinking
  function begin(o) {
    const P = profile(o.gen, o.traits), r = stream(o.seed + o.gen * 104729), keys = Object.keys(P.say);
    const pull = r(), temp = pull < 0.36 ? -1 : pull < 0.68 ? 1 : 0;
    const pool = IDEAS.map((x) => [r() + (x.temp && x.temp === temp ? 0.25 : 0), x]).sort((a, b) => b[0] - a[0]).map((x) => x[1]).slice(0, 7);
    const tries = o.count <= 60 ? 260 : o.count <= 250 ? 120 : o.count <= 1000 ? 45 : o.count <= 5000 ? 24 : 12;
    const used = new Set(), chosen = {}, seen = {}, recent = [], ideasDone = {};
    let sketches = 0, made = 0, into = null, avoid = null, idea = null, left = 0, wasOdd = false;
    const note = (t) => { sketches++; for (const k of Object.keys(t)) { const c = seen[k] || (seen[k] = {}); c[t[k]] = (c[t[k]] || 0) + 1; } };
    const share = (k, v) => ((seen[k] && seen[k][v]) || 0) / sketches;
    // likes and dislikes come from what this batch can actually draw (locks and tier included)
    function settle() {
      const all = [];
      for (const k of keys) for (const v of Object.keys(seen[k] || {})) if (v !== 'none' && k !== 'vibe' && P.say[k][v]) all.push({ k, v, s: share(k, v), loud: P.say[k][v].loud });
      const take = (test, n, not) => { const c = all.filter((x) => test(x) && !not.some((y) => y.k === x.k)).map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), out = []; for (const x of c) if (out.length < n && !out.some((y) => y.k === x.k)) out.push(x); return out; };
      into = take((x) => x.loud >= 1 && x.s >= 0.03 && x.s < 0.4, 2, []);
      avoid = take((x) => x.s >= 0.05 && x.s < 0.4, 2, into);
    }
    // it stays with an idea for a few pieces, then drops it. Of the few it fancies next, it takes the one its sketches can
    // actually carry: some ideas don't suit some collections, or some locks
    function nextIdea(list) {
      const c = pool.filter((x) => x !== idea).map((x) => [r() - (ideasDone[x.name] || 0) * 0.6, x]).sort((a, b) => b[0] - a[0]);
      let top = -Infinity;
      for (const [fancy, x] of c.slice(0, 4)) { let s = -Infinity; for (const [p] of list) s = Math.max(s, judge(p.traits, x, false, true)); s = round(s + fancy); if (s > top) { top = s; idea = x; } }
      ideasDone[idea.name] = (ideasDone[idea.name] || 0) + 1; left = 1 + Math.floor(r() * 3);
    }
    function judge(t, want, odd, ideaOnly) {
      let fit = 0, weight = 0, loud = 0, stars = 0, n = 0, s = 0;
      for (const k of keys) {
        const v = P.say[k][t[k]]; if (!v) continue;
        let f = 0; for (const ch of v.feel) f = Math.max(f, want.want[ch] || 0);
        const w = 0.5 + v.loud; fit += (v.loud || f ? f - (v.loud ? 0.55 : 0) : 0) * w; weight += w;
        loud += v.loud; n++; if (v.loud >= 2) stars++;
      }
      if (weight) s += 5 * fit / weight;
      if (n) s -= 2.2 * Math.abs(loud / n / 1.6 - want.loud);
      s -= 0.55 * Math.max(0, stars - want.stars) + 0.4 * (want.stars && !stars ? 1 : 0);          // something to look at, not five things
      const C = P.parts.map(([k, , part]) => { const c = P.hue[k][t[k]]; return c && { c, part }; }).filter(Boolean);
      const ground = C.find((x) => x.part === 'ground'), hues = [];
      let warm = 0, strong = 0;
      for (const { c, part } of C) {
        if (ground && part !== 'ground') { const d = Math.abs(c.l - ground.c.l) + 0.5 * Math.abs(c.c - ground.c.c) + (c.c > 0.2 && ground.c.c > 0.2 ? apart(c.h, ground.c.h) / 360 : 0); if (d < 0.22) s -= (part === 'main' ? 1.6 : 0.8) * (1 - d / 0.22); } // never lost in its background
        if (c.c < 0.22) continue;
        strong++; warm += c.warm; if (!hues.some((h) => apart(h, c.h) < 38)) hues.push(c.h);
      }
      for (const [a, b, much] of TOUCH[o.gen] || []) {
        const x = P.hue[a][t[a]], y = P.hue[b][t[b]]; if (!x || !y) continue;
        const d = Math.abs(x.l - y.l) + 0.5 * Math.abs(x.c - y.c) + (x.c > 0.2 && y.c > 0.2 ? apart(x.h, y.h) / 180 : 0); if (d < 0.25) s -= much;
      }
      if (P.parts.length > 1) s -= (want.hues >= 4 ? 0.3 * Math.max(0, 3 - hues.length) : 0.5 * Math.max(0, hues.length - Math.max(1, want.hues)) + (want.hues ? 0 : 0.7 * hues.length));
      if (hues.length === 2 && want.hues < 4) { const d = apart(hues[0], hues[1]); if (d > 60 && d < 105) s -= 0.35; }   // neither close nor opposite: they fight
      const lean = want.temp || temp * 0.45; if (lean && strong) s += 1.1 * lean * warm / strong; else if (want.temp === 1) s -= 0.4;
      if (want.dark && ground) s += ground.c.l < 0.3 ? 0.5 : -0.3;
      if (ideaOnly) return round(s);
      for (const x of into) if (t[x.k] === x.v) s += 0.55;
      for (const x of avoid) if (t[x.k] === x.v) s -= 0.8;
      if (odd) s = -0.45 * s;
      for (let i = 0; i < recent.length; i++) for (const k of keys) if (k !== 'vibe' && t[k] === recent[i][k] && P.say[k][t[k]] && P.say[k][t[k]].loud) s -= 0.34 * P.say[k][t[k]].loud / (i + 1);   // it just did that
      for (const { c, part } of C) if (part === 'main' || C.length === 1) for (let i = 0; i < Math.min(4, recent.length); i++) { const q = P.parts.find((p) => p[2] === 'main'), z = q && P.hue[q[0]][recent[i][q[0]]]; if (z && apart(z.h, c.h) < 20 && Math.abs(z.l - c.l) < 0.12) s -= 0.3 / (i + 1); }
      for (const k of Object.keys(t)) {   // rare stays rare: nothing may turn up far more often than the generator would draw it
        const have = (chosen[k] && chosen[k][t[k]]) || 0, liked = into.some((x) => x.k === k && x.v === t[k]), fair = share(k, t[k]) * (made + 1);
        const over = have + 1 - (fair * (liked ? 2.2 : 1.5) + 1.6); if (over > 0) s -= 0.7 * over;
      }
      return round(s);
    }
    return {
      // draw(k): the generator's k-th sketch for this piece, or null. Returns the one it keeps.
      pick(draw, ones) {
        const list = [], n = ones ? Math.max(40, tries) : tries;
        for (let k = 0; k < 400 && list.length < n; k++) { const p = draw(k); if (!into || k < 40) note(p.traits); const id = JSON.stringify(p.traits); if (used.has(id)) { if (k > 60 && !list.length) continue; continue; } list.push([p, id]); }
        if (!into) settle();
        if (!list.length) { if (!idea) idea = pool[0]; const p = draw(0); p.mindIdea = idea.name; p.mindRepeat = true; made++; return p; }
        if (left <= 0) nextIdea(list);
        left--;
        const slip = r() < 0.06, odd = slip && made > 2 && !wasOdd; wasOdd = odd;
        let best = null, top = -Infinity;
        for (const [p, id] of list) { const s = judge(p.traits, idea, odd); if (s > top) { top = s; best = [p, id]; } }
        const p = best[0]; used.add(best[1]); made++;
        for (const k of Object.keys(p.traits)) { const c = chosen[k] || (chosen[k] = {}); c[p.traits[k]] = (c[p.traits[k]] || 0) + 1; }
        recent.unshift(p.traits); if (recent.length > 6) recent.pop();
        p.mindIdea = odd ? 'a mistake it decided to keep' : idea.name;
        return p;
      },
      mood() {
        const say = (x) => { const v = words(x.v), k = words(x.k); return k.split(' ').some((w) => v.includes(w)) ? v : v + ' ' + k; }, a = [];
        if (temp) a.push(temp > 0 ? 'warm colours' : 'cold colours');
        for (const x of into || []) a.push(say(x));
        return (a.length ? 'Into ' + a.join(', ') + '.' : '') + ((avoid || []).length ? ' Staying away from ' + avoid.map(say).join(' and ') + '.' : '');
      }
    };
  }

  // ---- page side: the switch, the note under it, and what favorites and downloads need to know
  let on = true, now = null, wasOn = false;
  const $ = (id) => document.getElementById(id);
  try { on = localStorage.getItem('artgen-mind') !== '0'; } catch (e) {}
  function paint() {
    const b = $('mind-toggle'); if (!b) return;
    b.textContent = 'mind: ' + (on ? 'on' : 'off'); b.classList.toggle('active', on); b.setAttribute('aria-pressed', on);
    const m = $('mind-note'); if (m) { const t = wasOn && now ? now.mood() : ''; m.textContent = t; m.style.display = t ? '' : 'none'; }
  }
  function set(v) { on = !!v; try { localStorage.setItem('artgen-mind', on ? '1' : '0'); } catch (e) {} paint(); }
  function mount() {
    const a = $('animate-toggle'); if (!a || $('mind-toggle')) return;
    const st = document.createElement('style');
    st.textContent = '#mind-toggle { font-size:11px; letter-spacing:.1em; text-transform:uppercase; font-weight:700; padding:10px 18px; line-height:normal; }'
      + '#mind-note { color:var(--mid); font-size:12px; line-height:1.5; margin:14px auto 0; max-width:640px; text-align:center; text-wrap:balance; overflow-wrap:anywhere; }'
      + '@media (hover:none) and (pointer:coarse) { .run-row #mind-toggle { grid-column:1/-1; grid-row:4; } .run-row #reset-btn, .run-row #csv-btn { grid-row:5 !important; } .run-row #download-batch-btn { grid-row:6 !important; } }'
      + '@media (hover:hover), (pointer:fine) { .run-row #mind-toggle { order:6; } }'
      + '@media (hover:hover) and (max-width:1500px), (pointer:fine) and (max-width:1500px) { .run-row { gap:7px !important; padding-left:8px !important; padding-right:8px !important; } .run-row .btn, .run-row #mind-toggle, .run-row #animate-toggle { padding:10px 8px !important; letter-spacing:.02em !important; } }';
    document.head.appendChild(st);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.id = 'mind-toggle';
    b.title = 'On: the hub chooses each trait combination itself, with its own taste for every seed. Off: every trait is a separate random draw.';
    a.before(b);
    const m = document.createElement('div'); m.id = 'mind-note'; m.setAttribute('aria-live', 'polite');
    const s = document.querySelector('.status-row'); if (s) s.before(m);
    b.addEventListener('click', () => { set(!on); $('generate-btn').click(); });
    paint();
  }
  if (typeof document !== 'undefined') mount();
  return {
    begin, IDEAS, TASTE, set,
    isOn: () => on, batchOn: () => wasOn, paint,
    start(o) { wasOn = on; now = on ? begin(Object.assign({ gen: gen }, o)) : null; return now; }
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = HubMind;
