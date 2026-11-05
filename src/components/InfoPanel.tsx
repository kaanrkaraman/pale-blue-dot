import { useEffect, useRef, useState } from "react";
import { AU_KM, G_KM3, getChildrenFrom, MU_SUN } from "../core/data";
import { getBodyDescription } from "../core/descriptions";
import type { BodyState, CelestialBodyData } from "../core/types";
import { useSimStore } from "../store";
import { formatDegrees, formatDistance, formatMass, formatPeriod } from "../utils/format";
import { LineChart, OrbitDiagram, sampleOrbit } from "./OrbitCharts";
import { TargetPicker } from "./TargetPicker";

interface InfoSnapshot {
  selectedBodyId: string;
  body: CelestialBodyData | undefined;
  bodyState: BodyState | undefined;
  parentBody: CelestialBodyData | undefined;
  parentDistance: number | null;
  sunDistance: number | null;
  childDistances: { name: string; distance: number }[];
  centerBodyId: string;
  simTime: number;
}

function selectInfo(s: ReturnType<typeof useSimStore.getState>): InfoSnapshot {
  const body = s.bodyMap.get(s.selectedBodyId);
  const bodyState = s.bodyStates.get(s.selectedBodyId);
  const childDistances: { name: string; distance: number }[] = [];
  let parentBody: CelestialBodyData | undefined;
  let parentDistance: number | null = null;
  let sunDistance: number | null = null;

  if (body) {
    const children = getChildrenFrom(s.activeBodies, s.selectedBodyId);
    for (const child of children) {
      const childState = s.bodyStates.get(child.id);
      if (childState) {
        childDistances.push({ name: child.name, distance: childState.orbitalRadius });
      }
    }

    if (bodyState) {
      sunDistance = bodyState.distanceFromCenter;

      if (body.parentId) {
        parentBody = s.bodyMap.get(body.parentId);
        parentDistance = bodyState.orbitalRadius;
      }
    }
  }

  return {
    selectedBodyId: s.selectedBodyId,
    body,
    bodyState,
    parentBody,
    parentDistance,
    sunDistance,
    childDistances,
    centerBodyId: s.system.centerBodyId,
    simTime: s.simTime,
  };
}

function useInfoStore(): InfoSnapshot {
  const [info, setInfo] = useState(() => selectInfo(useSimStore.getState()));
  const intervalRef = useRef<ReturnType<typeof setInterval>>(undefined);

  const selectedBodyId = useSimStore((s) => s.selectedBodyId);

  // biome-ignore lint/correctness/useExhaustiveDependencies: selectedBodyId triggers immediate refresh on selection change
  useEffect(() => {
    setInfo(selectInfo(useSimStore.getState()));
  }, [selectedBodyId]);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setInfo(selectInfo(useSimStore.getState()));
    }, 100);
    return () => clearInterval(intervalRef.current);
  }, []);

  return info;
}

function getTypeLabel(body: CelestialBodyData): string {
  if (body.type === "star") return "G-type Main-Sequence Star";
  if (body.type === "probe") return "Space Probe";
  if (body.type === "comet") return "Periodic Comet";
  if (body.type === "dwarf-planet") return "Dwarf Planet";
  if (body.type === "moon") {
    if (body.radius < 50) return "Minor Moon";
    return "Moon";
  }
  const gasGiants = ["jupiter", "saturn"];
  const iceGiants = ["uranus", "neptune"];
  if (gasGiants.includes(body.id)) return "Gas Giant";
  if (iceGiants.includes(body.id)) return "Ice Giant";
  return "Terrestrial Planet";
}

function formatRotationPeriod(hours: number): string {
  const abs = Math.abs(hours);
  if (abs >= 48) {
    return `${(abs / 24).toFixed(2)} days${hours < 0 ? " (retrograde)" : ""}`;
  }
  return `${abs.toFixed(2)} hours${hours < 0 ? " (retrograde)" : ""}`;
}

interface LayerInfo {
  id: string;
  title: string;
  accent: string;
  body: string;
}

const LAYER_DEFINITIONS: LayerInfo[] = [
  {
    id: "asteroidBelt",
    title: "Asteroid Belt",
    accent: "#b8956a",
    body: "Rocky debris field between Mars and Jupiter, 2.1 \u2013 3.3 AU from the Sun. Contains millions of fragments left over from the early solar system \u2014 Jupiter's gravity prevented them from forming a planet.",
  },
  {
    id: "kuiperBelt",
    title: "Kuiper Belt",
    accent: "#7ab8d4",
    body: "A vast ring of icy bodies beyond Neptune, 30 \u2013 50 AU out. Home to Pluto and the source of most short-period comets. Similar to the asteroid belt but 20 times wider and far more massive.",
  },
  {
    id: "heliosphere",
    title: "Heliosphere",
    accent: "#f4a261",
    body: "The bubble of solar wind the Sun blows into interstellar space. Its outer edge \u2014 the heliopause \u2014 sits around 120 AU out, where Voyager 1 crossed into interstellar space in August 2012.",
  },
  {
    id: "oortCloud",
    title: "Oort Cloud",
    accent: "#a8b5d0",
    body: "A theoretical spherical shell of icy bodies surrounding the solar system from 2,000 to 100,000 AU. Believed to be the source of all long-period comets and marks the Sun's true gravitational edge.",
  },
  {
    id: "eclipticPlane",
    title: "Ecliptic Plane",
    accent: "#8aa4ff",
    body: "The reference plane of Earth's orbit around the Sun. Most major bodies orbit close to it \u2014 deviations from this plane reveal the true 3D architecture of the solar system.",
  },
];

export function InfoPanel() {
  const info = useInfoStore();
  const showAsteroidBelt = useSimStore((s) => s.showAsteroidBelt);
  const showKuiperBelt = useSimStore((s) => s.showKuiperBelt);
  const showHeliosphere = useSimStore((s) => s.showHeliosphere);
  const showOortCloud = useSimStore((s) => s.showOortCloud);
  const showEclipticPlane = useSimStore((s) => s.showEclipticPlane);
  const viewMode = useSimStore((s) => s.viewMode);

  const activeLayerStates: Record<string, boolean> = {
    asteroidBelt: showAsteroidBelt,
    kuiperBelt: showKuiperBelt,
    heliosphere: showHeliosphere,
    oortCloud: showOortCloud,
    eclipticPlane: showEclipticPlane && viewMode === "3d",
  };
  const activeLayers = LAYER_DEFINITIONS.filter((l) => activeLayerStates[l.id]);

  const body = info.body;
  if (!body) return null;

  const bodyDescription = getBodyDescription(body.id);
  const state = info.bodyState;
  const orbit = body.orbit;
  const isHyperbolic = orbit ? orbit.eccentricity >= 1.0 : false;
  const isProbe = body.type === "probe";
  const isComet = body.type === "comet";
  const isMoon = body.type === "moon";
  const isStar = body.type === "star";
  const details = body.details;

  const hasSurface = !isProbe && body.mass > 0 && body.radius > 1;
  const surfaceGravity = hasSurface ? ((G_KM3 * body.mass) / body.radius ** 2) * 1e6 : null;
  const escapeVelocity = hasSurface ? Math.sqrt((2 * G_KM3 * body.mass) / body.radius) : null;
  const meanDensity = hasSurface ? body.mass / ((4 / 3) * Math.PI * (body.radius * 1000) ** 3) : null;

  let perihelion: number | null = null;
  let aphelion: string | null = null;
  let orbitalEnergy: number | null = null;
  let hillSphere: number | null = null;

  const orbitsSun = body.parentId === "sun" || body.parentId === undefined;
  const parentName = info.parentBody?.name ?? "Sun";
  const periLabel = orbitsSun ? "Perihelion" : "Periapsis";
  const apoLabel = orbitsSun ? "Aphelion" : "Apoapsis";

  if (orbit) {
    const a = orbit.semiMajorAxis;
    const e = orbit.eccentricity;
    const mu = orbit.mu ?? MU_SUN;

    if (isHyperbolic) {
      perihelion = Math.abs(a) * (e - 1);
      aphelion = "Escape trajectory";
      orbitalEnergy = mu / (2 * Math.abs(a));
    } else {
      perihelion = a * (1 - e);
      aphelion = formatDistance(a * (1 + e));
      orbitalEnergy = -mu / (2 * a);
    }

    if ((body.type === "planet" || body.type === "dwarf-planet") && body.parentId && info.parentBody) {
      hillSphere = a * Math.cbrt(body.mass / (3 * info.parentBody.mass));
    }
  }

  const smaDisplay =
    orbit && !isHyperbolic
      ? isMoon
        ? `${orbit.semiMajorAxis.toLocaleString()} km`
        : `${(orbit.semiMajorAxis / AU_KM).toFixed(4)} AU`
      : null;

  const formatParentDistance = (km: number) =>
    orbitsSun ? `${(km / AU_KM).toFixed(km < 10 * AU_KM ? 3 : 2)} AU` : `${Math.round(km).toLocaleString()} km`;

  const series = orbit && state ? sampleOrbit(orbit, info.simTime) : null;
  const childSectionTitle = isStar ? "Planet distances" : isMoon ? "Sub-satellite distances" : "Moon distances";

  let hero: { label: string; number: string; unit: string; sub?: string };
  if (state && orbit && !isStar) {
    const r = state.orbitalRadius;
    hero = orbitsSun
      ? {
          label: "Distance from the Sun",
          number: (r / AU_KM).toFixed(r < 10 * AU_KM ? 3 : 2),
          unit: "AU",
          sub: formatDistance(r),
        }
      : { label: `Distance from ${parentName}`, number: Math.round(r).toLocaleString(), unit: "km" };
  } else {
    hero = { label: "Radius", number: body.radius.toLocaleString(), unit: "km" };
  }

  const stats: { label: string; value: string }[] = isStar
    ? [
        { label: "Mass", value: formatMass(body.mass) },
        { label: "Gravity", value: surfaceGravity !== null ? `${surfaceGravity.toFixed(0)} m/s²` : "—" },
        {
          label: "Temperature",
          value: details?.meanTemperature !== undefined ? `${details.meanTemperature.toLocaleString()} K` : "—",
        },
      ]
    : [
        { label: "Speed", value: state ? `${state.velocity.toFixed(2)} km/s` : "—" },
        {
          label: isHyperbolic ? "Trajectory" : "Orbit period",
          value: orbit ? (isHyperbolic ? "Escaping" : formatPeriod(orbit.period)) : "—",
        },
        { label: "Eccentricity", value: orbit ? orbit.eccentricity.toFixed(4) : "—" },
      ];

  return (
    <div className="overview">
      <TargetPicker body={body} kind={getTypeLabel(body)} />

      <div>
        <div className="label">{hero.label}</div>
        <div className="hero-value">
          <span className="hero-number">{hero.number}</span>
          <span className="hero-unit">{hero.unit}</span>
        </div>
        {hero.sub && <div className="hero-sub tnum">{hero.sub}</div>}
      </div>

      <div className="stats">
        {stats.map((s) => (
          <div key={s.label}>
            <div className="label">{s.label}</div>
            <div className="stat-value tnum">{s.value}</div>
          </div>
        ))}
      </div>

      {series && orbit && (
        <>
          <LineChart
            title={`Distance from ${parentName}`}
            times={series.times}
            values={series.distance}
            nowIndex={series.nowIndex}
            format={formatParentDistance}
          />
          <LineChart
            title="Speed"
            times={series.times}
            values={series.speed}
            nowIndex={series.nowIndex}
            format={(v) => `${v.toFixed(2)} km/s`}
          />
          {state && (
            <OrbitDiagram orbit={orbit} trueAnomaly={state.trueAnomaly} color={body.color} parentName={parentName} />
          )}
        </>
      )}

      {orbit && (
        <Details title="Orbit">
          {smaDisplay !== null && <Detail label="Semi-major axis" value={smaDisplay} />}
          <Detail label="Inclination" value={`${orbit.inclination.toFixed(3)}°`} />
          {perihelion !== null && <Detail label={periLabel} value={formatDistance(perihelion)} />}
          {aphelion !== null && <Detail label={apoLabel} value={aphelion} />}
          {orbitalEnergy !== null && (
            <Detail label="Orbital energy" value={`${orbitalEnergy.toExponential(3)} km²/s²`} />
          )}
          {hillSphere !== null && <Detail label="Hill sphere" value={formatDistance(hillSphere)} />}
          {state && <Detail label="True anomaly" value={formatDegrees(state.trueAnomaly)} />}
          {state && <Detail label="X (ecliptic)" value={formatDistance(state.position.x)} />}
          {state && <Detail label="Y (ecliptic)" value={formatDistance(state.position.y)} />}
          {info.parentBody &&
            info.parentDistance !== null &&
            info.parentBody.id !== info.centerBodyId &&
            info.sunDistance !== null && <Detail label="From Sun" value={formatDistance(info.sunDistance)} />}
        </Details>
      )}

      {!isProbe && !isComet && (
        <Details title="Physical">
          <Detail label="Radius" value={`${body.radius.toLocaleString()} km`} />
          <Detail label="Mass" value={formatMass(body.mass)} />
          {meanDensity !== null && <Detail label="Density" value={`${meanDensity.toFixed(0)} kg/m³`} />}
          {surfaceGravity !== null && <Detail label="Surface gravity" value={`${surfaceGravity.toFixed(2)} m/s²`} />}
          {escapeVelocity !== null && <Detail label="Escape velocity" value={`${escapeVelocity.toFixed(2)} km/s`} />}
          {details?.meanTemperature !== undefined && (
            <Detail
              label="Temperature"
              value={`${details.meanTemperature} K (${(details.meanTemperature - 273.15).toFixed(0)} °C)`}
            />
          )}
          {details?.rotationPeriod !== undefined && (
            <Detail label="Rotation period" value={formatRotationPeriod(details.rotationPeriod)} />
          )}
          {details?.axialTilt !== undefined && <Detail label="Axial tilt" value={`${details.axialTilt.toFixed(2)}°`} />}
          {details?.knownMoons !== undefined && <Detail label="Known moons" value={`${details.knownMoons}`} />}
          {details?.discoveryYear !== undefined && <Detail label="Discovered" value={`${details.discoveryYear}`} />}
        </Details>
      )}

      {isProbe && (
        <Details title="Spacecraft">
          <Detail label="Mass" value={`${body.mass.toLocaleString()} kg`} />
          {details?.launchDate && <Detail label="Launch date" value={details.launchDate} />}
          {details?.status && <Detail label="Status" value={details.status} />}
        </Details>
      )}

      {isComet && (
        <Details title="Comet">
          <Detail label="Nucleus radius" value={`${body.radius} km`} />
          {details?.discoveryYear !== undefined && (
            <Detail
              label="Discovered"
              value={details.discoveryYear < 0 ? `${Math.abs(details.discoveryYear)} BC` : `${details.discoveryYear}`}
            />
          )}
          {details?.lastPerihelion && <Detail label="Last perihelion" value={details.lastPerihelion} />}
          {details?.nextPerihelion && <Detail label="Next perihelion" value={details.nextPerihelion} />}
        </Details>
      )}

      {info.childDistances.length > 0 && (
        <Details title={childSectionTitle}>
          {info.childDistances.map((m) => (
            <Detail key={m.name} label={m.name} value={formatDistance(m.distance)} />
          ))}
        </Details>
      )}

      {bodyDescription && (
        <section>
          <h3 className="section-title">About</h3>
          <p className="prose">{bodyDescription}</p>
        </section>
      )}

      {activeLayers.length > 0 && (
        <section>
          <h3 className="section-title">Visible regions</h3>
          {activeLayers.map((layer) => (
            <p key={layer.id} className="prose">
              <span style={{ color: "var(--text)" }}>{layer.title}.</span> {layer.body}
            </p>
          ))}
        </section>
      )}
    </div>
  );
}

function Details({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="section-title">{title}</h3>
      <dl className="details">{children}</dl>
    </section>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="detail">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
