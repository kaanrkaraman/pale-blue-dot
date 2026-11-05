# pale-blue-dot

Interactive solar system simulation (2D canvas + 3D three.js) with Keplerian orbital mechanics.
Package name is `kepler-engine`; repo is `kaanrkaraman/pale-blue-dot`.

## Commands

Bun only. Never use npm, npx, pnpm, or a `package-lock.json`.

```bash
bun install            # must also pass with --frozen-lockfile
bun dev                # http://localhost:5173
bun run build          # tsc -b (TypeScript 7) + vite build — the main check
bun run lint           # biome check
bunx biome check --write <paths>   # format + organize imports
bun audit
```

## Stack

React 19, TypeScript 7 (native `tsc`), Vite 8, three.js r187 via `@react-three/fiber` 9 + `@react-three/drei` 10,
zustand 5, Biome 2. Node 26 on the dev machine (`@types/node` 26).

## Layout

```
src/
  core/         Engine: pure orbital mechanics, no UI imports
    kepler.ts       Kepler solver (Newton-Raphson, elliptic + hyperbolic), position, orbit path, vis-viva speed
    simulation.ts   2D: computeAllPositions(t, bodies, center) -> Map<id, BodyState>
    simulation3d.ts 3D: computeAllPositions3D, orbit paths, cached trails (duplicates 2D math in 3D)
    data.ts         Bodies + J2000 orbital elements (NASA JPL / IAU), constants (AU, MU_SUN, belts, heliosphere)
    descriptions.ts Body description text
    types.ts        OrbitalElements, CelestialBodyData, BodyState
  store/        useSimStore (zustand): simTime (days since J2000), speed, toggles, tick(), init()
  rendering/    2D canvas renderer (camera, orbits, trails, labels, heliosphere)
  rendering3d/  R3F scene; KM_TO_SCENE = 1e-6 (1 unit = 1M km)
  components/   UI (see below)
  utils/        format.ts (distances, mass, speed), date.ts (sim date formatting)
```

### Time and the loop

- `simTime` = days since J2000 (JD 2451545.0), starts at `currentDaysSinceJ2000()`.
- `Canvas.tsx` (2D) and `Scene3D.tsx` (3D) each drive `tick(dtSec)` from their own frame loop.
- `tick` recomputes every body with `computeAllPositions` and allocates a new Map each frame.

## Engine — what to know before changing it

The user plans to rewrite the engine in Rust (likely compiled to WebAssembly, keeping the React/three.js UI).
Goals: speed, and removing discrepancies. Find the cause of each discrepancy before porting —
JS numbers are already f64, so a straight Rust port gives the same answers.

Known limitations and suspects:
- Pure two-body Kepler on fixed J2000 elements. No planetary perturbations, no secular element rates,
  so positions drift from JPL Horizons far from 2000.
- Probes (Voyager 1/2, Pioneer 10/11, New Horizons) are single hyperbolic conics: flybys are not modeled,
  so pre-encounter positions are wrong.
- Moons: position is parent position + moon offset, but `distanceFromCenter` for moons is
  `parent.orbitalRadius + moon.orbitalRadius` (scalar sum, not vector distance). Check in which reference
  plane moon elements are given (ecliptic vs parent equator) — not verified.
- 2D view uses ecliptic X/Y projection; true 3D radius is used for distances.
- 3D uses Float32 buffers with Sun-centred absolute positions: precision risk when zoomed in far out.
- 3D camera distance is passed to `ScaleBar` through a global `window.__planetsi_camera_distance`.
- `simulation.ts` and `simulation3d.ts` duplicate the position math.
- `renderMinimap` in `rendering/renderer.ts` is dead code (never called).

Verification habit: check engine changes against known values. Example check used before
(`sampleOrbit` in `components/OrbitCharts.tsx`): Earth 0.983–1.017 AU, 29.29–30.29 km/s; Voyager 1 ≈ 172 AU in Nov 2026.
Prefer comparing against JPL Horizons vectors for a few bodies and dates.

## UI (redesigned Nov 2026: split dashboard, cinematic minimal)

Grid: scene (left) | sidebar 380px (right) / bottom bar (full width).
- `Scene.tsx` wraps the 2D/3D canvas; scale bar + zoom overlays fade after 2.5 s idle.
- `Sidebar.tsx` tabs: **Overview** (`InfoPanel.tsx`) and **Settings** (`SettingsPanel.tsx`).
- Overview: `TargetPicker.tsx` (searchable body list), hero distance, stats, `OrbitCharts.tsx`
  (distance + speed over one orbit, ±20 y for hyperbolic; orbit diagram), detail tables, description.
- Settings: switches defined once in the `COLUMNS` table in `SettingsPanel.tsx`.
- `TimeControls.tsx` is the bottom bar: transport, rate slider, date, Now, 2D/3D, sidebar toggle.
- Keyboard shortcuts live in `App.tsx` (`0`-`9`, Space, `+`/`-`, M I O S P D G R A K H C E V).
  E and R only act in 3D.

Design rules (from the `emil-design-eng` skill; use it for any UI work):
- Every open/close must animate both ways; exit faster than enter. Example: `.picker` stays mounted
  and toggles `data-open` + `inert` instead of unmounting.
- No `transition: all`. Press feedback `scale(0.97)` via `.pressable`. Hover gated by `(hover: hover)`.
- No animation on keyboard-triggered actions. Respect `prefers-reduced-motion`.
- No backdrop blur over the WebGL canvas.
- Chart colour `--accent: #5b93ea` (validated against `#0b0c0f` with the dataviz palette validator).
  Charts: 2px lines, crosshair + tooltip, keyboard arrows, one hero number per view.

## Conventions

- No code comments in new code.
- Commits: short Conventional Commits, no Claude co-author trailer. Ask before committing or pushing.
- Interactive elements are `<button>`s (no clickable divs); SVG icons are `aria-hidden` or have `<title>`.
- Known lint debt (pre-existing, outside UI): `noExplicitAny` in CameraController/OrbitLines3D/ScaleBar,
  `useExhaustiveDependencies` in Bodies3D/OrbitLines3D, formatting in `rendering/orbit.ts`.
