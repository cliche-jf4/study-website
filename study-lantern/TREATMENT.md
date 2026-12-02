# TREATMENT — StudyHub Paper-cut Lightbox Series (`study-lantern`)

## Series Architecture (All 59 Notes)
StudyHub contains **59 revision note PDFs** (23 Biology notes covering Chapters 01–21 plus 36 Physics notes covering Units 1–6; Chemistry, Mathematics B, and Further Pure Maths have 0 notes on disk). Rather than 59 hardcoded isolated apps, all 59 short films run inside one shared, deterministic Three.js **Paper-cut Lightbox** engine (`study-lantern/index.html?note=<slug>`), driven by per-note JSON definitions (`notes/<slug>.json`).

Every note film follows the exact physical grammar of `styles/paper-lantern/STYLE.md`:
- One shallow shadow box (`0.56 × 0.33 × 0.16 m`) with 6–9 parallel cut-card sheets, back layers brighter and translucent (`trans ≈ 0.90`) stepping down to near-black opaque front silhouettes (`trans ≈ 0.05`), soft shadows cast downward from a top spot, warm amber backlight mottled through paper pulp, and blooming cut-out windows/apertures/curves.
- Rigid cut-paper motion driven purely by deterministic time `t` (`src/motion.js`), incorporating Disney animation principles (`/framer-motion`) adapted to stiff card stock: **Anticipation** (slight pullback along a track before a cut sheet slides), **Staging** (shallow DoF rack focus and dark value silhouette framing), **Straight-Ahead / Pose-to-Pose** (crisp curve tracking for diagrams), **Follow-Through & Overlapping Action** (~0.35–0.42 s stagger between paper layers lighting or settling), **Slow In / Slow Out** (`easeInOut` cubics), **Arcs** (pivoted lever/limb swing), **Secondary Action** (lamp flicker `1 + 0.06·sin(7.3t)·sin(3.1t)` and subtle floating pulp dust), **Timing** (30 fps on-ones, beat-locked cuts and whisper-aligned reveals), **Exaggeration** (scale contrast and warm bloom peaks, never squash-and-stretch or rubber bending), **Solid Drawing** (clear layered value separation), and **Appeal** (handcrafted deckled edges, grain, and brass/paper instrument details).

---

## Benchmarks (Grammar Only)
1. **Lotte Reiniger's silhouette films (*The Adventures of Prince Achmed*):**
   - *Learn:* crisp profile readability at thumbnail size, jointed pivot articulation at shoulders/hinges, foreground dark foliage/arch framing against luminous amber apertures.
   - *Never copy:* fairy-tale characters, castle silhouettes, storylines, or harp melodies verbatim.
2. **Classic layered museum & botanical shadow-box plates (19th-century optical diorama cards):**
   - *Learn:* how scientific cross-sections and physical apparatus read cleanly when sliced into 6–8 depth planes; using cut-out windows to make hidden mechanisms (organelles, force vectors, equilibrium curves) glow.
   - *Never copy:* museum plaques, specimen lettering styles, or exact framing layouts.

---

## Three Candidate Structures (and Choice)

1. **Candidate A — *Keepsake Lamp Specimen Box* (Chosen):**
   Opens in darkness on a late-night study desk as a wooden lightbox lamp switches on (box framing: wood frame, black velvet cavity lining, spill light onto an open revision notebook edge). The camera glides forward into the glowing cavity (full bleed) for 2 central conceptual chapters where layered paper mechanisms illuminate on cue and a rack-focus reveals the turning point (misconception/limit/law), then pulls back out to the real-world desk lamp transformed by what we learned.
   - *Why chosen:* Grounds abstract exam revision in a tactile physical study object ("a lamp on your desk"), guarantees crisp separation between box framing (opening/ending) and full-bleed immersion (concepts), and scales naturally across all 59 Biology & Physics topics with zero train/travel cliché.
2. **Candidate B — *Vertical Depth Stack (Top-Down Assembler)*:**
   Camera stays looking top-down as 7 separate loose sheets slide together into a stack.
   - *Rejected as main structure:* Weakens lateral depth parallax and shadow casting in hero shots, though top-down assembly remains useful as one shot grammar later in the series.
3. **Candidate C — *Locked Split-Window Vigil*:**
   Locked camera on two side-by-side windows whose internal cutouts swap via shutters.
   - *Rejected as main structure:* Too static across 45–50 seconds; violates the 4-camera-move variety needed for multi-concept revision chapters.

---

## Subtitle & Title Design (Both Pilots)
- **Typeface:** `IM Fell English` (OFL serif bundled in `/core/fonts/fonts.css`) for both etched paper title/formula strips and burned-in subtitles.
- **Paper Text Strips (not subtitled):** Cut-paper strips (`paperTextStrip()`) mounted inside the box that reveal by scaling from an anchor edge while keeping texture repeat locked so glyphs never squash. Never lit directly by a blinding lamp spot behind the letters.
- **Burned-in Subtitles (`.srt` + canvas/DOM overlay synced to timeline):** Warm off-white (`#f4ecdc`) serif, ~38 px, soft dark shadow (`rgba(4,7,14,0.85)`).
  - In **box framing**: placed cleanly below the wooden box on the dark table space (~74 px from bottom).
  - In **full-bleed framing**: placed on the darkest foreground bottom silhouette band (~64 px from bottom), strictly clear of lit apertures and silhouettes.
  - Lines wrap/split into cues ≤ ~42 characters at natural commas; every cue stays visible ≥ `max(1.8s, speech + 0.6s)` and passes `readcheck.mjs`.

---

# Pilot 1: `bio-01-life-process` — *Inside the Living Lantern*
**Source Note:** `subjects/biology/notes/Chapter 01 - Life Process - Extracted Text.pdf`  
**Length:** 48.0 s · **Frame rate:** 30 fps · **Resolution:** 1920 × 1080  
**Colour Ladder (Botanical Emerald & Amber Lamp):**
- Sky / deepest diffuser: `#0b2422` → Far layer (`trans 0.88`): `#6cb3a4` → Mid-far (`trans 0.58`): `#3b8277` → Mid (`trans 0.34`): `#1f4f4b` → Near (`trans 0.14`): `#102d2b` → Front frame (`trans 0.04`): `#071312`
- Warm Lamp Glow: `#ffbe66` (converting toward bright sunlit lime-gold `#d9ff7a` inside chloroplasts)
- Primary Accent: `#c94a3d` (cinnabar/seal crimson for active transport ATP & nucleus core)
- Secondary Accent: `#66d9e8` (cool cyan water-potential / osmosis glow)

### Logline & Emotional Arc
A student's dim wooden desk lamp clicks awake into a glowing paper botanical cross-section, revealing how every organelle, semi-permeable gate, and enzyme lock inside a single cell keeps life running cleanly.
- **Setup (0–12 s):** Box framing on the study desk; switch clicks on, layers wake in a 0.4 s wave; camera pushes through a paper-cut microscope aperture (`M = I / A`) from macro leaf tissue down into one living plant cell.
- **Turn (12–34 s):** Inside the cell, organelles light up sequentially on the spoken cues (mitochondria cristae burning glucose, chloroplasts catching light, vacuole inflating turgor). At **24.0 s (Near-Silence Beat)** the lamp dims for a heartbeat before racking focus to the **semi-permeable cell membrane**: passive osmosis flows freely down the gradient, whereas active transport ignites a crimson ATP spark to pump solutes uphill, locking into a crisp **enzyme lock-and-key** cutout whose optimal 37 °C amber glow fractures if overheated (denaturation).
- **Ending (34–48 s):** Camera pulls back out of the cavity to the keepsake lightbox glowing steadily on the dark study desk—matching the opening framing, now alive with warm internal organelles (`StudyHub · Biology Ch. 01`).

### Shot List (`bio-01-life-process`)
| Shot | Time (s) | Dur | Framing | Camera Move & Staging | Why |
|---|---|---|---|---|---|
| 1 | 0.0–9.0 | 9.0 | Box framing (on study desk) | Locked frame transitioning into a **Slow Dolly Push In** toward the upper microscope aperture; shallow DoF sharpens the front brass/paper frame. | Grounds the lightbox as a physical object on a desk while hooking within 3s via the lamp switch-on stagger. |
| 2 | 9.0–23.0 | 14.0 | Full bleed (inside cell chamber) | **Lateral Depth-Parallax Travel** (left → right across cellulose wall, sap vacuole, mitochondria, chloroplast, nucleus) with **Rack Focus** between mid cytoplasm and deep nuclear envelope. | Gives spatial separation between organelle layers so each structure owns its silhouette and glow window. |
| 3 | 23.0–35.0 | 12.0 | Full bleed (membrane & enzyme gate) | Brief **Light-Off / Switch Hold** (23.0–24.5 s), then **Dolly In + Top-Down Angle Tilt** onto membrane channels & lock-and-key enzyme wheel. | Isolates the turn (passive vs. ATP active transport, optimum vs. denatured active site) with zero visual clutter. |
| 4 | 35.0–48.0 | 13.0 | Box framing (desk keepsake pull-out) | **Pull Out of Box** back to the dark desk with warm amber table spill illuminating a paper card (`LIFE PROCESS`). | Bookends Shot 1 with clear transformation and provides clean subtitle/title breathing room. |

### Beat Sheet (`bio-01-life-process`)
- `0.0–1.5 s`: Dark desk silhouette; switch **clicks** (`0.8 s`); sky & 5 paper layers ignite with `0.38 s` wave stagger (`TITLE` card slides cleanly after `0.2 s` anticipation pullback).
- `1.5–4.5 s`: Hook — Desk lamp reveals layered microscope silhouette and etched strip `LIFE PROCESS · Ch. 01`; subtitle introduces the cell as life's working unit.
- `4.5–9.0 s`: Paper microscope barrel pivots down in an arc (`pivotArc`), aperture widens, camera pushes smoothly inside; paper strip `M = I / A` writes itself horizontally from left anchor edge.
- `9.0–15.0 s`: Full bleed inside the plant cell — **Cellulose Wall** + **Large Sap Vacuole (Tonoplast)** layers glide with parallax; mitochondria cristae windows switch on amber at beat.
- `15.0–20.0 s`: **Chloroplast** grana stacks ignite in bright sunlit gold-green on the word *"photosynthesis"*; rack focus brings the central **Nucleus** & chromatin threads sharp (`Genetic Control`).
- `20.0–23.0 s`: Transition iris / curtain shutter closes calmly into darkness.
- `23.0–24.5 s`: **SILENCE #1** — Only low room tone; slit opens onto the dark bilayer membrane strip.
- `24.5–29.5 s`: Cyan water molecules drift down the water-potential gradient (**Osmosis**, passive), then a crimson **ATP spark** fires on beat to pump an ion *against* the gradient (**Active Transport**).
- `29.5–35.0 s`: Paper **Lock-and-Key Enzyme** substrate arcs cleanly into the active site (`37°C · pH 7`), glowing steady amber; quick warning flicker shows high heat warping the shuttered keyway (*"Denatured"*).
- `35.0–36.2 s`: **SILENCE #2 (Near-silence breath)** as aperture dims and pulls back out into box framing.
- `36.2–44.0 s`: Keepsake wooden box rests gently lit on the desk, all organelle windows humming quietly behind glass; final summary line lands cleanly.
- `44.0–48.0 s`: Warm lamp fades down smoothly to a tiny ember pinhole on `Ch. 01 — Complete` (>4 s held title cadence).

### Cue Map & Sound Design Table (`bio-01-life-process`)
- **Tempo:** `84 BPM` (1 beat = `0.714 s`, 1 bar = `2.857 s`; 48 s ≈ 16.8 bars).
- **Palette:** Felt piano (intimate chords), Celesta (organelle sparkle chimes), Solo bamboo flute (organic cellular breath), Soft brushed woodblock pulse (single strokes, never drum kit).
- **Transitions:** `8.5 s` J-cut (wooden microscope rack clicks begin before crossing the aperture); `34.8 s` L-cut (final celesta overhang resonates over the box pull-out).

| Section | Time | Music State | Ambience Bed | Key Foley (Frame-Locked) |
|---|---|---|---|---|
| Desk Wake | 0.0–9.0 | Felt piano single root notes (D minor add9) | Quiet study room tone (`-38 dB`) | `0.8s` brass switch click + warm lamp hum + paper card slide |
| Organelle Tour | 9.0–23.0 | Celesta arpeggios + legato bamboo flute | Soft warm air / fluid murmur | `9.2s` cellulose slide; `12.1s`, `15.4s`, `18.6s` window glow chimes |
| Turn Silence + Gate | 23.0–35.0 | Drops out at `23.0s`; crisp pizzicato/woodblock on `24.5s` | Deep hush (`23.0–24.5s`), soft water flow | `24.6s` water chimes; `27.8s` crimson ATP spark snap; `31.0s` wooden lock click |
| Keepsake Pull-Out | 35.0–48.0 | Near silence `35.0–36.2s`, then felt piano + soft string chord | Warm study lamp hum + desk settle | `36.5s` box slide rustle; `47.2s` gentle lamp click off |

---

# Pilot 2: `phy-01-forces-and-shape` — *The Limit of Stretch*
**Source Note:** `subjects/physics/notes/PDF Forces and Shape.pdf`  
**Length:** 46.0 s · **Frame rate:** 30 fps · **Resolution:** 1920 × 1080  
**Colour Ladder (Drafting Indigo & Brass Amber):**
- Sky / diffuser: `#101933` → Far graph grid (`trans 0.88`): `#6f88bd` → Mid bench (`trans 0.56`): `#405a8f` → Near stand (`trans 0.30`): `#233459` → Front clamp/rule (`trans 0.06`): `#0a0f1d`
- Warm Amber Lamp: `#ffc266` (linear proportional light)
- Primary Accent: `#d9483b` (vermilion warning glow — *Elastic Limit Exceeded*)
- Secondary Accent: `#5eead4` (cool drafting teal — *Spring Stiffness k Comparison*)

### Logline & Emotional Arc
Inside a glowing drafting lightbox, a coiled paper spring stretches faithfully load by load along Hooke's straight line—until one extra brass mass snaps its glow from amber to crimson beyond the elastic limit.
- **Setup (0–11 s):** Opens inside total darkness on a single glowing horizontal slit that widens to reveal a paper-cut workshop bench (`box framing`), showing how bending, stretching, and compressing all require **more than one force** acting on opposite ends. Push smoothly inside (`full bleed`) onto a clamped retort stand and unstretched coiled paper spring beside a vertical millimeter rule.
- **Turn (11–32 s):** Slotted brass paper weights hang one by one on the spring hook with crisp anticipation + bounce-free settle; each load elongates the cut-paper coils equally while an illuminated etched Force–Extension graph traces a crisp **straight line through the origin** (`F ∝ e`, steepest gradient = stiffest spring `A`). At **23.5 s (Silence Beat #1)** the red-glowing heavy mass drops onto the pan—crosses **Proportionality & Elastic Limit**, turning the backlight vermilion as the line curves downward and unloading fails to return the spring to zero (`Permanent / Inelastic Deformation`).
- **Ending (32–46 s):** Contrasts crisp linear metal springs against a glowing **rubber band loading/unloading hysteresis loop**, then pulls out to a clean top-down/box keepsake view showing the straight elastic ruler beside the stretched permanent coil (`Physics Unit 1 · Forces & Shape`).

### Shot List (`phy-01-forces-and-shape`)
| Shot | Time (s) | Dur | Framing | Camera Move & Staging | Why |
|---|---|---|---|---|---|
| 1 | 0.0–10.5 | 10.5 | Box framing (workshop lamp) | Starts on pinhole slit in dark; widens to **Locked Box Frame**, then **Slow Dolly In** onto twin opposing force arrows (`Stretch / Bend / Compress`). | Distinct opening from Pilot 1 (slit-of-light opening vs. desk lamp switch) while establishing the two-force prerequisite clearly. |
| 2 | 10.5–23.5 | 13.0 | Full bleed (spring & F–e graph) | **Lateral Tracking Parallax** across the retort stand & vertical scale into the wide glowing Force–Extension grid (`F = k · e`). | Places the physical coil beside its live mathematical gradient at readable 1920×1080 scale. |
| 3 | 23.5–35.0 | 11.5 | Full bleed (elastic limit turn) | **Silence Freeze**, then **Rack Focus** from the sagging spring coils onto the bending graph curve & unloading offset (`x₀` gap). | Visually proves permanent deformation rather than just stating it in text. |
| 4 | 35.0–46.0 | 11.0 | Box framing (top-angle keepsake) | **Pull Out + Subtle Vertical Tilt** out of the box showing the intact pointer vs. permanently stretched coil inside the framed lamp. | Satisfying bookend answering "did it return to original length?" at a glance. |

### Beat Sheet (`phy-01-forces-and-shape`)
- `0.0–1.4 s`: Darkness and one slit widening horizontally; woodbox frame edges catch warm spill light (`Forces and Shape`).
- `1.4–6.5 s`: Paper lever bends (diving-board motif), rubber strip pulls taut, cylinder tab presses inward—three cut-out force pairs illuminate in sequence (`>1 Force`).
- `6.5–10.5 s`: Camera pushes smoothly into full-bleed lab bench: retort stand + fiducial pointer at eye-level mark `L₀`.
- `10.5–18.0 s`: Mass 1, Mass 2, Mass 3 hook on with anticipation dip and crisp mechanical settle; paper strip `Hooke's Law: F ∝ e` grows from anchor edge; glowing amber line climbs straight through `(0, 0)`.
- `18.0–23.5 s`: Three parallel lines fan open cleanly (`Spring A` steepest = highest stiffness `k`) while background ruler marks equal `Δe` intervals.
- `23.5–25.0 s`: **SILENCE #1** — Lamp dims to faint outline as a heavy vermilion-stamped weight pauses just above the hook.
- `25.0–31.0 s`: Mass drops on downbeat; amber shifts to vermilion (`#d9483b`); the Force–Extension trace bends past the **Proportionality / Elastic Limit**, and when weights unload at `28.5 s`, a glowing gap `Permanent Extension` remains.
- `31.0–35.0 s`: Quick near-plane curtain wipe (`31.0–31.5 s`) reveals the **Rubber Band** loading/unloading hysteresis loop glowing softly in teal & amber.
- `35.0–36.0 s`: **SILENCE #2** — Lamp hum drops cleanly before pull-out.
- `36.0–46.0 s`: Camera pulls out to box framing showing the wooden lamp with side-by-side elastic (`returned`) vs. plastic (`stretched`) silhouettes (`Forces & Shape · Unit 1`).

### Cue Map & Sound Design Table (`phy-01-forces-and-shape`)
- **Tempo:** `92 BPM` (1 beat = `0.652 s`; 46 s ≈ 17.6 bars).
- **Palette:** Music box (precision ticks/weights), Harp (harmonic intervals matching equal spring extensions), Felt piano low octaves, Single muted brass bell / woodblock for limit threshold.

| Section | Time | Music State | Ambience Bed | Key Foley (Frame-Locked) |
|---|---|---|---|---|
| Slit & Two Forces | 0.0–10.5 | Sparse harp harmonics | Low workshop stillness | `0.4s` dimmer slide; `2.5s`, `4.2s`, `5.8s` card snaps for bend/pull/push |
| Hooke's Linear Climb | 10.5–23.5 | Music box rising step-by-step per mass loaded | Faint brass lamp warmth | `11.5s`, `13.8s`, `16.2s` crisp weight clinks + spring coil paper creak |
| Limit & Turn | 23.5–35.0 | Full silence `23.5–25.0s`; low felt piano dissonance | Room silence (`1.5s`), warning buzz | `25.1s` heavy thud; `28.5s` unload clicks; `31.2s` curtain whoosh |
| Box Keepsake Out | 35.0–46.0 | Silence `35.0–36.0s`, resolving harp chord | Steady lamp glow | `36.4s` box pull slide; `45.0s` lamp switch off |

---

## "Not the Demo Again" Compliance Check (Pre-Demo Lock)
This treatment was written **strictly before** fetching `setup.sh demo paper-lantern` or reading `DEMO.md`. Compared against the `paper-lantern` summary in `style.json` (*The Last Night Train*):
1. **Structure:** Macro Study Lamp Specimen Box + Conceptual Gate Turn (vs. linear night-train journey). **Different.**
2. **Opening:** Desk lamp switch-on over an open revision notebook (Bio) & horizontal light slit widening onto 3 force-pair mechanisms (Phys) (vs. snowy mountain train halt). **Different.**
3. **Signature Shot:** Rack-focus through living cell organelles & ATP membrane spark (Bio) / synchronized weight-drop + glowing straight-to-bent Force–Extension curve + permanent gap reveal (Phys) (vs. lit viaduct train cars). **Different.**
4. **Camera Path:** Push through microscope aperture / lateral lab rack-focus / pull out to study desk (vs. mountain-to-sea railway tracking). **Different.**
5. **Ending:** Study desk keepsake comparison & thermal ember fade (vs. coastal terminus lights going out one by one). **Different.**
At least 5/6 structural dimensions are completely distinct from the demo (requirement: ≥ 4/6).
