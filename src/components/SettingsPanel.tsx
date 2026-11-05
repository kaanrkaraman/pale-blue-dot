import { useShallow } from "zustand/react/shallow";
import { useSimStore } from "../store";

type SimState = ReturnType<typeof useSimStore.getState>;

interface ToggleDef {
  label: string;
  shortcut: string;
  hint: string;
  active: (s: SimState) => boolean;
  toggle: (s: SimState) => () => void;
  only3D?: boolean;
}

const COLUMNS: { title: string; rows: ToggleDef[] }[] = [
  {
    title: "Display",
    rows: [
      {
        label: "Human Eye Scale",
        shortcut: "M",
        hint: "Enlarge celestial bodies to be visible at system scale",
        active: (s) => s.humanEyeScale,
        toggle: (s) => s.toggleHumanEyeScale,
      },
      {
        label: "Immersive Background",
        shortcut: "I",
        hint: "Procedural starfield with subtle nebula effects",
        active: (s) => s.immersiveBackground,
        toggle: (s) => s.toggleImmersiveBackground,
      },
      {
        label: "Full Orbits",
        shortcut: "O",
        hint: "Show complete orbital paths instead of trailing arcs",
        active: (s) => s.showFullOrbits,
        toggle: (s) => s.toggleFullOrbits,
      },
      {
        label: "Selection Indicator",
        shortcut: "S",
        hint: "Highlight the selected body with a wireframe marker",
        active: (s) => s.showSelectionIndicator,
        toggle: (s) => s.toggleSelectionIndicator,
      },
    ],
  },
  {
    title: "Objects",
    rows: [
      {
        label: "Space Probes",
        shortcut: "P",
        hint: "Voyager 1/2, Pioneer 10/11, and New Horizons trajectories",
        active: (s) => s.showProbes,
        toggle: (s) => s.toggleShowProbes,
      },
      {
        label: "Dwarf Planets",
        shortcut: "D",
        hint: "Pluto, Eris, Ceres, Haumea, and Makemake with their orbits",
        active: (s) => s.showDwarfPlanets,
        toggle: (s) => s.toggleShowDwarfPlanets,
      },
      {
        label: "Comets",
        shortcut: "G",
        hint: "Famous periodic comets including Halley, Encke, Hale-Bopp, and more",
        active: (s) => s.showComets,
        toggle: (s) => s.toggleShowComets,
      },
      {
        label: "Probe Models",
        shortcut: "R",
        hint: "Render detailed 3D models for each space probe",
        active: (s) => s.showProbeModels,
        toggle: (s) => s.toggleProbeModels,
        only3D: true,
      },
    ],
  },
  {
    title: "Regions",
    rows: [
      {
        label: "Asteroid Belt",
        shortcut: "A",
        hint: "Rocky debris field between Mars and Jupiter, 2.1 – 3.3 AU from the Sun",
        active: (s) => s.showAsteroidBelt,
        toggle: (s) => s.toggleAsteroidBelt,
      },
      {
        label: "Kuiper Belt",
        shortcut: "K",
        hint: "Icy bodies beyond Neptune, 30 – 50 AU. Home of Pluto and other dwarf planets",
        active: (s) => s.showKuiperBelt,
        toggle: (s) => s.toggleKuiperBelt,
      },
      {
        label: "Heliosphere",
        shortcut: "H",
        hint: "Solar wind boundary where interstellar medium begins, roughly 120 AU out",
        active: (s) => s.showHeliosphere,
        toggle: (s) => s.toggleShowHeliosphere,
      },
      {
        label: "Oort Cloud",
        shortcut: "C",
        hint: "Theoretical spherical shell of comets extending 2,000 – 100,000 AU from the Sun",
        active: (s) => s.showOortCloud,
        toggle: (s) => s.toggleOortCloud,
      },
      {
        label: "Ecliptic Plane",
        shortcut: "E",
        hint: "Reference grid on the plane of Earth's orbit around the Sun",
        active: (s) => s.showEclipticPlane,
        toggle: (s) => s.toggleEclipticPlane,
        only3D: true,
      },
    ],
  },
];

const ROWS = COLUMNS.flatMap((c) => c.rows);

export function SettingsPanel() {
  const is2D = useSimStore((s) => s.viewMode === "2d");
  const active = useSimStore(useShallow((s) => ROWS.map((r) => r.active(s))));

  return (
    <div className="settings">
      {COLUMNS.map((group) => (
        <section key={group.title}>
          <h3 className="section-title">{group.title}</h3>
          {group.rows.map((row) => {
            const disabled = row.only3D && is2D;
            return (
              <button
                key={row.label}
                type="button"
                role="switch"
                className="setting"
                aria-checked={active[ROWS.indexOf(row)]}
                disabled={disabled}
                onClick={() => row.toggle(useSimStore.getState())()}
              >
                <span className="setting-text">
                  <span className="setting-name">
                    {row.label}
                    <kbd>{row.shortcut}</kbd>
                  </span>
                  <span className="setting-desc">{disabled ? "Available in 3D view." : row.hint}</span>
                </span>
                <span className="switch" />
              </button>
            );
          })}
        </section>
      ))}
    </div>
  );
}
