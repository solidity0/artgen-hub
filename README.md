# ArtGen — generator hub

Six generative art collections, each self-contained in its own folder, with a
hub landing page at the root linking between them. Every generator runs
entirely in the browser as a single HTML file — no server, no install — so it
works on GitHub Pages and can be inscribed on-chain as-is.

**Live hub:** https://solidity0.github.io/artgen-hub/

| # | Collection | Style | Tab icon | Open |
|---|------------|-------|----------|------|
| 1 | **FREQOS** | FREQOS — a peculiar species. Infinite personalities. | 👤 | [generator-1](https://solidity0.github.io/artgen-hub/generator-1/index.html) |
| 2 | **Glyphs** | Abstract machine-interface glyphs — fragmented, glitched, cold | 🌀 | [generator-2](https://solidity0.github.io/artgen-hub/generator-2/index.html) |
| 3 | **Oddlings** | Hand-inked PFP characters with starburst eyes | 👽 | [generator-3](https://solidity0.github.io/artgen-hub/generator-3/index.html) |
| 4 | **AfterBots** | Hand-inked industrial robots, often with a companion | 🤖 | [generator-4](https://solidity0.github.io/artgen-hub/generator-4/index.html) |
| 5 | **Ink Hounds** | Scrawled ink hellhounds with burning eyes | 🐶 | [generator-5](https://solidity0.github.io/artgen-hub/generator-5/index.html) |
| 6 | **Grimkins** | Undead chibi guys haunting the block after dark | character PNG | [generator-6](https://solidity0.github.io/artgen-hub/generator-6/index.html) |
| 7 | **MYSFITS** | Quirky hand-drawn robots built from odd parts; one of them is a Mysfit | 🤖 | [generator-7](https://solidity0.github.io/artgen-hub/generator-7/index.html) |
| 8 | **WYRDS** | Flat retro blob monsters with mismatched eyes and riso grain | 👀 | [generator-8](https://solidity0.github.io/artgen-hub/generator-8/index.html) |

## The mind

Every generator page has a `mind` switch, on by default. With it on, the hub chooses trait combinations itself instead
of rolling each trait alone: each seed gives it a taste (colours and traits it is into, traits it avoids), each piece
starts from an idea, it sketches many versions, throws out the weak ones and keeps the best. The viewer shows the idea
behind each piece. Locks, tiers, 1/1s and every trait rule still apply, and the same seed and settings always give the
same batch. With it off, a seed gives exactly the batch it gave before the mind existed.

It also works like an agent, all in the browser with no outside service:

- **Learns:** "More like this" / "Less like this" in the viewer (keys K and X). One memory per collection, kept in that browser.
- **Takes a brief:** a set list of words plus the trait names of that collection, for example `dark, quiet, 100 pieces, 5 with horns, no glasses`. Colours go with any part (`yellow backgrounds, red eyes`), short forms and typos are fine, and what is named holds for every piece unless softened (`some`, `5 with`, `20% with`). Open requests work too (`do what is best for an eth collection`, `surprise me`): it looks at more versions before settling, and a named chain lends its colours to about a third of the batch. It says what it did not understand or could not do.
- **Reviews its batch:** redoes the weakest pieces (up to 8, batches up to 2,000) and says which and why.
- **Hunts for seeds:** goes through seeds by itself and lists the best six.

A seed gives the same mind batch only with the same brief and learned taste. Favorites keep both, and the download recipe
includes a mind code that restores them when pasted into the brief box.

Code: `shared/hub-mind.js`. When a generator gains or loses a trait value, update its line in `TASTE` there, then run
`node shared/sync.js`.

Slots 9 and 10 are on the hub as blank "coming soon" cards until their art is ready.

---

## Repository layout

```
/
├── index.html            ← hub landing page (site root) — GENERATORS list lives here
├── README.md
├── generator-1/  FREQOS
├── generator-2/  Glyphs
├── generator-3/  Oddlings
├── generator-4/  AfterBots
├── generator-5/  Ink Hounds
├── generator-6/  Grimkins
├── generator-7/  MYSFITS
└── generator-8/  WYRDS
```

Every generator folder holds the same four files:

| File | What it is | Edit it? |
|------|------------|----------|
| `generator.js` | The trait engine — trait pools, rarity weights, 1/1 rules and the SVG renderer. Single source of truth for that collection. Works in the browser and in Node (`require('./generator.js')`). | ✅ yes |
| `index.src.html` | The website shell — layout, controls, gallery, lightbox and export code. Contains `<!-- ENGINE:START -->` / `<!-- ENGINE:END -->` markers where the engine gets inlined. | ✅ yes |
| `build.js` | Splices `generator.js` into `index.src.html` between the markers and writes `index.html`. `node build.js --check` verifies `index.html` is up to date without writing. | rarely |
| `index.html` | The built, self-contained page that GitHub Pages serves. | ❌ generated — never hand-edit |

---

## The generators

### 1 — FREQOS
`generator-1/` · engine **v7** · browser global `window.ArtGen` · page ≈ 140 KB

The original, brand-agnostic character engine: robot-headed freqos in
bodies from suits to exosuits, set against 25 scene backgrounds.

| Trait | Values |
|-------|--------|
| background | 25 — red, clouds, starfield, rain, lightning, houses (dusk/twilight/night), cemetery, snow, beach, abandoned city, cave, desert, forest, swamp, static, eclipse, blood moon, … |
| body | 8 — suit, turtleneck, tank top, robe, hoodie, tattered, armored, exosuit |
| bodyColor | 14 |
| size | 3 — small, medium, large |
| headShape | 7 — round, boxed, monitor, split, cracked, vented, antenna |
| headColor | 12 |
| eyeShape | 12 — round glow, radiant glow, glitch, x dead, cyclops, void stare, spiral, scan line, … |
| eyeColor | 12 |
| mouth | 9 — waveform, grin, shout, stitched, fangs, zipper, circuit grid, … |
| accessory | 5 — none, scatter dots, scanlines, tears, ash fall |

### 2 — Glyphs
`generator-2/` · engine **v3 "Firmware Glyph"** · `window.GlyphGen` · page ≈ 92 KB

Abstract interface glyphs rather than characters. Built for a 20k supply.

| Trait | Values |
|-------|--------|
| palette | 14 — mono white, amber ROM, phosphor, cyan signal, infrared, … |
| core | 12 — broken ring, split cross, spiral lock, singularity, hex grid, orbit, … |
| fracture | 10 — stable → hairline → cracked → shattered → dissolved |
| segments | 10 — minimal → dense → swarm → hive → ultra |
| field | 10 — clean black, CRT scan, grain, heavy static, burned signal, … |
| glitch | 10 — none, flicker, channel slip, datamosh, tear, cascade, corrupt feed, … |
| symmetry | 10 — asymmetric, mirror, radial 2/3/4/6/8, mirror-radial |

1/1s exclude a set of palettes reserved for them.

### 3 — Oddlings
`generator-3/` · engine **v3 "Launch polish"** · `window.InkGen` · page ≈ 270 KB

Hand-drawn ink PFPs, framed head-and-shoulders. Starburst eyes are the
signature; eye color drives the palette. Linework runs through a Catmull-Rom
smoother with a double ink pass, and shading is form-hatched from an
upper-left light.

| Trait | Values |
|-------|--------|
| vibe | 3 — odd (82%), evil (10%), scary (8%): evil and scary faces get their own eyes (glare, serpent, bleeding, void stare), mouths (jagged grin, clenched teeth, scream, sewn smile) and brows (wicked, haunted) |
| background | 27 — white dots, stipple, flat colours (sage, dusty blue, terracotta, ink navy, mustard, dusty rose, plum, bottle green, sky blue, ETH blue), hatch, newsprint, ink wash, scribble, splats, matte black (stars/wash/splat/red stars), … |
| headShape · headFill | 10 (incl. cone, and abstract as a faceted shard with inked joints) · 6 (outline → hatch shade → ink black → splatter) |
| hair | 9 — messy, dreads, bandana, horns, horns red (1/1-only), tentacles, … |
| eyeColor · eyeStyle | 7 (white is 1/1-only) · 7 (starburst, hollow star, spiral, …) |
| mouth · clothing · accessory | 12 (flat, grin, smirk, frown, wobbly, pout, buck tooth, tongue, drool, …) · 16 (8 styles × modern/classic) · 10 (incl. 4 earring styles: hoop, stud, double hoop, cross) |
| expression · inkStyle · tag | 6 · 5 (clean line → chaotic) · 2 |
| build · feature | 3 — soft (common), round (uncommon), boxy (rare) shoulders · none, pointy ears, twin antennae (rare) |
| scarfColor | brick, mustard, teal, cobalt, plum (rare) — scarf pieces only |
| aura | none, cosmic, gilded (1/1-only) |

1/1s get **signature combos** — exact named trait sets only 1/1s can have —
plus curated eye/background/head-fill weights, and every 1/1 carries an aura.
Regular pieces roll an aura only rarely, and always when they stack 5+ rare
traits. White eyes auto-swap light backgrounds for dark ones. New values share
slots with older ones and the new traits roll on their own seeded streams, so
a seed keeps its pieces' original traits outside those slots.

The gallery has a small / medium / large size switch, and the viewer shows
each piece matted with its rare-trait count and aura.

### 4 — AfterBots
`generator-4/` · engine **v2 "Riso Chalk"** · `window.AfterBotsGen` · page ≈ 124 KB

Chalk-line robots with riso-style offset colour fills and swappable parts —
camera-lens optics, antennas or cable bundles, grille mouths, hydraulic limbs
with knee bolts and riveted plates — often joined by a small companion creature.

| Trait | Values |
|-------|--------|
| vibe | 2 — friendly (65%), scary (35%): scary bots use the darker half of the pools below, get brow plates, cracks, rust streaks, oil drips, claw scratches and a red halo, and unlock the scary-only values in (brackets) |
| headShape · bodyShape | 7 each — box, round, TV, dome, capsule, hex, octagon · barrel, trapezoid, bell, … |
| bodyColor | 11 — incl. bitcoin orange, gunmetal, black and matte black (black heads/bodies only on dark backgrounds; gold and bitcoin orange only on light ones) — plus separate head / leg / hand colour traits (15 each, or "matching") |
| arms · hands · feet | 7 · 7 · 4 — spring, telescopic, floating… · claw, pincer, hook, magnet, plug… · pointed, robot blocks, claw feet, peg legs |
| topper · ears · eyes · eyeColor · mouth | 5 (antenna, twin antenna, cables, fin, none) · 6 · 5 camera-lens optics (+ glare, cracked) · 4 (+ toxic) · 5 (grille, vent, zipper, LED bar, fang grille; + jaws) |
| internals | 5 — circuit board (brainbox, ICs, capacitors, power cell, braided harnesses), hydraulics (pump, pressure gauge, pistons, valve pipes), gearbox (meshing gears, belt, motor), coolant (glass tanks, radiator, coolant pipes), reactor (glowing core, copper coils, armoured cables); shown in an open bolted service hatch |
| companion · companionColor | 7 (cat, dog, bird, ghost cat, bunny, robo-dog) · 11 (incl. rust, teal, crimson) |
| background · sky · ground · grassColor | 7 — cream, white, concrete, ash, sand, smog, rust haze (all light scenes) · 3 (+ blood moon) · 4 · 3 |

1/1-only chest marks and grass colours, signature combos, and per-category
1/1 weights.

### 5 — Ink Hounds
`generator-5/` · engine **v2 "Scrawl"** (2.3.0) · `window.InkPupsGen` · page ≈ 92 KB

Crude, wobbly single-weight hellhound heads (head only, scaled up) with
burning eyes, fangs, scars and blood on dark textured backgrounds.

| Trait | Values |
|-------|--------|
| background | 7 — void, smoke, paper, blood, fog, hatch, static; 1/1s add blood moon, red, pitch, bruise |
| headShape · fur | 4 · 4 (smooth, spiky, shaggy, tuft) |
| ears · earTone | 5 (floppy long/short, perky, folded, rose) · 3 |
| coat | 8 — plain, spots, scars, eye patch, hatch shade, blaze, blood, solid face |
| eyeColor · eyes · brows | 7 · 8 (hollow, ring, dot, slit, bleeding, spiral, x mark, starburst; cute: puppy) · 4 (angry, snarl, none, scarred) |
| nose · mouth · muzzle | 4 (incl. skull) · 6 (fangs, snarl, drool, frown, howl, jaws; cute: smile, tongue out) · 4 |

Curated 1/1 pickers, 1/1-exclusive values and batch-wide dedup.

### 6 — Grimkins
`generator-6/` · engine **v2** · `window.ChibiGen` · page ≈ 108 KB

Full-body undead chibi guys in shaded flat vector, set at night: a soft ink
underlay beneath every outline, clipped form shading and hatching, sunken
eye sockets, a moon over most pieces, cold moonlight, a heavy vignette, low
fog over the sidewalk, and derelict brick buildings or graves across the
street. Glows are stacked translucent shapes (no SVG filters).

| Trait | Values |
|-------|--------|
| skinTone | 7 — corpse, ghoul, zombie, ghost, bruised, blood, shadow (cute: white, pale, gray, onyx, red, blue) |
| hairColor | 10 — plus **rainbow**, 1/1-only |
| hairStyle | 7 — buzz, crew, fade, afro, spiky, durag, mohawk |
| facialHair | 5 — none, stubble, mustache, goatee, beard |
| outfitType · outfitColor | 6 (tank, stripes, hoodie, overalls, sweater, suit) · 7 (midnight, blood, rot, bruise, rust, bone, black) |
| vibe | 2 — scary (85%), cute (15%): cute pieces get the daytime scene and friendly traits below in (brackets) |
| eyeStyle | 7 — hollow, glowing, void, bleeding, stitched, button, demon (cute: dot, wide, sleepy, wink, sparkle) |
| mouth | 6 — stitched, fangs, grin, gape, bloody, teeth (cute: smile, beam, smirk) |
| scars | 5 — none, scar, cracks, splatter, stitches |
| accessory | 11 — none, cap, glasses, earring, gold chain; horns intact / broken / cracked, each in blood red or black |
| backdrop | 6 — none, brownstones, tenements (fire escapes + water towers), tenement + corner store, graves, bats |
| background | 6 — midnight, blood, fog, toxic, bruise, ember; 1/1s use pitch, blood moon (red moon), void, toxic (cute: warm sand, seafoam, cream, lime, lavender, sunflower; 1/1s ETH blue, red, punchy blue, rich lime) |

1/1s use curated pickers for skin, hair colour, outfit, backdrop and
background. The source of truth is
[solidity0/hoodcharacters](https://github.com/solidity0/hoodcharacters);
this folder is a synced copy — change it there and copy the four files here.

---


### 7 — MYSFITS
`generator-7/` · `window.MysfitGen`

Hand-drawn cartoon robots (one of them is a Mysfit) assembled from odd parts: balls on rods, coiled wires,
propellers, cranks, dishes and pipes bolted to their heads, jointed or springy
limbs with mitten hands, wheels or jets, and a gadget in hand. The doodles (balls
on sticks, pills, juggling pins, stars) hug the figure. Thick ink outlines with a
slight hand-drawn wobble, a soft coloured floor glow.

| Trait | Values |
|-------|--------|
| headShape | 8 — block, mask, pot, tin, egg, cube, tall, glass dome |
| palette · limbColor | 11 harmonious 4-colour palettes (head, body, trim, accent; doodles use them too) · 4 (1/1-only palettes: chrome, gold, neon, prism) |
| eyes | 10 — big yellow, googly, mismatched, goggles, beady, spiral, sleepy, cyclops, hearts, stars |
| brows · nose · mouth · cheeks | 6 (none, raised, angry, worried, quirked, unibrow) · 6 · 10 (adds tongue, wonky) · 4 (none, blush, freckles, bandage) |
| topper | 10 — ball antenna, twin bobbles, propeller, coil, spark, halo, egg on a stick, wind-up key, flower pot, none |
| ears (side parts) | 8 — ball rods, none, discs, bolts, dish, lollipop, crank, pipes |
| bodyShape · chest | 7 (panel box, trapezoid, barrel, bellows, round, pot, tiny) · 8 |
| arms · legs | 5 (jointed, noodle, spring, pincer, stubby) · 5 (jointed, spring, wheels, pegs, hover) |
| pose | 5 — standing, bow-legged, relaxed, lopsided, jumping |
| doodles · floor glow · paper · background | 5 · 5 · 5 · 13 (incl. pure white and black, bubblegum, blueprint, gold leaf, midnight) |

1/1s always get a special palette (shiny chrome, shiny gold, neon, prism) and sparkles circling the head.

### 8 — WYRDS
`generator-8/` · `window.WyrdGen`

Flat retro blob monsters (a stylized spelling of "weird"): a one-colour blob
body with a risograph-style grain and paint flecks, two oversized mismatched
eyes with tiny pupils, thin stick arms and legs, a scrubby ground patch and a
few stars. Animate on: blinking, waving, twinkling stars, a gentle squash.

| Trait | Values |
|-------|--------|
| body | 7 — pointy, dome, bean, lumpy, wide, horns, droop |
| bodyColor | 8 — charcoal, ink blue, plum, moss, rust, teal, tomato, mustard (1/1-only: paper white, gold, hot pink) |
| eyes · eyeColors · pupils | 7 (mismatched, twins, lopsided, stacked, cyclops, triple, lots) · 7 pairs · 6 |
| mouth | 6 — none, tiny smile, wobble, ooh, fang, toothy |
| arms · legs | 6 (wave, down, shrug, both up, reach, none) · 6 (stick, long, bowed, hop, tiny, three) |
| flecks · ground · sky | 6 · 7 · 6 (few stars, stars, sparkles, none, moon, planets) |
| background | 7 (1/1-only: night, riso red, riso blue) |

## Shared features (every generator page)

- **Collection settings** — name, symbol, description, and chain
  (Bitcoin / Ethereum / Robinhood), which also re-themes the page.
- **Piece names** — pieces are artworks, so each is simply numbered: the collection name from the Name box plus its number (e.g. `Grimkin #17`), falling back to Freqo / Glyph / Oddling / AfterBot / Ink Hound / GRIMKIN #N. The number matches the image and metadata file numbers. Shown in the gallery, lightbox and every download format.
- **Rarity tier** — any / common / uncommon / rare biases every unlocked trait. Like any real collection, no two pieces in a batch share an exact trait combo. A tier is strict: a rare batch never borrows traits from other tiers. If a tier runs out of new combos, the extra pieces repeat a combo inside the tier and a toast says how many.
- **Trait locks** — pick one or more values per category, or leave on random.
- **Seed, supply and 1/1 count** — supply is uncapped. Same seed + settings =
  same collection, every time. The 1/1 count follows supply at 10% until
  you edit it.
- **1/1 variety** — each 1/1 prefers trait values the batch's earlier 1/1s
  haven't used yet (best of up to 40 deterministic re-rolls, key traits
  counting double), and no two 1/1s share an exact trait combo. Generator 2
  still gives each 1/1 its own core form first, and Generator 4 its own
  body colour first; the variety spread breaks ties within those.
- **Virtualized gallery** — only visible tiles are drawn, so thousands of
  pieces stay smooth, including on mobile.
- **Lightbox** — full traits with rarity; download PNG (1200×1200) or SVG,
  copy image (shortcut **C**), copy markup; ← / → to browse, Esc to close.
- **Animate** (generators 1, 2, 3, 5, 6) — seeded SVG animation in the
  lightbox and SVG exports.
- **Export trait sheet** — CSV of every piece's traits and rarities.
- **Download batch (.zip)** — a launch-ready pack:
  - *Ethereum / Robinhood:* `images/`, `vectors/`, OpenSea-standard
    `metadata/` (with and without `.json`), `opensea-studio-metadata.csv`,
    `collection.json`, and a README with launch steps. Set **Image base URI**
    (e.g. `ipfs://<CID>/`) and **Project website** under Launch settings.
  - *Bitcoin:* `ordinals-collection.json`, `inscribe-order.csv`, per-piece
    metadata, SVGs and PNGs, and a README with inscription steps.
  - Always **one zip**, whatever the supply or chain. Pieces are rendered in small batches and written into the
    zip as they go (straight to disk via the save dialog on desktop Chrome / Edge), ZIP64 past 4 GB or 65,535
    files. A details panel shows chain, supply, 1/1s, metadata format, contents, size, a progress bar and time
    left; tap the status pill to reopen it, or cancel.
- **Saving a single piece** — the lightbox button saves a 1200×1200 PNG, or an animated GIF (540×540, ~6 s loop)
  when Animate is on. On phones it reads *Save to Photos* and opens the share sheet — pick *Save Image* to put it in
  Photos / Gallery (a GIF shows a small card first, since sharing needs a fresh tap). SVGs are files, not photos.
- The download code lives in `shared/hub-export.js`; after editing it run `node shared/sync.js`, which copies it
  into every `generator-N/index.src.html` and rebuilds each page.

---

## Working on a generator

Edit `generator.js` (art/traits) or `index.src.html` (page), then from inside
that generator's folder:

```bash
node build.js           # rebuild index.html
node build.js --check   # verify index.html is up to date (CI-friendly)
```

Commit the rebuilt `index.html` together with your source change.

To render pieces from Node (e.g. for previews or tests):

```js
const G = require('./generator-6/generator.js');
const piece = G.generatePiece(1, 7);          // index 1, seed 7
console.log(piece.traits, piece.svg.length);
```

## Adding a new generator

1. Copy an existing generator folder's `generator.js`, `index.src.html` and
   `build.js` into the next empty slot (`generator-7/`).
2. Run `node build.js` inside it to produce `index.html`.
3. In the root `index.html`, set that slot's entry in the `GENERATORS` array
   to `active: true` and give it a name and description.
4. Add it to the tables in this README.

## Navigation

The hub links to each active generator with a plain relative link
(`generator-1/index.html`, …), and every generator has a "← Hub" link back.
No JavaScript routing and no build step for the hub itself, so any static
host — GitHub Pages included — serves it with no configuration.
