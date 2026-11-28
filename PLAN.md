# Future Talk — Architecture & Visual Upgrade Plan

## 1. Audit of the existing repo

**What is actually here:** a Bun + Vite + vanilla JS deck (`src/main.js`, `src/slides.js`, `src/style.css`) using Three.js r160 and GSAP. There is no React or Framer Motion in the repo today, despite the brief describing a React stack.

**What works and must survive:**
- The single-canvas Three.js "world": 4,500-point starfield, camera tweens, drag-to-rotate, raycast-clickable nodes/planets, adaptive DPR.
- The five environmental archetypes already sketched: quantum core, constellation, grid, tunnel, wave, orbit, galaxy.
- The presenter drawer, overview, keyboard controls and Bun/Vite setup.
- The humor and the "Spectators vs. Surfers" framing.
- The honest data instinct: exposure is not replacement; cite BLS and Anthropic.

**What must be replaced:**
- The repeated `.glass` + 2/3/4-column card layouts.
- Generic slide chrome that makes every slide feel like the same dashboard.
- Sparse sourcing and a few overconfident claims.
- The flat 2D-only interactivity: most "interactive" moments are just tab switches.
- The old 11-slide arc, which is good but not executive/conference grade.

**Stack decision:** migrate the UI layer to React 19 + Framer Motion while keeping Three.js + GSAP for the 3D engine. This matches the brief, makes the 11 bespoke interactive components maintainable, and preserves the camera language. Bun remains the only package manager/runtime.

---

## 2. Verified 2026 evidence base

### AI frontier

| Voice | Verified position | Anchor source |
|---|---|---|
| **Dario Amodei** (Anthropic CEO) | AI could eliminate ~50% of entry-level white-collar jobs within 1–5 years; up to 20% unemployment; "We, as the producers of this technology, have a duty and an obligation to be honest about what is coming." Jan 2026 essay calls AI a "serious civilizational challenge." | Fortune/Axios, 28 May 2025; Business Insider on *The Adolescence of Technology*, 27 Jan 2026 |
| **Geoffrey Hinton** (Nobel laureate, "Godfather of AI") | Late-2026 warning: humanity may have been "better off never developing" AI; a Chernobyl-scale AI incident could hit "later this year or next year"; the next decade decides whether society can manage risks, or faces "massive unemployment, just society being torn apart." | The Guardian, 3 Nov 2026; Cybernews, 6 Nov 2026 |
| **Sam Altman** (OpenAI CEO) | AI agents will "eventually feel like virtual co-workers"; 2026 "third wave" of persistent agents acting as staff/co-workers/colleagues. | OpenAI blog, *Three Observations*, Feb 2025; 2026 reporting on persistent agents |
| **Demis Hassabis** (Google DeepMind CEO) | ~50% chance of AGI by 2030; "When we look back at this time, I think we will realize that we were standing in the foothills of the singularity." Scientific discovery as the highest-value use. | Google I/O keynote, 19 May 2026; The Verge, 19 May 2026 |
| **Yann LeCun** (Turing Award winner, AMI Labs) | Current autoregressive LLMs lack world models and "in and of themselves, will not lead to human-level AI"; human-level autonomy is further out; raised $1.03B for world-model research (AMI Labs, Mar 2026). | LeCun's long-standing position, reposted/defended Sep 2026; TechCrunch, 9 Mar 2026 |
| **Daron Acemoglu** (MIT, Nobel laureate) | Counter-thesis: only ~5% of what humans do is likely to be replaced by AI in 10 years; ~1.5% added to GDP over a decade; build "pro-worker AI" that complements rather than mimics/replaces. | Business Today, 7 Oct 2026; *The Simple Macroeconomics of AI* (MIT/NBER, 2024) |

### Strategic scenarios

Wharton's **"Four Scenarios for AI in 2030"** (Scott Snyder, Knowledge at Wharton, 24 Nov 2026) anchors a 2×2 matrix:

- **High AI progress / low trust → AI Aristocrats**
- **High AI progress / high trust → Sentient and Symbiotic**
- **Low AI progress / low trust → AI Winter Part 2** (the brief's "Trust Collapse / Regulatory Brake")
- **Low AI progress / high trust → Efficient Evolution** (the brief's "Bounded Utility")

The deck will use the verified Wharton names and show the brief's aliases as subtitles so the requested framing survives without misquoting the source.

### Labor & software market

- **BLS 2025–35 (released 27 Aug 2026):** software developers +10% (1,717.8k → 1,892.6k, +174.7k); computer programmers −7% (110.8k → 102.7k, −8.1k); information security analysts +21% (192.9k → 233.4k, +40.6k); QA/testers +6%; all occupations +3%.
- **Anthropic observed exposure (5 Mar 2026):** computer programmers ~75%, customer service reps ~70%, data entry keyers ~67%; computer/math category ~33% actual coverage vs 94% theoretical. Crucially: *no systematic rise in unemployment yet; suggestive slowdown in hiring 22–25-year-olds.*
- **SignalFire State of Talent 2026 (22 Jun 2026):** overall tech hiring −25% vs 2019; engineering −11%; engineers 55% of new hires (up from 46%); entry-level/new-grad hiring −65% at Tech Majors and −76% at early-stage startups; AI/ML engineer share +39%, research engineers +28%, forward-deployed engineers +30%, cybersecurity +3%, front-end −25%; top CS grads twice as likely to be founders.
- **Synthesis:** the entry-level *rung* is contracting while senior/systems/AI/security leverage grows. "Exposed" ≠ "replaced"; the structure of the ladder is changing.

### Media verification

- Lattice video verified via YouTube oEmbed: **"The Art Of Winning In Tech"**, channel **Lattice**.
- Thumbnail verified: `maxresdefault.jpg` (200, 188 KB) + `hqdefault.jpg` (200, 24 KB).
- Six Wikimedia portrait URLs resolved via Wikipedia REST API.
- Eight Unsplash editorial images verified with HTTP 200 + image/jpeg.
- Every image will be downloaded into `public/media/` and wrapped in a fallback chain ending in an inline SVG, so no visual can break at showtime.

---

## 3. Narrative arc — 11 slides, 18 minutes

| # | Act | Slide | Bespoke interactive | 3D environment | Min |
|---|---|---|---|---|---|
| 01 | Prologue | **The Central Question** | Poke the singularity core; kinetic type; tension meter between "hype" and "structural shift" | Quantum singularity core | 1.0 |
| 02 | Prologue | **The Constellation** | Click any of 5 act-stars to preview and jump; drag to rotate | Five-node constellation | 1.0 |
| 03 | Act I | **Voices at the Frontier** | Timeline × displacement spectrum; click 6 portraits for verified quotes/sources; consensus/divergence overlay | Timeline monoliths | 2.5 |
| 04 | Act I | **The Exposure Matrix** | 2D/3D scatter toggle; click professions; quadrant filter; sourced vs composite badges | Exposure field grid | 2.0 |
| 05 | Act II | **Code Typing vs. System Ownership** | Split architecture diff; click layers; live 2 a.m. incident with rollback/hotfix choice | Twin architecture monoliths | 2.0 |
| 06 | Act II | **Four Scenarios for 2030** | Click any Wharton quadrant; world lighting, particle behavior, economics and social analysis shift | Four world-spheres | 2.0 |
| 07 | Act III | **Spectators vs. Surfers** | Spectator/Surfer toggle; wave speed/energy; skill vs. watching meters; comic characters | Live ocean wave | 1.5 |
| 08 | Act III | **Idea → Real Product** | Pick a blueprint; run the 4-stage weekend; 48-hour clock; proof checklist | Pipeline tunnel | 1.5 |
| 09 | Act IV | **The 60-Second Pitch Lab** | Weak technical vs. winning outcome toggle; run a timed 5-beat pitch; live cue rail | Spotlight stage | 1.5 |
| 10 | Act IV | **The Unreplaceable Human Core** | Orbit four advantages; inspect the "AI can / but" contract; orbit speed | Four-ring orbital synthesis | 1.5 |
| 11 | Verdict | **Strategic Verdict & Finale** | Replay presentation; video reference card with thumbnail on top of link | Galaxy + bright Earth-core | 1.5 |

**Total: 18.0 minutes.**

---

## 4. Visual system

- **Palette:** void `#03050c`, cyan `#5ee7ff`, magenta `#ff5ccf`, amber `#ffc857`, bone `#f4f0e6`.
- **Type:** Space Grotesk display; Inter body; Instrument Serif for pull-quotes; JetBrains Mono for data/code.
- **Texture:** fine film grain, 1px gradient hairlines, glass only where it carries information, duotone editorial photos.
- **Motion:** Framer Motion for UI entrances/shared states; GSAP for camera and particle morphs. `prefers-reduced-motion` respected.
- **No repeated grids:** every slide has a unique layout primitive:
  - 01 kinetic type over core
  - 02 radial constellation + act inspector
  - 03 timeline spectrum with portrait pins
  - 04 quadrant scatter with 2D/3D toggle
  - 05 asymmetric split architecture diff
  - 06 2×2 world simulator
  - 07 comic strip + wave console
  - 08 vertical launch pipeline
  - 09 pitch elevator / teleprompter
  - 10 orbital map + contract panel
  - 11 editorial verdict + video plate

---

## 5. Technical architecture

```
src/
  main.jsx                 React root
  App.jsx                  global state, keyboard, HUD, presenter, overview
  style.css                design tokens + shared primitives
  data/
    deck.js                slide metadata, notes, sources, jokes, durations
    speakers.js            verified stances, quotes, portrait fallbacks
    labor.js               occupations, BLS/Anthropic/SignalFire data
    scenarios.js           Wharton 2×2 + visual/3D parameters
  three/
    SceneEngine.js         renderer, starfield, 11 environments, raycasting, camera tweens
  components/
    SceneCanvas.jsx
    HUD.jsx
    PresenterMode.jsx
    BirdseyeMap.jsx
    SmartImage.jsx
    SourceDrawer.jsx
    SlideShell.jsx
  slides/
    S01Question.jsx
    S02Constellation.jsx
    S03Voices.jsx
    S04Matrix.jsx
    S05Ownership.jsx
    S06Scenarios.jsx
    S07Surfers.jsx
    S08Builder.jsx
    S09Pitch.jsx
    S10HumanCore.jsx
    S11Verdict.jsx
public/media/              downloaded portraits, editorial photos, video thumbnail
```

**State model:** a tiny `useDeck` hook holds `index`, `presenter`, `overview`, `sources`, `startedAt`, `slideStartedAt`, `sim`. The scene engine is imperative and lives in a ref; React sends it commands (`setSlide`, `setScenario`, `setWave`, `setOrbit`, `pulse`). Scene raycasts dispatch DOM CustomEvents that slide components subscribe to.

**Reliability:**
- All external media downloaded locally.
- `SmartImage` cycles through `src` → `fallbacks[]` → inline SVG.
- If WebGL fails, a CSS starfield fallback keeps every slide readable.
- Reduced motion disables camera flights and wave animation.
- Keyboard, click, and touch all work.

**Build/verify:** `bun install`, `bun run build`, `bun run dev`, plus a headless browser smoke test of all 11 slides and presenter/overview modes.

---

## 6. Presenter suite

- **P** toggles a right-hand drawer with slide plan, target minutes, session stopwatch, per-slide countdown, talking points, "say it like this", joke/story, presenter cues, next slide.
- **O** opens a cinematic bird's-eye star map (not a card grid) with act lanes and jump targets.
- **F** fullscreen. **←/→/Space** navigate. **1–9** jump. **T** resets timers.
- Replay button resets state and timers.
- A sources drawer exposes every citation and photo credit.

---

## 7. Build sequence

1. Scaffold React + Framer Motion, keep Bun/Vite/Three/GSAP.
2. Download and verify all media; add fallback chain.
3. Port the Three.js engine into `SceneEngine` with 11 environments and camera choreography.
4. Build deck data + presenter metadata + sources.
5. Build 11 bespoke slides, one at a time, each with its own interactive state.
6. Add HUD, presenter drawer, bird's-eye map, source drawer, replay.
7. Responsive + reduced-motion + WebGL fallback.
8. `bun run build`; run dev server; browser smoke test and fix.
