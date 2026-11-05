# Pale Blue Dot

Interactive solar system simulation with real Keplerian orbital mechanics, in 2D and 3D. Built with React, TypeScript, HTML5 Canvas, and three.js.

Solves Kepler's equation with Newton-Raphson iteration from J2000 epoch orbital elements (NASA JPL, IAU). Supports elliptical and hyperbolic (escape) trajectories.

## What's in it

- **45 bodies** — the Sun, 8 planets, 18 moons, 7 dwarf planets (including Sedna and 2012 VP113), 6 comets, 5 space probes
- **Space probes** — Voyager 1/2, Pioneer 10/11, New Horizons on hyperbolic escape trajectories
- **Regions** — asteroid belt, Kuiper belt, heliosphere, Oort cloud, ecliptic plane (3D)
- **2D and 3D views** — canvas top-down view and a three.js perspective view with probe models
- **Dashboard** — live distance and speed, charts over one full orbit, an orbit diagram, physical and orbital data
- **Time control** — 0.01 days/s to 100 years/s, step forward and back, jump to now

## Layout

- **Scene** (left) — the 2D or 3D view. Click a body to select it, scroll to zoom.
- **Sidebar** (right) — **Overview** shows the selected body (click its name to search for another). **Settings** holds every display, object, and region toggle.
- **Bottom bar** — play/pause, step, speed, date, Now, 2D/3D switch, sidebar toggle.

## Keyboard

| Key | Action |
|-----|--------|
| `0`-`9` | Select Sun through Pluto |
| `Space` | Pause / resume |
| `+` / `-` | Faster / slower |
| `V` | 2D / 3D view |
| `M` | Human eye scale (enlarge bodies) |
| `I` | Immersive background |
| `O` | Full orbits |
| `S` | Selection indicator |
| `P` | Space probes |
| `D` | Dwarf planets |
| `G` | Comets |
| `R` | Probe models (3D) |
| `A` | Asteroid belt |
| `K` | Kuiper belt |
| `H` | Heliosphere |
| `C` | Oort cloud |
| `E` | Ecliptic plane (3D) |

## Getting started

Requires [Bun](https://bun.sh).

```bash
bun install
bun dev
```

## Build

```bash
bun run build
bun preview
```

## Architecture

```
src/
  core/         Pure orbital mechanics: Kepler solver, 2D and 3D position math, body data
  store/        Zustand simulation state and time loop
  rendering/    2D canvas renderer (camera, orbits, trails, labels)
  rendering3d/  three.js scene via React Three Fiber
  components/   React UI: scene, sidebar, charts, bottom bar
  utils/        Formatting helpers
```

The engine in `core/` has no UI dependencies.
