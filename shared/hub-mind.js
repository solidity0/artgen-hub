/* ------------------------------------------------------------------------------------------------------------------
   The mind: chooses trait combinations the way someone drawing a series would, instead of rolling each trait alone.

   Every seed gives it a temperament for that batch: ideas it is into, a pull toward warm or cold, traits it keeps going
   back to and traits it stays away from. For each piece it settles on an idea, has the generator sketch many versions
   (ordinary re-rolls, so every rule, lock, tier and 1/1 limit still holds), judges each one and keeps the best:
     - does it fit the idea            - is there one thing to look at, or is everything shouting
     - do the colours belong together  - has it just done this (it remembers the batch so far)
   Now and then it breaks its own rule on purpose. The same seed and settings always give the same choices.

   On top of that it works like an agent, all in the browser: it learns from "more / less like this" (one memory per
   collection), follows a short written brief, looks the finished batch over and redoes the weakest pieces, and can hunt
   through seeds for the best ones. What a batch was made with (its brief and what was learned by then) is its "memory";
   favorites and downloads keep it, so they open the same later. A batch with no memory (saved before this existed) is
   made exactly the old way.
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
      eyeStyle: 'starburst:p1 round:t0 starburst_lg:p2 hollow_star:e1 hollow_socket:e2 x_eyes:e2 spiral:pn2 glare:f2 serpent:f2 bleeding:ef2 void_stare:e2',
      mouth: 'flat:q0 grin:p1 stitched:e2 snarl:f2 fangs:f2 smirk:p1 frown:q0 wobbly:te1 tongue:p2 pout:t0 buck_tooth:p1 drool:e1 jagged_grin:f2 clenched_teeth:f2 scream:e2 sewn_smile:e2',
      clothing: 'none:q0 tshirt:q0 collar:q0 scarf:t1 suit:q1 tank:q0 chains:f2 armor:f2 scarf_classic:t1 chains_classic:f2 armor_classic:f2',
      accessory: 'none:q0 glasses:t1 scar:f1 earring:p1 stud:q0 double_hoop:p1 cross_earring:e1 nose_ring:p1 tattoo_face:f1 graffiti_tag:n1',
      vibe: 'odd:q0 evil:f2 scary:e2',
      feature: 'none:q0 pointy_ears:p2 twin_antennae:p2', aura: 'none:q0 cosmic:e3 gilded:f2', expression: 'neutral:q0 menacing:f1 goofy:p1 angry:f1 dead:e1 ecstatic:p1 wicked:f1 haunted:e1',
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
    return { h: h * 60, c, max, l: 0.3 * r + 0.59 * g + 0.11 * b, warm: c < 0.16 ? 0 : (h < 1.6 || h > 5.2) ? 1 : (h > 2.2 && h < 4.6) ? -1 : 0 };
  }
  const apart = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

  function profile(g, TRAITS) {
    const say = {}, hue = {};
    for (const k of Object.keys(TASTE[g] || {})) { say[k] = {}; for (const e of TASTE[g][k].split(' ')) { const m = /^(\w+):([a-z]*)(\d)$/.exec(e); say[k][m[1]] = { feel: m[2], loud: +m[3] }; } }
    for (const [k, prop] of COLOUR[g] || []) { hue[k] = {}; for (const v of TRAITS[k] || []) hue[k][v.id] = readColour(v[prop]); }
    return { say, hue, parts: COLOUR[g] || [] };
  }

  // ---- the brief: a set list of words, read against the traits this collection really has
  const FEELS = { q: 'quiet calm silent minimal simple subtle still clean', t: 'soft cute gentle sweet tender kind friendly innocent wholesome', p: 'fun funny playful happy cheerful silly goofy joyful', e: 'eerie creepy spooky scary weird strange haunted unsettling horror odd', f: 'fierce angry mean aggressive tough dangerous evil menacing', n: 'loud noisy chaotic busy wild crazy intense messy' };
  const FEELNAME = { q: 'quiet', t: 'soft', p: 'playful', e: 'eerie', f: 'fierce', n: 'loud' };
  const TONE = { dark: ['dark', 1], darker: ['dark', 1], night: ['dark', 1], light: ['dark', -1], bright: ['dark', -1], lighter: ['dark', -1], warm: ['temp', 1], hot: ['temp', 1], cold: ['temp', -1], cool: ['temp', -1], colourful: ['hues', 4], colorful: ['hues', 4], muted: ['hues', 0], monochrome: ['hues', 0], colourless: ['hues', 0], colorless: ['hues', 0] };
  const TONENAME = { dark1: 'dark', 'dark-1': 'light', temp1: 'warm', 'temp-1': 'cold', hues4: 'colourful', hues0: 'muted' };
  const FILLER = new Set('a an the of and or but with some more mostly make me it its feel feeling feels look looking looks one ones very really all batch please i want wants would like give to be in on for should have has having them they that is are this lots many few bit little pretty kind sort character characters piece pieces vibe vibes mood style colour colours color colors tone tones set collection only just each every everything them their there'.split(' '));
  const SAME = { hat: 'cap', hats: 'cap', specs: 'glasses', shades: 'glasses', sunglasses: 'glasses', smiling: 'smile', grinning: 'grin', puppy: 'dog', kitten: 'cat', horned: 'horns', antennas: 'antennae', stitches: 'stitched' };
  const one = (w) => (w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w);
  function readBrief(text, TRAITS) {
    const B = { count: null, ones: null, feel: {}, notFeel: {}, tone: {}, want: [], no: [], quotas: [], got: [], lost: [] };
    let s = ' ' + String(text || '').toLowerCase().slice(0, 200) + ' ';
    s = s.replace(/(\d[\d,]*)\s*(?:x\s*)?1\/1s?/g, (m, n) => { B.ones = +n.replace(/,/g, ''); B.got.push(B.ones + ' 1/1'); return ' , '; });
    s = s.replace(/(\d[\d,]*)\s*(?:pieces?|characters?|supply|items?|nfts?|total)\b(?!\s+with)/g, (m, n) => { B.count = Math.max(1, +n.replace(/,/g, '')); B.got.push(B.count + ' pieces'); return ' , '; });
    const values = [];
    for (const k of Object.keys(TRAITS)) if (Array.isArray(TRAITS[k])) for (const v of TRAITS[k]) if (v && v.id && !v.retired) values.push({ k, v: v.id, t: words(v.id).split(' ').map(one), kt: words(k).split(' ').map(one) });
    const find = (g) => { // exact run of words in a value's name, or "red eyes": a value plus the trait it belongs to
      const run = (list, x) => list.some((_, i) => x.every((w, j) => list[i + j] === w));
      let hit = values.filter((x) => x.v !== 'none' && run(x.t, g));
      if (!hit.length && g.length > 1) hit = values.filter((x) => x.v !== 'none' && x.kt.includes(g[g.length - 1]) && run(x.t, g.slice(0, -1)));
      return hit.map((x) => x.k + ':' + x.v);
    };
    for (const clause of s.split(/[,;.!\n]+/)) {
      const T = clause.match(/\d+|[a-z']+/g) || []; let neg = false, q = null;
      for (let i = 0; i < T.length; i++) {
        const w = T[i];
        if (/^\d+$/.test(w)) { q = { n: +w, feel: {}, want: [], no: [], names: [] }; neg = false; continue; }
        if (/^(no|not|without|never|avoid|less|non|don't|dont)$/.test(w)) { neg = true; continue; }
        if (/^(but|with|and)$/.test(w)) { neg = false; continue; }
        const f = Object.keys(FEELS).find((c) => FEELS[c].split(' ').includes(w)), said = (neg ? 'no ' : '');
        let hit = null, len = 0;
        for (let n = 3; n && !hit; n--) if (i + n <= T.length) {
          const g = T.slice(i, i + n).map((x) => one(SAME[x] || x)), m = (n === 1 && (f || TONE[w] || FILLER.has(w))) ? [] : find(g);
          if (m.length) { hit = m; len = n; }
        }
        if (hit) { const name = T.slice(i, i + len).join(' '); (q || B)[neg ? 'no' : 'want'].push(hit); (q ? q.names : B.got).push(said + name); i += len - 1; continue; }
        if (f) { if (q) q.feel[f] = 1; else (neg ? B.notFeel : B.feel)[f] = 1; (q ? q.names : B.got).push(said + FEELNAME[f]); continue; }
        if (TONE[w] && !q) { const [a, v] = TONE[w], z = neg && a !== 'hues' ? -v : neg ? 4 - v : v; B.tone[a] = z; B.got.push(TONENAME[a + z]); continue; }
        if (neg) { const key = Object.keys(TRAITS).find((k) => words(k).split(' ').map(one).includes(one(w)) && Array.isArray(TRAITS[k]) && TRAITS[k].some((v) => v.id === 'none')); if (key) { (q || B).want.push([key + ':none']); (q ? q.names : B.got).push('no ' + w); continue; } }
        if (w.length > 1 && !FILLER.has(w)) B.lost.push(w);
      }
      if (q) { if (q.names.length) { B.quotas.push(q); B.got.push(q.n + ' ' + q.names.join(' ')); } else B.lost.push(String(q.n)); }
    }
    return B;
  }

  // ---- the fuller reader (memory version 3): colours of any part ("yellow backgrounds", "red bks"), short forms, typos,
  // word order, shares ("20% with horns"). What it names holds for every piece unless softened ("some", "mostly").
  // Version 2 briefs (saved favorites) keep the reader above, so they open the same.
  const HUES = { red: [345, 18, 0.45, 0], orange: [14, 42, 0.45, 0.32], yellow: [40, 67, 0.42, 0.4], green: [68, 165, 0.25, 0], teal: [160, 200, 0.25, 0], blue: [195, 255, 0.25, 0], purple: [252, 312, 0.2, 0], pink: [300, 20, 0.18, 0.5], brown: [8, 42, 0.35, 0, 0.45] };
  const SHADES = { golden: 'yellow', gold: 'yellow', crimson: 'red', scarlet: 'red', violet: 'purple', lilac: 'purple', cyan: 'teal', turquoise: 'teal', navy: 'blue', lime: 'green', gray: 'grey', beige: 'cream', amber: 'orange' };
  const COLOURS = Object.keys(HUES).concat('black', 'white', 'grey', 'cream', Object.keys(SHADES));
  const LIGHTNESS = { dark: 'dark', darker: 'dark', light: 'light', lighter: 'light', bright: 'light', pale: 'light' };
  const PARTS = {
    background: ['background'], eye: ['eyeColor', 'eyeColors', 'eyes', 'eyeStyle', 'eyeShape'], skin: ['skinTone', 'bodyColor', 'coatColor', 'headColor'], face: ['headColor', 'skinTone', 'palette', 'headFill'],
    head: ['headColor', 'palette', 'headFill'], body: ['bodyColor', 'coatColor', 'skinTone', 'palette'], hair: ['hairColor', 'hair', 'hairStyle'], outfit: ['outfitColor', 'bodyColor', 'clothing', 'outfitType'],
    fur: ['coatColor', 'fur'], coat: ['coatColor', 'coat'], scarf: ['scarfColor'], limb: ['limbColor', 'legColor', 'handColor'], leg: ['legColor', 'limbColor', 'legs'], hand: ['handColor', 'limbColor', 'hands'], arm: ['limbColor', 'arms'],
    floor: ['ground'], ground: ['ground'], grass: ['grassColor'], pet: ['companionColor'], companion: ['companionColor', 'companion'], line: ['palette'], shadow: ['shadow'], mouth: ['mouth'], ear: ['ears', 'earTone'],
    character: ['bodyColor', 'skinTone', 'coatColor', 'palette', 'headFill']
  };
  const NICK = {}; // short forms and other names for the parts
  for (const e of ['background:bg bgs bk bks bkg bkgs bkgd bkgds bgd bgrd bgrnd bckg bckgs bckgrnd back backs backdrop backdrops backgrounds scene', 'eye:eyes', 'skin:skins', 'face:faces', 'head:heads', 'body:bodies torso', 'hair:hairs', 'outfit:outfits clothes clothing shirt shirts top tops', 'scarf:scarfs scarves', 'limb:limbs', 'leg:legs', 'hand:hands', 'arm:arms', 'pet:pets', 'companion:companions', 'line:lines glyph glyphs', 'mouth:mouths', 'ear:ears', 'character:characters char chars guy guys ones one robot robots monster monsters oddling oddlings freqo freqos grimkin grimkins hound hounds']) { const [k, v] = e.split(':'); NICK[k] = k; for (const w of v.split(' ')) NICK[w] = k; }
  for (const k of Object.keys(PARTS)) NICK[k] = NICK[k] || k;
  const MOOD2 = { q: 'silence peaceful serene chill lonely plain', t: 'adorable lovely sad shy warmhearted', p: 'joy laughing quirky wacky', e: 'sinister ghostly cursed disturbing dead mysterious', f: 'demonic wicked villain brutal savage deadly aggressive devilish', n: 'insane hectic wild extreme' };
  const FILL2 = new Set('too also please color colored coloured themed theme mode there their where which who show use using then only much lot plus as at by from my your we us can could need needs only have make making made in be being bes full same other others type types feeling look looks looking vibey style styled styles nice good cool great best better art arts nft nfts gen generate generated kindof over under around'.split(' '));
  const SOFTEN = new Set('some more mostly mainly few maybe sometimes several mix mixed occasional'.split(' '));
  const NEGATE = new Set("no not without never avoid less non don't dont zero skip hate".split(' '));
  function near(a, b, max) { // letters apart, a swap counting as one
    if (Math.abs(a.length - b.length) > max) return 9;
    const d = [];
    for (let i = 0; i <= a.length; i++) { d[i] = [i]; for (let j = 1; j <= b.length; j++) d[i][j] = !i ? j : Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? d[i - 2][j - 2] + 1 : 99); }
    return d[a.length][b.length];
  }
  const paintOf = (v) => readColour(v.hex || v.ink || v.fill || v.bg);
  function isColour(c, name) {
    const s = c.max ? c.c / c.max : 0;
    if (name === 'black') return c.max < 0.17 || (c.l < 0.13 && c.c < 0.08);
    if (name === 'white') return c.l > 0.93;
    if (name === 'grey') return s < 0.16 && c.l > 0.2 && c.l < 0.9;
    if (name === 'cream') return c.l > 0.78 && s > 0.03 && s < 0.34 && c.h > 20 && c.h < 70;
    if (name === 'red' && c.h > 10 && c.h < 40 && c.l < 0.35) return false; // that dark, it reads as brown
    const [a, b, sat, lo, hi] = HUES[name]; return s >= sat && c.c >= 0.09 && c.l >= lo && c.l <= (hi || 1) && (a < b ? c.h >= a && c.h <= b : c.h >= a || c.h <= b);
  }
  // open requests (memory version 4): "do what is best for an eth collection", "surprise me". The mind picks for itself, and
  // a named chain lends its colours to about a third of the batch.
  const CHAINS = [ // name, how people write it, words that need "chain", "collection"... next to them, its colours
    ['Ethereum', 'eth|ethereum|ether', '', ['blue', 'purple']], ['Solana', 'sol|solana', '', ['purple', 'teal', 'green']], ['Bitcoin', 'btc|bitcoin|ordinals?', '', ['orange', 'yellow']],
    ['Polygon', 'polygon|matic', '', ['purple']], ['ApeChain', 'apechain|ape chain', '', ['blue']], ['Hyperliquid', 'hyperliquid|hyperevm', '', ['teal', 'green']], ['Monad', 'monad', '', ['purple']],
    ['Sui', 'sui', '', ['blue', 'teal']], ['Base', '', 'base', ['blue']], ['Abstract', '', 'abstract', ['green']]
  ];
  const OPEN = /\b(?:(?:just |please |can you |could you )*(?:do|make|pick|choose|create|build|give me|give|show me|go with|use) )?(?:it |me |us )?(?:what(?:ever)?(?:'s| is|s)? |the )?(?:you (?:think|feel|believe)(?: is|'s)? |looks |works |would be |will be |be )?(?:very |absolute )?best\b(?: (?:one|ones|thing|look|looks|option|options|mix|combo|combos|possible|you can|suited|fit|fits|works?))*|\bsurprise me\b|\b(?:you|u) (?:decide|choose|pick|know best)\b|\b(?:it is |it's |its )?(?:your|ur) (?:choice|call|pick)\b|\bup to you\b|\bdo (?:your|ur) (?:thing|magic)\b|\bwhatever you (?:like|want|think)\b|\b(?:something |anything )?(?:that )?(?:will |would |can |could |to )?(?:sells? out|sells?|stands? out|go viral)\b|\beye[- ]?catching\b|\bblue[- ]?chip\b|\b(?:anything|something) (?:goes|good|cool|nice|great)\b|\bhigh (?:quality|end)\b|\b(?:premium|luxury|classy|elegant|iconic)\b/g;
  const USES = "(?:nfts?|pfps?|collections?|projects?|drops?|mints?|chain|blockchain|network|launch|community|holders?|buyers?|collectors?|market|people|crowd|audience)";
  function readOpen(s, B, TRAITS, g) {
    for (const [name, any, near, cols] of CHAINS) {
      const m = new RegExp((any ? '\\b(?:' + any + ')\\b(?![\\s_-]*blue)(?:\\s+' + USES + '\\b)*' : '') + (near ? '\\b(?:on\\s+)?' + near + '(?:\\s+' + USES + '\\b)+' : ''), 'g');
      s = s.replace(m, () => { B.chain = [name, cols]; return ' '; });
    }
    s = s.replace(OPEN, () => { B.open = true; return ' , '; });
    if (B.chain || B.open) s = s.replace(new RegExp('\\b(?:(?:for|on|of|as|in|to|with|fit|fits|fitting|suits?|suited|a|an|the|my|our|this|that) )*' + USES + '\\b', 'g'), ' ').replace(/\b(?:is|what|whats|for|suits?|fits?|do|work|works|well)\b/g, ' ');
    return s;
  }
  // the chain's colours, on the first coloured part the brief has not already fixed: backgrounds before characters
  function chainColours(B, TRAITS, g) {
    const [name, cols] = B.chain, parts = (COLOUR[g] || []).slice().sort((a, b) => ['ground', 'main', 'accent'].indexOf(a[2]) - ['ground', 'main', 'accent'].indexOf(b[2])), title = (/^[AEIOU]/.test(name) ? 'an ' : 'a ') + name + ' collection';
    for (const [k] of parts) {
      if (B.strict[k]) continue;
      const hit = (TRAITS[k] || []).filter((v) => !v.retired && v.id !== 'none').filter((v) => { const c = paintOf(v); return c && cols.some((x) => isColour(c, x)); }).map((v) => v.id); if (!hit.length) continue;
      const box = { n: 34, pct: 34, feel: {}, want: [hit.map((v) => k + ':' + v)], no: [], names: [cols.join(' or ') + ' ' + words(k)], strict: { [k]: hit.map((v) => [v]) }, quiet: true };
      B.quotas.push(box); B.got.push('made for ' + title + ' (' + cols.join(', ').replace(/, (\w+)$/, ' and $1') + ' on about a third: ' + hit.slice(0, 4).map(words).join(', ') + ' ' + words(k) + ')'); return;
    }
    B.got.push('made for ' + title);
  }
  function readSmart(text, TRAITS, g, v = 4) {
    const B = { smart: true, count: null, ones: null, feel: {}, notFeel: {}, tone: {}, want: [], no: [], quotas: [], got: [], lost: [], none: [], strict: {} };
    let s = ' ' + String(text || '').toLowerCase().replace(/[’`]/g, "'").slice(0, 200) + ' ';
    s = s.replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/\b(two|three|four|five|six|seven|eight|nine|ten|twenty|fifty|hundred)\b(?=\s+(?:with|pieces?|characters?|ones|loud|quiet))/g, (w) => ({ two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, fifty: 50, hundred: 100 }[w])).replace(/\bhalf\b(?: of (?:them|it))?/g, ' 50% ').replace(/&|\+/g, ' and ');
    if ((TRAITS.eyes || TRAITS.eyeShape || []).some((v) => v.id === 'cyclops')) s = s.replace(/\b(one|single|1)[ -]?eyed?\b/g, 'cyclops');
    if (g === 5) s = s.replace(/\b(dogs?|puppies|hounds?|pups?)\b/g, 'characters');
    if (v > 3) s = readOpen(s, B, TRAITS, g);
    s = s.replace(/(\d+)\s*(?:x\s*)?1\/1s?/g, (m, n) => { B.ones = +n; B.got.push(B.ones + ' 1/1'); return ' , '; });
    s = s.replace(/(\d+)\s*(?:pieces?|characters?|supply|items?|nfts?|total)\b(?!\s+with)/g, (m, n) => { B.count = Math.max(1, +n); B.got.push(B.count + ' pieces'); return ' , '; });
    s = s.replace(new RegExp('\\b(' + COLOURS.join('|') + ')\\s*[,/]\\s*(?=(?:' + COLOURS.join('|') + ')\\b)', 'g'), '$1 and ');
    const values = [], keys = Object.keys(TRAITS).filter((k) => Array.isArray(TRAITS[k])), say = {}, vocab = new Set();
    for (const k of keys) for (const v of TRAITS[k]) if (v && v.id && !v.retired) values.push({ k, v: v.id, t: words(v.id).split(' ').map(one), kt: words(k).split(' ').map(one), c: paintOf(v) });
    for (const k of Object.keys(TASTE[g] || {})) for (const e of TASTE[g][k].split(' ')) { const m = /^(\w+):([a-z]*)(\d)$/.exec(e); say[k + ':' + m[1]] = m[3] > 0 ? m[2] : ''; }
    const feelOf = (w) => Object.keys(FEELS).find((c) => FEELS[c].split(' ').includes(w) || MOOD2[c].split(' ').includes(w));
    const known = (w) => FILLER.has(w) || FILL2.has(w) || SOFTEN.has(w) || NEGATE.has(w) || NICK[w] || SAME[w] || TONE[w] || LIGHTNESS[w] || COLOURS.includes(w) || feelOf(w) || /^(and|or|but|with)$/.test(w) || values.some((x) => x.t.includes(one(w)) || x.kt.includes(one(w)));
    for (const x of COLOURS.concat(Object.keys(NICK), Object.keys(TONE), Object.keys(SAME), ...Object.values(FEELS).map((f) => f.split(' ')), ...Object.values(MOOD2).map((f) => f.split(' ')), ...values.map((x) => x.t))) if (x.length > 3) vocab.add(x);
    const fix = (w) => { // a typo becomes the one word it is closest to
      if (w.length < 4 || known(w) || /\d/.test(w)) return w;
      const max = w.length > 7 ? 2 : 1; let best = [], top = max + 1;
      for (const x of vocab) if (x[0] === w[0]) { const d = near(w, x, max); if (d < top) { top = d; best = [x]; } else if (d === top && d <= max) best.push(x); }
      const same = new Set(best.map((x) => NICK[x] || one(x))); return best.length && same.size === 1 ? best[0] : w;
    };
    const find = (q) => { // words of a value's name in any order, or a value plus the trait it belongs to
      const all = (list, x) => x.every((w) => list.includes(w)); let hit = values.filter((x) => x.v !== 'none' && all(x.t, q));
      if (!hit.length && q.length > 1) hit = values.filter((x) => x.v !== 'none' && (x.kt.includes(q[q.length - 1]) || (PARTS[NICK[q[q.length - 1]]] || []).includes(x.k)) && all(x.t, q.slice(0, -1)));
      return hit;
    };
    // "dark red" + a part: the values of that part that look like it
    function look(mods, noun) {
      const col = mods.filter((m) => COLOURS.includes(m)).pop(), hue = col && (SHADES[col] || col), light = LIGHTNESS[mods.find((m) => LIGHTNESS[m])], mood = mods.map(feelOf).filter(Boolean);
      const ks = keys.filter((k) => words(k).split(' ').map(one).includes(one(noun))).concat((PARTS[noun] || []).filter((k) => keys.includes(k))).filter((k, i, a) => a.indexOf(k) === i);
      ks.sort((a, b) => (PARTS[noun] || []).indexOf(a) - (PARTS[noun] || []).indexOf(b));
      const lit = (x) => !light || (light === 'dark' ? x.c.l < 0.3 : x.c.l > 0.6);
      for (const k of ks) {
        const here = values.filter((x) => x.k === k && x.v !== 'none'), seen = here.filter((x) => x.c); let hit = [];
        if (hue) { hit = seen.filter((x) => isColour(x.c, hue)); const both = hit.filter(lit); if (both.length) hit = both; if (!hit.length) hit = here.filter((x) => !x.c && (x.t.includes(col) || x.t.includes(hue))); } else if (light) { hit = seen.filter(lit); if (!hit.length) hit = here.filter((x) => !x.c && x.t.some((w) => (light === 'dark' ? /^(black|dark|shadow)$/ : /^(white|light)$/).test(w))); } else if (mood.length && noun !== 'character') hit = here.filter((x) => mood.some((m) => (say[k + ':' + x.v] || '').includes(m)));
        if (hit.length) return { k, hit };
      }
      if (hue && HUES[hue]) for (const k of ks) { // nothing in that colour: the closest one, if there is one that is at all close
        const [a, b] = HUES[hue], mid = ((a + (a < b ? b : b + 360)) / 2) % 360, c = values.filter((x) => x.k === k && x.v !== 'none' && x.c && x.c.c >= 0.09 && x.c.c / x.c.max > 0.2 && apart(x.c.h, mid) <= 34).map((x) => [apart(x.c.h, mid) + (x.c.l < HUES[hue][3] ? 25 : 0) + (x.c.c / x.c.max < 0.45 ? 12 : 0), x]).sort((x, y) => x[0] - y[0])[0];
        if (c) return { k, hit: [c[1]], close: true };
      }
      return null;
    }
    const isMod = (w) => COLOURS.includes(w) || !!LIGHTNESS[w] || !!feelOf(w), tell = (name, hit, close) => { const n = [...new Set(hit.map((x) => words(x.v)))]; return name + (n.length <= 3 && !n.every((x) => name.includes(x)) ? ' (' + (close ? 'closest here: ' : '') + n.join(', ') + ')' : ''); };
    for (const clause of s.split(/[;.!?\n,]+/)) {
      const T = (clause.match(/\d+%?|[a-z']+/g) || []).map(fix); let neg = false, soft = false, q = null;
      const add = (hit, name, close) => {
        const set = hit.map((x) => x.k + ':' + x.v), box = q || B; box[neg ? 'no' : 'want'].push(set); (q ? q.names : B.got).push((neg ? 'no ' : soft && !q ? 'some ' : '') + tell(name, hit, close));
        const ks = new Set(hit.map((x) => x.k)); if (neg || (soft && !q) || ks.size !== 1) return;
        const k = hit[0].k, to = q ? (q.strict = q.strict || {}) : B.strict; (to[k] = to[k] || []).push(hit.map((x) => x.v));
        const need = k === 'scarfColor' ? ['clothing', (v) => /^scarf/.test(v)] : k === 'companionColor' ? ['companion', (v) => v !== 'none'] : null; // a red scarf needs a scarf
        if (need && TRAITS[need[0]] && !to[need[0]]) { const v = values.filter((x) => x.k === need[0] && need[1](x.v)).map((x) => x.v); if (v.length) { to[need[0]] = [v]; box.want.push(v.map((x) => need[0] + ':' + x)); } }
      };
      const colour = (groups, noun) => { // one phrase per colour: "yellow and red backgrounds" shares the batch between them
        for (const m of groups) {
          const r = look(m, noun), name = m.filter((w) => !feelOf(w) || !m.some((x) => COLOURS.includes(x) || LIGHTNESS[x])).join(' ') + (noun === 'character' ? '' : ' ' + (noun === 'eye' ? 'eyes' : noun));
          if (r) add(r.hit, name, r.close); else if (m.some((x) => COLOURS.includes(x))) { if (!neg) B.none.push(name); }
          if (!r || m.some((x) => COLOURS.includes(x) || LIGHTNESS[x])) for (const w of m) { const f = feelOf(w); if (f) mood(f); else if (!r && TONE[w] && !q) tone(w); }
        }
      };
      const mood = (f) => { if (q) q.feel[f] = 1; else (neg ? B.notFeel : B.feel)[f] = 1;
        const v = (TRAITS.vibe || []).find((x) => x.feel === f); // a whole-face look for that feeling: asked for, every piece wears it (two take turns)
        if (v && neg) (q || B).no.push(['vibe:' + v.id]); else if (v && !(soft && !q)) { const to = q ? (q.strict = q.strict || {}) : B.strict; if (!(to.vibe || []).some((x) => x[0] === v.id)) (to.vibe = to.vibe || []).push([v.id]); }
         (q ? q.names : B.got).push((neg ? 'no ' : '') + FEELNAME[f]); };
      const tone = (w) => { const [a, v] = TONE[w], z = neg && a !== 'hues' ? -v : neg ? 4 - v : v; B.tone[a] = z; B.got.push(TONENAME[a + z]); };
      for (let i = 0; i < T.length; i++) {
        const w = T[i];
        if (/^\d+%?$/.test(w)) { q = { n: parseInt(w, 10), feel: {}, want: [], no: [], names: [] }; if (/%/.test(w)) q.pct = Math.min(100, q.n); neg = soft = false; continue; }
        if (NEGATE.has(w)) { neg = true; continue; }
        if (SOFTEN.has(w)) { soft = true; continue; }
        if (/^(but|with|and)$/.test(w)) { if (w !== 'and' || !NEGATE.has(T[i + 1])) neg = false; continue; }
        if (isMod(w)) { // colours, lightness or a feeling, then the part they belong to
          let j = i; const groups = [[]];
          for (; j < T.length; j++) { if (isMod(T[j])) groups[groups.length - 1].push(T[j]); else if (/^(and|or)$/.test(T[j]) && isMod(T[j + 1] || '')) groups.push([]); else if (!/^colou?r(ed|s)?$/.test(T[j])) break; }
          const noun = NICK[T[j]], colourful = groups.every((m) => m.some((x) => COLOURS.includes(x) || LIGHTNESS[x])), hue = groups.some((m) => m.some((x) => COLOURS.includes(x)));
          const value = noun && !hue ? find(T.slice(i, j + 1).map(one)) : [];
          if (noun && !value.length && (noun !== 'character' || (colourful && (hue || q)))) { if (colourful || (groups.length === 1 && look(groups[0], noun))) { colour(groups, noun); i = j; continue; } }
        }
        if (NICK[w] && NICK[w] !== 'character') { // the other way round: "backgrounds yellow", "eyes are red"
          let j = i + 1; while (/^(is|are|in|be|should|all|must|to|colou?rs?)$/.test(T[j] || '')) j++;
          const groups = [[]]; let e = j; for (; e < T.length; e++) { if (COLOURS.includes(T[e]) || LIGHTNESS[T[e]]) groups[groups.length - 1].push(T[e]); else if (/^(and|or)$/.test(T[e]) && COLOURS.includes(T[e + 1])) groups.push([]); else break; }
          if (groups[0].length && !NICK[T[e]] && !find([one(T[e] || '-')]).length) { colour(groups, NICK[w]); i = e - 1; continue; }
        }
        let hit = null, len = 0;
        for (let n = 3; n && !hit; n--) if (i + n <= T.length) {
          const m = T.slice(i, i + n).map((x) => one(SAME[x] || x)); if (n > 1 && T.slice(i, i + n).some((x) => /^(and|or|with|but)$|^\d/.test(x))) continue;
          const f = n === 1 && (feelOf(w) || TONE[w] || LIGHTNESS[w] || COLOURS.includes(w) || FILLER.has(w) || FILL2.has(w) || NICK[w] === 'background' || NICK[w] === 'character' || (B.open && NICK[w])) ? [] : find(m); if (f.length) { hit = f; len = n; }
        }
        if (hit) { add(hit, T.slice(i, i + len).join(' ')); i += len - 1; continue; }
        if (feelOf(w)) { mood(feelOf(w)); continue; }
        if (TONE[w] && !q) { tone(w); continue; }
        if (COLOURS.includes(w)) { // a colour on its own: anything in that colour
          const c = SHADES[w] || w, any = values.filter((x) => x.v !== 'none' && (x.c ? isColour(x.c, c) : x.t.includes(w))); if (any.length) { const was = soft; soft = false; const set = any.map((x) => x.k + ':' + x.v); (q || B)[neg ? 'no' : 'want'].push(set); (q ? q.names : B.got).push((neg ? 'no ' : '') + w); soft = was; } else if (!neg) B.none.push(w); continue;
        }
        if (neg) { const key = keys.find((k) => (words(k).split(' ').map(one).includes(one(w)) || (PARTS[NICK[w]] || []).includes(k)) && TRAITS[k].some((v) => v.id === 'none')); if (key) { (q || B).want.push([key + ':none']); const to = q ? (q.strict = q.strict || {}) : B.strict; (to[key] = to[key] || []).push(['none']); (q ? q.names : B.got).push('no ' + w); continue; } }
        if (w.length > 1 && !FILLER.has(w) && !FILL2.has(w) && !(B.open && NICK[w])) B.lost.push(w);
      }
      if (q) { if (q.names.length) { B.quotas.push(q); B.got.push(q.n + (q.pct ? '%' : '') + ' ' + q.names.join(' ')); } else B.lost.push(q.n + (q.pct ? '%' : '')); }
    }
    if (B.open) B.got.unshift('my own pick, thinking longer over each piece');
    if (B.chain) chainColours(B, TRAITS, g);
    B.got = [...new Set(B.got)]; B.lost = [...new Set(B.lost)]; B.none = [...new Set(B.none)];
    return B;
  }

  // ---- memory: { v, b: the brief, w: { 'trait:value': -1..1 }, i: { idea: -1..1 }, n: how many ratings }
  function cleanMemory(m) {
    if (!m || typeof m !== 'object') return null;
    const nums = (o, ok) => { const out = {}; for (const k of Object.keys(o || {}).slice(0, 500)) { const v = Math.round(+o[k] * 100) / 100; if (ok(k) && Number.isFinite(v) && v) out[k] = Math.max(-1, Math.min(1, v)); } return out; };
    return { v: m.v === 2 || m.v === 3 ? m.v : 4, b: String(m.b || '').slice(0, 200), w: nums(m.w, (k) => /^\w+:\w+$/.test(k)), i: nums(m.i, (k) => IDEAS.some((x) => x.name === k)), n: Math.max(0, Math.floor(+m.n) || 0) };
  }
  // ratings: [{ t: traits, i: idea, v: 1 | -1 }]. A trait counts by how much better or worse it does than the rest.
  function learn(list) {
    const up = list.filter((x) => x.v > 0).length, n = list.length, b = Math.max(0.3, Math.min(0.7, (up + 2) / (n + 4))), sure = n / (n + 8);
    const c = {}, d = {}, add = (o, k, v) => { const e = o[k] || (o[k] = [0, 0]); e[v > 0 ? 0 : 1]++; };
    for (const x of list) { for (const k of Object.keys(x.t)) add(c, k + ':' + x.t[k], x.v); if (x.i) add(d, x.i, x.v); }
    const grade = (o) => { const out = {}; for (const k of Object.keys(o)) { const [y, z] = o[k], w = Math.round(((y + 2 * b) / (y + z + 2) - b) * 1.6 * sure * 100) / 100; if (Math.abs(w) >= 0.02) out[k] = w; } return out; };
    return { w: grade(c), i: grade(d), n, seen: c };
  }

  // one batch's worth of thinking
  function begin(o, mem) {
    const P = profile(o.gen, o.traits), r = stream(o.seed + o.gen * 104729), keys = Object.keys(P.say);
    const pull = r(); let temp = pull < 0.36 ? -1 : pull < 0.68 ? 1 : 0;
    let pool = IDEAS.map((x) => [r() + (x.temp && x.temp === temp ? 0.25 : 0), x]).sort((a, b) => b[0] - a[0]).map((x) => x[1]).slice(0, 7);
    let tries = o.count <= 60 ? 260 : o.count <= 250 ? 120 : o.count <= 1000 ? 45 : o.count <= 5000 ? 24 : 12;
    const used = new Set(), chosen = {}, seen = {}, recent = [], ideasDone = {};
    let sketches = 0, made = 0, into = null, avoid = null, idea = null, left = 0, wasOdd = false;
    // the brief bends the ideas it may choose from
    const B = mem && mem.b ? (mem.v === 2 ? readBrief(mem.b, o.traits) : readSmart(mem.b, o.traits, o.gen, mem.v)) : null, W = (mem && mem.w) || {}, asked = new Set(), slots = {}, recs = [];
    const LOUD = (f) => (f.n ? { loud: 0.7, stars: 4 } : f.f ? { loud: 0.5, stars: 2 } : f.e || f.p ? { loud: 0.4, stars: 2 } : { loud: 0.15, stars: 1 });
    const darkest = (part) => P.parts.filter((p) => p[2] === part).some((p) => (o.traits[p[0]] || []).some((v) => { const c = !v.retired && P.hue[p[0]][v.id]; return c && c.l < 0.3; }));
    let darkOn = P.parts.find((p) => p[2] === (darkest('ground') ? 'ground' : 'main'));
    if (B && B.open) tries = Math.round(tries * (o.count <= 5000 ? 2 : 1.5));   // left to itself, it looks at more before it settles
    if (B && B.smart) {
      for (const q of B.quotas) if (q.pct) q.n = Math.max(1, Math.round(o.count * q.pct / 100));
      if (B.tone.dark > 0 && darkOn && !darkest(darkOn[2])) darkOn = null;   // nothing here can get darker
      if (B.tone.dark && darkOn && B.strict[darkOn[0]]) { // "yellow backgrounds, dark": the background is spoken for, so the character goes dark
        const names = B.tone.dark > 0 ? /(^|_)(black|shadow)(_|$)/ : /(^|_)white(_|$)/, dark = [];
        darkOn = darkOn[2] === 'ground' && darkest('main') ? P.parts.find((p) => p[2] === 'main') : null;
        if (!darkOn) for (const k of Object.keys(P.say)) if (!B.strict[k] && !P.hue[k]) for (const v of o.traits[k] || []) if (!v.retired && names.test(v.id)) dark.push(k + ':' + v.id);
        if (dark.length) B.want.push(dark);
      }
    }
    if (B) {
      const f = Object.keys(B.feel), bend = (x) => {
        const want = {}; for (const c of FEEL) { const v = Math.max((x.want[c] || 0) * (f.length ? 0.5 : 1), B.feel[c] ? 1 : 0); if (v) want[c] = v; }
        return Object.assign({}, x, { want }, f.length ? LOUD(B.feel) : {}, B.tone.temp ? { temp: B.tone.temp } : {}, B.tone.hues !== undefined ? { hues: B.tone.hues } : {}, B.tone.dark ? { dark: 0 } : {});
      };
      const near = (x) => { let a = 0; for (const c of FEEL) a += (B.feel[c] ? 1 : -0.4) * (x.want[c] || 0); return a; };
      if (f.length) pool = IDEAS.map((x, i) => [near(x), i, x]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 5).map((x) => x[2]);
      if (B.tone.temp) temp = B.tone.temp;
      pool = pool.map(bend);
      for (const s of B.want) for (const kv of s) asked.add(kv);
      // "5 loud ones": spread through the batch
      const rb = stream(o.seed * 3 + o.gen), jobs = [];
      for (const q of B.quotas) { for (const s of q.want) for (const kv of s) asked.add(kv); for (let i = 0; i < q.n && jobs.length < o.count; i++) jobs.push([rb(), q]); }
      jobs.sort((a, b) => a[0] - b[0]);
      jobs.forEach(([, q], j) => { let at = Math.floor((j + rb()) * o.count / jobs.length); if (B.smart) while (slots[at]) at = (at + 1) % o.count; slots[at] = q; q.at = []; });
      for (const q of B.quotas) if (Object.keys(q.feel).length) q.idea = Object.assign({ name: 'your brief: ' + q.names.join(' '), want: Object.assign({}, q.feel), hues: 2 }, LOUD(q.feel));
    }
    // what the brief fixes for piece number at: held like a trait lock while it sketches, so every rule of the generator
    // still applies. Two colours for one part take turns. The user's own locks win.
    const vibes = (k) => new Set((o.traits[k] || []).filter((v) => !v.retired && v.vibe).map((v) => v.vibe));
    function holds(at, q) {
      if (!B || !B.smart) return null;
      const out = {}, put = (st) => { for (const k of Object.keys(st || {})) out[k] = st[k][at % st[k].length]; }; put(B.strict); put(q && q.strict);
      if (o.traits.vibe && !out.vibe && !Object.keys(B.feel).length && !(q && Object.keys(q.feel).length)) for (const k of Object.keys(out)) if (vibes(k).size > 1) { const w = new Set(o.traits[k].filter((v) => out[k].includes(v.id)).map((v) => v.vibe || '')); if (w.size === 1 && !w.has('')) { out.vibe = [...w]; break; } }
      return Object.keys(out).length ? out : null;
    }
    const held = (draw, hold) => (!hold || typeof locks === 'undefined' ? draw : (k) => {
      const was = {}; for (const x of Object.keys(hold)) if (locks[x] && !locks[x].length) { was[x] = locks[x]; locks[x] = hold[x]; }
      try { return draw(k); } finally { for (const x of Object.keys(was)) locks[x] = was[x]; }
    });
    const has = (t, set) => set.some((kv) => { const i = kv.indexOf(':'); return t[kv.slice(0, i)] === kv.slice(i + 1); });
    const liking = (t) => { let s = 0, n = 0; for (const k of Object.keys(t)) { s += W[k + ':' + t[k]] || 0; n++; } return n ? 4 * s / Math.sqrt(n) : 0; };
    function obey(t, q) {
      if (!B) return 0;
      let s = 0;
      for (const x of B.want) if (has(t, x)) s += 1.5;
      for (const x of B.no) if (has(t, x)) s -= 6;
      for (const c of Object.keys(B.notFeel)) for (const k of keys) { const v = P.say[k][t[k]]; if (v && v.loud && v.feel.includes(c)) s -= 0.5 * v.loud; }
      for (const z of B.quotas) { for (const x of z.want) if (has(t, x)) s += z === q ? 8 : B.want.some((y) => y.some((kv) => x.includes(kv))) ? 0 : -5; if (z === q) for (const x of z.no) if (has(t, x)) s -= 8; }
      if (B.tone.dark && darkOn) { const c = P.hue[darkOn[0]][t[darkOn[0]]]; if (c) s += (B.tone.dark > 0 ? c.l < 0.3 : c.l > 0.6) ? 1.5 : -1.5; }
      return s;
    }
    const note = (t) => { sketches++; for (const k of Object.keys(t)) { const c = seen[k] || (seen[k] = {}); c[t[k]] = (c[t[k]] || 0) + 1; } };
    const share = (k, v) => ((seen[k] && seen[k][v]) || 0) / sketches;
    // likes and dislikes come from what this batch can actually draw (locks and tier included)
    function settle() {
      const all = [];
      for (const k of keys) for (const v of Object.keys(seen[k] || {})) if (v !== 'none' && k !== 'vibe' && P.say[k][v] && !asked.has(k + ':' + v)) all.push({ k, v, s: share(k, v), loud: P.say[k][v].loud });
      const take = (test, n, not) => { const c = all.filter((x) => test(x) && !not.some((y) => y.k === x.k)).map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), out = []; for (const x of c) if (out.length < n && !out.some((y) => y.k === x.k)) out.push(x); return out; };
      into = take((x) => x.loud >= 1 && x.s >= 0.03 && x.s < 0.4, 2, []);
      avoid = take((x) => x.s >= 0.05 && x.s < 0.4, 2, into);
    }
    // it stays with an idea for a few pieces, then drops it. Of the few it fancies next, it takes the one its sketches can
    // actually carry: some ideas don't suit some collections, or some locks
    function nextIdea(list) {
      const c = pool.filter((x) => x !== idea).map((x) => [r() - (ideasDone[x.name] || 0) * 0.6 + (mem ? 0.8 * (mem.i[x.name] || 0) : 0), x]).sort((a, b) => b[0] - a[0]);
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
        const over = have + 1 - (fair * (liked || W[k + ':' + t[k]] > 0.12 ? 2.2 : 1.5) + 1.6); if (over > 0 && !asked.has(k + ':' + t[k])) s -= 0.7 * over;
      }
      return round(s);
    }
    return {
      // draw(k): the generator's k-th sketch for this piece, or null. Returns the one it keeps.
      pick(draw, ones) {
        const list = [], q = slots[made], hold = holds(made, q), n = q && q.want.length && !(q.strict && Object.keys(q.strict).length >= q.want.length) ? Math.max(tries, 500) : ones ? Math.max(40, tries) : tries, at = made; draw = held(draw, hold);
        for (let k = 0; k < (q ? 900 : 400) && list.length < n; k++) { const p = draw(k); if (!into || k < 40) note(p.traits); const id = JSON.stringify(p.traits); if (used.has(id)) { if (k > 60 && !list.length) continue; continue; } list.push([p, id]); }
        if (!into) settle();
        if (!list.length) { if (!idea) idea = pool[0]; const p = draw(0); p.mindIdea = idea.name; p.mindRepeat = true; made++; return p; }
        if (q && q.idea) { if (!idea) idea = pool[0]; } else { if (left <= 0) nextIdea(list); left--; }
        const mine = (q && q.idea) || idea;
        const slip = r() < 0.06, odd = slip && made > 2 && !wasOdd && !q; wasOdd = odd;
        let best = null, top = -Infinity;
        for (const [p, id] of list) { const s = judge(p.traits, mine, odd) + (mem ? round(liking(p.traits) + obey(p.traits, q)) : 0); if (s > top) { top = s; best = [p, id]; } }
        const p = best[0]; used.add(best[1]); made++;
        for (const k of Object.keys(p.traits)) { const c = chosen[k] || (chosen[k] = {}); c[p.traits[k]] = (c[p.traits[k]] || 0) + 1; }
        recent.unshift(p.traits); if (recent.length > 6) recent.pop();
        p.mindIdea = odd ? 'a mistake it decided to keep' : mine.name;
        if (mem && o.count <= 2000) recs.push({ draw, p, id: best[1], idea: mine, odd, q, at });
        return p;
      },
      // the second look: with the whole batch in front of it, redo the weakest few if it can do clearly better
      review(pieces) {
        const n = recs.length, redone = []; if (!mem || n < 4) return { looked: 0, redone };
        const heavy = (k, v) => { const s = P.say[k] && P.say[k][v]; return s && s.loud ? 1 + s.loud : 0.5; };
        const alike = (a, b) => { let s = 0, w = 0; for (const k of Object.keys(a)) { const x = Math.max(heavy(k, a[k]), heavy(k, b[k])); w += x; if (a[k] === b[k]) s += x; } return s / w; };
        const twin = (t, skip) => { let top = 0, who = 0; if (n <= 400) for (let i = 0; i < n; i++) if (i !== skip) { const s = alike(t, recs[i].p.traits); if (s > top) { top = s; who = i; } } return { top, who }; };
        const look = (t, x, i) => { const z = twin(t, i), a = { idea: judge(t, x.idea, false, true), taste: liking(t), brief: obey(t, x.q), twin: -5 * Math.max(0, z.top - 0.5), who: z.who }; a.sum = round(a.idea + a.taste + a.brief + a.twin); return a; };
        recent.length = 0;
        const all = recs.map((x, i) => [x.odd ? Infinity : look(x.p.traits, x, i).sum, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        for (const [s0, i] of all.slice(0, Math.max(1, Math.min(B && B.open ? 16 : 8, Math.round(n * (B && B.open ? 0.2 : 0.1)))))) {
          if (s0 === Infinity) continue;
          const x = recs[i], old = x.p.traits, was = look(old, x, i);
          for (const k of Object.keys(old)) chosen[k][old[k]]--;
          made--;
          const extra = (t) => judge(t, x.idea, false) - judge(t, x.idea, false, true), wasAll = was.sum + extra(old);
          let best = null, top = wasAll + 0.6;
          for (let k = 1000; k < 1160; k++) { const p = x.draw(k), id = JSON.stringify(p.traits); if (used.has(id)) continue; const a = look(p.traits, x, i), s = a.sum + extra(p.traits); if (s > top) { top = s; best = [p, id, a]; } }
          made++;
          if (best) {
            const [p, id, a] = best, gain = [['brief', 'missed your brief'], ['taste', 'not your taste'], ['twin', 'too close to #' + (was.who + 1)], ['idea', 'did not carry its idea']].map(([k, why]) => [a[k] - was[k], why]).sort((u, v) => v[0] - u[0])[0];
            p.mindIdea = x.p.mindIdea; p.mindRedo = gain[0] > 0.1 ? gain[1] : 'used a trait too often';
            used.delete(x.id); used.add(id); x.p = p; x.id = id; pieces[x.at] = p; redone.push({ i: x.at + 1, why: p.mindRedo });
          }
          for (const k of Object.keys(x.p.traits)) { const c = chosen[k] || (chosen[k] = {}); c[x.p.traits[k]] = (c[x.p.traits[k]] || 0) + 1; }
        }
        redone.sort((a, b) => a.i - b.i);
        return { looked: n, redone };
      },
      // how the brief went, counted on the finished pieces
      brief(pieces) {
        if (!B) return null;
        const short = [];
        for (const x of B.quotas) if (x.want.length) { const n = pieces.filter((p) => x.want.every((s) => has(p.traits, s))).length; if (n < x.n) short.push(x.n + ' ' + x.names.join(' ') + ' (got ' + n + ')'); }
        for (const k of Object.keys(B.strict || {})) { const all = [].concat(...B.strict[k]), free = pieces.filter((p, i) => !(recs[i] && recs[i].q && recs[i].q.strict && recs[i].q.strict[k])), n = free.filter((p) => all.includes(p.traits[k])).length; if (n < free.length) short.push(all.map(words).slice(0, 4).join(' / ') + ' ' + words(k) + ' on every piece (got ' + n + ' of ' + free.length + ')'); }
        for (const x of B.want) if (!(B.strict && B.strict[x[0].split(':')[0]]) && !pieces.some((p) => has(p.traits, x))) short.push(words(x[0].split(':')[1]));
        if (B.tone.dark && darkOn && !pieces.some((p) => { const c = P.hue[darkOn[0]][p.traits[darkOn[0]]]; return c && (B.tone.dark > 0 ? c.l < 0.3 : c.l > 0.6); })) short.push(B.tone.dark > 0 ? 'dark' : 'light');
        const marked = B.quotas.length ? recs.filter((x) => x.q && !x.q.quiet).map((x) => x.at + 1) : [];
        return { got: B.got, lost: B.lost, none: B.none || [], short, marked };
      },
      // for the seed hunt: how good is this batch as a whole
      grade() {
        const heavy = (k, v) => { const s = P.say[k] && P.say[k][v]; return s && s.loud ? 1 + s.loud : 0.5; };
        let idea = 0, taste = 0, near = 0; const each = [];
        for (const x of recs) {
          const t = x.p.traits, a = judge(t, x.idea, false, true), b = liking(t) + obey(t, x.q); idea += a; taste += b; each.push([a + liking(t), x.p]);
          let top = 0; for (const y of recs) if (y !== x) { let s = 0, w = 0; for (const k of Object.keys(t)) { const z = Math.max(heavy(k, t[k]), heavy(k, y.p.traits[k])); w += z; if (t[k] === y.p.traits[k]) s += z; } if (s / w > top) top = s / w; } near += top;
        }
        const n = recs.length || 1; each.sort((a, b) => b[0] - a[0]);
        return { idea: idea / n, taste: taste / n, vary: -5 * near / n, best: each.slice(0, 4).map((x) => x[1]) };
      },
      mood() {
        const say = (x) => { const v = words(x.v), k = words(x.k); return k.split(' ').some((w) => v.includes(w)) ? v : v + ' ' + k; }, a = [];
        if (temp) a.push(temp > 0 ? 'warm colours' : 'cold colours');
        for (const x of into || []) a.push(say(x));
        return (a.length ? 'Into ' + a.join(', ') + '.' : '') + ((avoid || []).length ? ' Staying away from ' + avoid.map(say).join(' and ') + '.' : '');
      }
    };
  }

  // ---- page side: the switch, the brief, ratings, the report, the seed hunt, and what favorites and downloads need to know
  let on = true, pack = 2, now = null, wasOn = false, memory = null, fixed = null, report = null, page = null;
  const $ = (id) => document.getElementById(id), KEY = 'artgen-mind-ratings-' + (gen || 'x');
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  try { on = localStorage.getItem('artgen-mind') !== '0'; } catch (e) {}
  // ratings live in this browser, one list per collection
  function ratings() { try { const a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a.filter((x) => x && x.t && typeof x.t === 'object' && (x.v === 1 || x.v === -1)) : []; } catch (e) { return []; } }
  function keepRatings(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(-400))); return true; } catch (e) { return false; } }
  const briefText = () => ($('mind-brief') ? $('mind-brief').value.trim() : '');
  const live = () => { const l = learn(ratings()); return cleanMemory({ b: briefText(), w: l.w, i: l.i, n: l.n }); };
  // a favorite or a download code brings its own memory: used for its seed until the brief or the ratings change
  const memoryFor = (seed) => (fixed && (fixed.seed === null || fixed.seed === seed) ? fixed.memory : live());
  // which set of traits a batch was made with: 1 is everything saved before Oddlings had evil and scary faces
  const packFor = (seed) => (fixed && (fixed.seed === null || fixed.seed === seed) ? fixed.pack : 2);
  const encode = (m) => 'mind-' + btoa(unescape(encodeURIComponent(JSON.stringify(m)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  function decode(t) { const m = /^mind-([\w-]+)$/.exec(t); if (!m) return undefined; try { const x = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))))); if (x === null) return { m: null, pack: 1 }; const c = cleanMemory(x); return c ? { m: c, pack: x.pack === 2 ? 2 : 1 } : undefined; } catch (e) { return undefined; } }

  function learned() {
    const l = learn(ratings()); if (!l.n) return 'Tap a character, then “more like this” or “less like this”, and it learns your taste.';
    const named = Object.keys(l.w).filter((k) => l.seen[k][0] + l.seen[k][1] >= 2 && !/:(none|vibe)$/.test(k)).map((k) => { const i = k.indexOf(':'); return [l.w[k], sayTrait(k.slice(0, i), k.slice(i + 1)), k]; }).sort((a, b) => b[0] - a[0] || (a[2] < b[2] ? -1 : 1));
    const yes = named.filter((x) => x[0] >= 0.06).slice(0, 3).map((x) => x[1]), no = named.filter((x) => x[0] <= -0.06).slice(-3).reverse().map((x) => x[1]);
    return 'Learned from ' + plural(l.n, 'rating') + (yes.length || no.length ? '. ' + (yes.length ? 'You like ' + yes.join(', ') + '. ' : '') + (no.length ? 'Not ' + no.join(', ') + '.' : '') : '. Rate a few more and it will start to lean your way.');
  }
  function sayTrait(k, v) { const a = words(v), b = words(k); return b.split(' ').some((w) => a.includes(w)) ? a : a + ' ' + b; }
  function paint() {
    const b = $('mind-toggle'); if (!b) return;
    b.textContent = 'mind: ' + (on ? 'on' : 'off'); b.classList.toggle('active', on); b.setAttribute('aria-pressed', on);
    const box = $('mind-box'); if (!box) return;
    box.style.display = on ? '' : 'none';
    $('mind-note').textContent = wasOn && now ? now.mood() : '';
    $('mind-learned').textContent = learned(); $('mind-forget').style.display = ratings().length ? '' : 'none';
    const lines = [];
    if (wasOn && report) {
      const x = report.brief;
      if (x) {
        if (x.got.length) lines.push('Your brief: ' + x.got.join(', ') + '.' + (x.marked.length ? ' Special ones: ' + x.marked.slice(0, 12).map((n) => '#' + n).join(', ') + (x.marked.length > 12 ? '…' : '') + '.' : ''));
        if (x.none.length) lines.push('This collection has no ' + x.none.join(', ') + '.');
        if (x.short.length) lines.push('Could not fully do: ' + x.short.join(', ') + '.');
        if (x.lost.length) lines.push('Did not understand: ' + x.lost.join(', ') + '.');
      }
      if (report.looked) lines.push(report.redone.length ? 'Looked the batch over and redid ' + report.redone.length + ': ' + report.redone.map((y) => '#' + y.i + ' (' + y.why + ')').join(', ') + '.' : 'Looked the batch over and kept all of it.');
    }
    $('mind-report').innerHTML = lines.map((t) => '<div>' + esc(t) + '</div>').join('');
  }
  function set(v, f) {
    on = !!v; try { localStorage.setItem('artgen-mind', on ? '1' : '0'); } catch (e) {}
    if (f) { fixed = { seed: f.seed, memory: cleanMemory(f.memory), pack: f.pack === 2 ? 2 : 1 }; if ($('mind-brief')) $('mind-brief').value = fixed.memory ? fixed.memory.b : ''; }
    paint();
  }
  // "100 pieces, 3 1/1" in the brief fill the page's own boxes
  function applyBrief() {
    const box = $('mind-brief'), t = box.value.trim(), m = decode(t);
    if (m !== undefined) { fixed = { seed: null, memory: m.m, pack: m.pack }; box.value = m.m ? m.m.b : ''; showToast('Mind code loaded. Set its seed and press Generate'); return; }
    if (/^mind-/.test(t)) { showToast('That mind code is damaged'); return; }
    fixed = null; if (!page || !t) return;
    const B = readSmart(t, page.traits, +gen), put = (id, n) => { $(id).value = formatWithCommas(n); };
    if (B.count) put('count-input', B.count);
    if (B.ones !== null) put('oneofone-input', B.ones);
  }

  // ---- ratings, in the viewer
  const sameTraits = (a, b) => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every((x) => a[x] === b[x]); };
  function paintRate(p) {
    const was = ratings().find((x) => sameTraits(x.t, p.traits));
    for (const v of [1, -1]) { const b = $(v > 0 ? 'mind-more' : 'mind-less'), sel = !!was && was.v === v; b.classList.toggle('btn-acid', sel); b.classList.toggle('btn-ghost', !sel); b.setAttribute('aria-pressed', sel); b.textContent = (sel ? '✓ ' : '') + (v > 0 ? 'More like this' : 'Less like this'); }
  }
  function rate(v) {
    const i = lbIdx, p = currentPieces[i]; if (!p) return;
    let a = ratings(); const was = a.find((x) => sameTraits(x.t, p.traits));
    a = a.filter((x) => x !== was); const undo = was && was.v === v;
    if (!undo) a.push({ t: Object.assign({}, p.traits), i: IDEAS.some((x) => x.name === p.mindIdea) ? p.mindIdea : '', v });
    const ok = keepRatings(a); fixed = null; paintRate(p); paint();
    showToast(!ok ? 'This browser would not save the rating' : undo ? 'Rating removed' : (v > 0 ? 'More like this' : 'Less like this') + '. The next batch will use it');
    if (ok && !undo) setTimeout(() => { if ($('lightbox').classList.contains('open') && lbIdx === i && currentPieces[i] === p && currentPieces[i + 1]) openLightbox(i + 1); }, 320); // on to the next, so a batch can be rated quickly
  }

  // ---- the seed hunt
  let hunt = null, huntBox = null, best = [], tried = 0, stats = null;
  const breathe = () => new Promise((go) => { if (!document.hidden) return setTimeout(go, 0); const c = new MessageChannel(); c.port1.onmessage = () => go(); c.port2.postMessage(0); }); // hidden tabs slow timers down
  async function runHunt(goal) {
    const me = hunt = {}, n = Math.max(4, Math.min(24, parseFormattedInt($('count-input').value) || 24)), ones = Math.min(n, parseFormattedInt($('oneofone-input').value) || 0);
    const mem = live(), set0 = { supply: n, ones, tier: currentTier, locks: JSON.parse(JSON.stringify(locks)) }, sig = JSON.stringify([set0, mem]);
    if (!stats || stats.sig !== sig) { best = []; tried = 0; stats = { sig, idea: [], taste: [], vary: [] }; }
    const end = tried + goal; drawHunt();
    let t0 = performance.now();
    while (tried < end && hunt === me) {
      const seed = Math.floor(Math.random() * 100000); if (best.some((x) => x.seed === seed)) continue;
      const m = begin({ gen: +gen, seed, count: n, traits: page.traits }, mem), pieces = [];
      for (let i = 1; i <= n; i++) {
        pieces.push(m.pick((k) => { const was = pack; pack = 2; try { return page.sketch(i, seed, i <= ones, k); } finally { pack = was; } }, i <= ones));
        if (performance.now() - t0 > 28) { await breathe(); if (hunt !== me) return; t0 = performance.now(); }
      }
      m.review(pieces); const g = m.grade(); tried++;
      for (const k of ['idea', 'taste', 'vary']) stats[k].push(g[k]);
      const score = g.idea + g.taste + g.vary;
      if (best.length < 6 || score > best[best.length - 1].score) {
        best.push(Object.assign({ seed, score, g, memory: mem, mind: true, pack: 2, mood: m.mood(), art: g.best.map((p) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(page.art(p))) }, set0));
        best.sort((a, b) => b.score - a.score); best.length = Math.min(6, best.length); drawHunt();
      } else huntCount();
      await breathe(); if (hunt !== me) return; t0 = performance.now();
    }
    if (hunt === me) hunt = null; drawHunt();
  }
  function why(x) { // what this seed does better than the others it went through
    const z = ['idea', 'taste', 'vary'].map((k) => { const a = stats[k], m = a.reduce((s, v) => s + v, 0) / a.length, d = Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / a.length); return [d > 0.001 ? (x.g[k] - m) / d : -9, { idea: 'Strong ideas', taste: x.memory.b ? 'Closest to your brief and taste' : 'Closest to your taste', vary: 'Most varied' }[k]]; }).sort((a, b) => b[0] - a[0]);
    return z[0][1];
  }
  function huntCount() { if (huntBox) huntBox.querySelector('.phase').textContent = hunt ? 'Looked through ' + plural(tried, 'seed') + '. Best ones so far:' : tried ? 'Done. The best of ' + plural(tried, 'seed') + ':' : ''; }
  function drawHunt() {
    if (!huntBox) return; huntCount();
    huntBox.querySelector('.hunt-list').innerHTML = best.map((x) => '<li><div class="pics">' + x.art.map((a) => '<img alt="" src="' + esc(a) + '">').join('') + '</div><div class="what"><b>' + x.seed.toLocaleString('en-US') + '</b><span>' + esc(why(x) + '. ' + x.mood) + '</span></div><div class="do"><button data-open="' + x.seed + '">Open</button><button data-keep="' + x.seed + '">' + (HubSeeds.has(x.seed) ? '★ Saved' : '☆ Save') + '</button></div></li>').join('');
    huntBox.querySelector('.go').textContent = hunt ? 'Stop' : 'Look at 100 more';
  }
  function openHunt() {
    if (!page) return;
    if (!huntBox) {
      HubExport.styles(); huntBox = document.createElement('div'); huntBox.className = 'hub-dl'; huntBox.id = 'hunt-panel';
      huntBox.setAttribute('role', 'dialog'); huntBox.setAttribute('aria-modal', 'true'); huntBox.setAttribute('aria-label', 'Seed hunt');
      huntBox.innerHTML = '<div class="card"><h3>Seed hunt</h3><div class="phase" aria-live="off"></div><div class="row"><button class="go">Stop</button><button class="close">Close</button></div><ul class="hunt-list"></ul></div>';
      document.body.appendChild(huntBox);
      huntBox.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (e.target === huntBox || (b && b.classList.contains('close'))) return closeHunt(); if (!b) return;
        const x = best.find((y) => y.seed === +(b.dataset.open || b.dataset.keep));
        if (b.classList.contains('go')) { if (hunt) { hunt = null; drawHunt(); } else runHunt(100); }
        else if (b.dataset.open && x) { closeHunt(); HubSeeds.open(x); }
        else if (x) { HubSeeds.toggle(x); drawHunt(); }
      });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && huntBox.classList.contains('open')) closeHunt(); });
    }
    if (document.activeElement === $('mind-brief')) $('mind-brief').blur();
    huntBox.classList.add('open'); huntBox.querySelector('.close').focus(); runHunt(100);
  }
  function closeHunt() { hunt = null; huntBox.classList.remove('open'); $('mind-hunt').focus(); }

  function mount() {
    const a = $('animate-toggle'); if (!a || $('mind-toggle')) return;
    const st = document.createElement('style');
    st.textContent = `#mind-toggle { font-size:11px; letter-spacing:.1em; text-transform:uppercase; font-weight:700; padding:10px 18px; line-height:normal; }
#mind-box { margin:16px auto 0; max-width:680px; text-align:center; color:var(--mid); font-size:12px; line-height:1.5; overflow-wrap:anywhere; }
#mind-box > div { margin-top:8px; text-wrap:balance; }
#mind-box .ask { display:flex; gap:8px; }
#mind-brief { flex:1; min-width:0; height:40px; box-sizing:border-box; background:var(--panel); border:1px solid var(--border); color:var(--white); font-family:'Space Mono',monospace; font-size:12px; padding:0 12px; outline:none; border-radius:0; }
#mind-brief:focus { border-color:var(--acid); }
#mind-brief::placeholder { color:var(--mid); opacity:1; }
#mind-hunt { height:40px; padding:0 14px; white-space:nowrap; font-size:11px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; }
#mind-forget { background:none; border:0; padding:4px 6px; font:inherit; color:var(--mid); text-decoration:underline; cursor:pointer; }
.hunt-list { list-style:none; margin:6px 0 0 !important; padding:0 !important; }
#hunt-panel .row { position:sticky; top:-18px; z-index:1; background:var(--panel); padding:8px 0; justify-content:flex-start; }
.hunt-list li { display:grid; grid-template-columns:1fr auto; gap:8px 12px; align-items:center; padding:12px 0; border-bottom:1px solid var(--border); }
.hunt-list .pics { grid-column:1/-1; display:grid; grid-template-columns:repeat(4,1fr); gap:6px; }
.hunt-list img { width:100%; aspect-ratio:1; object-fit:contain; display:block; background:var(--bg); }
.hunt-list b { display:block; font-size:14px; color:var(--white); }
.hunt-list span { color:var(--mid); font-size:11px; }
.hunt-list .do { display:flex; flex-direction:column; gap:6px; }
@media (hover:none) and (pointer:coarse) { .run-row #mind-toggle { grid-column:1/-1; grid-row:4; } .run-row #reset-btn, .run-row #csv-btn { grid-row:5 !important; } .run-row #download-batch-btn { grid-row:6 !important; }
  #mind-box .ask { flex-direction:column; } #mind-brief { flex:none; width:100%; height:48px; text-align:center; } #mind-hunt { height:48px; justify-content:center; } #mind-forget { padding:10px; } }
@media (hover:hover), (pointer:fine) { .run-row #mind-toggle { order:6; } }
@media (hover:hover), (pointer:fine) { .run-row { gap:7px !important; padding-left:8px !important; padding-right:8px !important; } .run-row .btn, .run-row #mind-toggle, .run-row #animate-toggle { padding:10px 8px !important; letter-spacing:.02em !important; } }`;
    document.head.appendChild(st);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.id = 'mind-toggle';
    b.title = 'On: the hub chooses each trait combination itself, with its own taste for every seed. Off: every trait is a separate random draw.';
    a.before(b);
    const m = document.createElement('div'); m.id = 'mind-box';
    m.innerHTML = '<div class="ask"><input type="text" id="mind-brief" maxlength="4000" autocomplete="off" aria-label="Tell the mind what you want" placeholder="Tell it what you want: yellow backgrounds, evil look, 5 loud ones"><button type="button" class="chip" id="mind-hunt" title="It goes through seeds by itself and brings back the best ones">hunt for seeds</button></div>'
      + '<div id="mind-note" aria-live="polite"></div><div id="mind-report"></div><div><span id="mind-learned"></span> <button type="button" id="mind-forget">Forget it all</button></div>';
    const s = document.querySelector('.status-row'); if (s) s.before(m);
    b.addEventListener('click', () => { set(!on); $('generate-btn').click(); });
    $('mind-brief').addEventListener('change', applyBrief);
    $('mind-brief').addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); $('mind-brief').blur(); $('generate-btn').click(); }); // leaving the box applies the brief
    $('mind-hunt').addEventListener('click', openHunt);
    let sure = 0; $('mind-forget').addEventListener('click', () => { // two taps: it cannot be undone
      if (Date.now() - sure > 4000) { sure = Date.now(); $('mind-forget').textContent = 'Tap again to forget'; setTimeout(() => { $('mind-forget').textContent = 'Forget it all'; }, 4000); return; }
      sure = 0; $('mind-forget').textContent = 'Forget it all'; keepRatings([]); fixed = null; paint(); showToast('Forgotten. Saved favorites still open the same');
    });
    const acts = document.querySelector('.lb-actions');
    if (acts) {
      for (const [id, text, key, v] of [['mind-less', 'Less like this', 'X', -1], ['mind-more', 'More like this', 'K', 1]]) { const x = document.createElement('button'); x.type = 'button'; x.className = 'btn btn-ghost'; x.id = id; x.textContent = text; x.title = 'Teaches the mind your taste (shortcut: ' + key + ')'; x.addEventListener('click', () => rate(v)); acts.prepend(x); }
      document.addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || !$('lightbox').classList.contains('open') || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if (k === 'k') rate(1); else if (k === 'x') rate(-1); });
    }
    paint();
  }
  if (typeof document !== 'undefined') mount();
  return {
    begin, readBrief, readSmart, learn, cleanMemory, IDEAS, TASTE, set, paint,
    isOn: () => on, batchOn: () => wasOn,
    page(x) { page = x; },
    start(o) { wasOn = on; pack = packFor(o.seed); if (pack < 2 && page && page.before) o = Object.assign({}, o, { traits: page.before }); report = null; memory = on ? memoryFor(o.seed) : null; now = on ? begin(Object.assign({ gen: +gen }, o), memory) : null; return now; },
    // the batch is complete: the second look, then the report
    finish(pieces) { if (wasOn && now) { report = memory ? now.review(pieces) : { looked: 0, redone: [] }; report.brief = memory ? now.brief(pieces) : null; } paint(); },
    batchMemory: () => (wasOn ? memory : null), nextMemory: (seed) => (on ? memoryFor(seed) : null),
    pack: () => pack, nextPack: packFor,
    code: () => encode(memory && pack > 1 ? Object.assign({ pack }, memory) : memory),
    inViewer(p) { if (p && $('mind-more')) paintRate(p); }
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = HubMind;
