import { useState } from "react";
import { computeOrbitalPosition, orbitalVelocity } from "../core/kepler";
import type { OrbitalElements } from "../core/types";
import { formatSimDate } from "../utils/date";

const SAMPLES = 121;
const HYPERBOLIC_WINDOW_DAYS = 20 * 365.25;

export interface OrbitSeries {
  times: number[];
  distance: number[];
  speed: number[];
  nowIndex: number;
}

export function sampleOrbit(orbit: OrbitalElements, now: number): OrbitSeries {
  const span = orbit.eccentricity >= 1 ? 2 * HYPERBOLIC_WINDOW_DAYS : orbit.period;
  const start = now - span / 2;
  const times: number[] = [];
  const distance: number[] = [];
  const speed: number[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const t = start + (span * i) / (SAMPLES - 1);
    const r = computeOrbitalPosition(orbit, t).orbitalRadius;
    times.push(t);
    distance.push(r);
    speed.push(orbitalVelocity(orbit, r > 0 ? r : undefined));
  }
  return { times, distance, speed, nowIndex: (SAMPLES - 1) / 2 };
}

const W = 324;
const H = 88;
const PAD_Y = 8;

export function LineChart({
  title,
  times,
  values,
  nowIndex,
  format,
}: {
  title: string;
  times: number[];
  values: number[];
  nowIndex: number;
  format: (v: number) => string;
}) {
  const [hover, setHover] = useState<number | null>(null);

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const x = (i: number) => (i / (values.length - 1)) * W;
  const y = (v: number) => PAD_Y + (1 - (v - min) / range) * (H - 2 * PAD_Y);
  const path = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");

  const indexAt = (clientX: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    return Math.round(ratio * (values.length - 1));
  };

  const shown = hover ?? nowIndex;
  const tooltipLeft = `${Math.min(70, Math.max(0, (shown / (values.length - 1)) * 100 - 15))}%`;

  return (
    <figure className="chart">
      <figcaption className="chart-head">
        <span className="label">{title}</span>
        <span className="now tnum">{format(values[nowIndex])}</span>
      </figcaption>
      <div
        className="chart-plot"
        role="slider"
        aria-label={`${title}, range ${format(min)} to ${format(max)}`}
        aria-valuemin={0}
        aria-valuemax={values.length - 1}
        aria-valuenow={shown}
        aria-valuetext={`${format(values[shown])}, ${formatSimDate(times[shown]).date}`}
        tabIndex={0}
        onPointerMove={(e) => setHover(indexAt(e.clientX, e.currentTarget))}
        onPointerLeave={() => setHover(null)}
        onBlur={() => setHover(null)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          const step = e.key === "ArrowLeft" ? -1 : 1;
          setHover(Math.min(values.length - 1, Math.max(0, (hover ?? nowIndex) + step)));
        }}
      >
        <svg viewBox={`0 0 ${W} ${H}`} height={H} preserveAspectRatio="none" aria-hidden="true">
          <line x1={0} x2={W} y1={H - 0.5} y2={H - 0.5} stroke="var(--line-2)" strokeWidth={1} />
          <line x1={x(nowIndex)} x2={x(nowIndex)} y1={0} y2={H} stroke="var(--line-2)" strokeWidth={1} />
          <path
            d={path}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={0} y2={H} stroke="var(--text-2)" strokeWidth={1} />}
          <circle
            cx={x(shown)}
            cy={y(values[shown])}
            r={4}
            fill="var(--accent)"
            stroke="var(--surface)"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
      {hover !== null && (
        <div className="tooltip" style={{ left: tooltipLeft }}>
          <div className="tooltip-value tnum">{format(values[hover])}</div>
          <div className="tooltip-label">{formatSimDate(times[hover]).date}</div>
        </div>
      )}
      <div className="chart-axis tnum">
        <span>{formatSimDate(times[0]).short}</span>
        <span>Now</span>
        <span>{formatSimDate(times[times.length - 1]).short}</span>
      </div>
    </figure>
  );
}

const DW = 324;
const DH = 180;
const DPAD = 18;

export function OrbitDiagram({
  orbit,
  trueAnomaly,
  color,
  parentName,
}: {
  orbit: OrbitalElements;
  trueAnomaly: number;
  color: string;
  parentName: string;
}) {
  const e = orbit.eccentricity;
  const a = Math.abs(orbit.semiMajorAxis);
  const points: [number, number][] = [];

  if (e < 1) {
    const b = a * Math.sqrt(1 - e * e);
    for (let i = 0; i <= 180; i++) {
      const E = (i / 180) * 2 * Math.PI;
      points.push([a * (Math.cos(E) - e), b * Math.sin(E)]);
    }
  } else {
    const p = a * (e * e - 1);
    const limit = Math.acos(-1 / e) * 0.92;
    for (let i = 0; i <= 120; i++) {
      const nu = -limit + (2 * limit * i) / 120;
      const r = p / (1 + e * Math.cos(nu));
      points.push([r * Math.cos(nu), r * Math.sin(nu)]);
    }
  }

  const r =
    e < 1 ? (a * (1 - e * e)) / (1 + e * Math.cos(trueAnomaly)) : (a * (e * e - 1)) / (1 + e * Math.cos(trueAnomaly));
  const body: [number, number] = [r * Math.cos(trueAnomaly), r * Math.sin(trueAnomaly)];

  const xs = points.map((p) => p[0]).concat(0, body[0]);
  const ys = points.map((p) => p[1]).concat(0, body[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const scale = Math.min((DW - 2 * DPAD) / (maxX - minX || 1), (DH - 2 * DPAD) / (maxY - minY || 1));
  const ox = DW / 2 - ((minX + maxX) / 2) * scale;
  const oy = DH / 2 + ((minY + maxY) / 2) * scale;
  const px = (v: number) => ox + v * scale;
  const py = (v: number) => oy - v * scale;

  const d = points.map((p, i) => `${i ? "L" : "M"}${px(p[0]).toFixed(1)},${py(p[1]).toFixed(1)}`).join("");
  const peri = a * Math.abs(1 - e);

  return (
    <figure>
      <svg
        className="diagram"
        viewBox={`0 0 ${DW} ${DH}`}
        role="img"
        aria-label={`Orbit shape around ${parentName}, eccentricity ${e.toFixed(3)}`}
      >
        <path d={d} fill="none" stroke="var(--line-2)" strokeWidth={1.5} />
        <line x1={px(0)} x2={px(peri)} y1={py(0)} y2={py(0)} stroke="var(--line)" strokeWidth={1} />
        <circle cx={px(0)} cy={py(0)} r={5} fill={parentName === "Sun" ? "var(--sun)" : "var(--text-2)"} />
        <text x={px(0)} y={py(0) + 18} fill="var(--text-3)" fontSize={11} textAnchor="middle">
          {parentName}
        </text>
        <circle cx={px(peri)} cy={py(0)} r={2} fill="var(--text-3)" />
        <circle cx={px(body[0])} cy={py(body[1])} r={5} fill={color} stroke="var(--surface)" strokeWidth={2} />
      </svg>
      <figcaption className="diagram-caption">
        {e < 1
          ? "Orbit seen from above its plane. The small dot marks closest approach."
          : "Escape path seen from above its plane. The small dot marks closest approach."}
      </figcaption>
    </figure>
  );
}
