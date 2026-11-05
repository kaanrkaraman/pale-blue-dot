import { useEffect, useRef, useState } from "react";
import type { CelestialBodyData } from "../core/types";
import { useSimStore } from "../store";

export function Dot({ body, large }: { body: CelestialBodyData; large?: boolean }) {
  const diamond = body.type === "probe" || body.type === "comet";
  return (
    <span
      className={`dot${diamond ? " diamond" : ""}${large ? " large" : ""}`}
      style={{ backgroundColor: body.color }}
    />
  );
}

const GROUPS: { title: string; type: CelestialBodyData["type"] }[] = [
  { title: "Star", type: "star" },
  { title: "Planets", type: "planet" },
  { title: "Moons", type: "moon" },
  { title: "Dwarf planets", type: "dwarf-planet" },
  { title: "Probes", type: "probe" },
  { title: "Comets", type: "comet" },
];

export function TargetPicker({ body, kind }: { body: CelestialBodyData; kind: string }) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const activeBodies = useSimStore((s) => s.activeBodies);
  const bodyMap = useSimStore((s) => s.bodyMap);
  const showProbes = useSimStore((s) => s.showProbes);
  const showComets = useSimStore((s) => s.showComets);
  const selectBody = useSimStore((s) => s.selectBody);

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    searchRef.current?.focus();
    const onPointer = (e: PointerEvent) => {
      if (!anchorRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const q = query.trim().toLowerCase();
  const visible = activeBodies.filter(
    (b) =>
      (showProbes || b.type !== "probe") &&
      (showComets || b.type !== "comet") &&
      (!q || b.name.toLowerCase().includes(q)),
  );
  const groups = GROUPS.map((g) => ({ ...g, bodies: visible.filter((b) => b.type === g.type) })).filter(
    (g) => g.bodies.length > 0,
  );

  const choose = (id: string) => {
    selectBody(id);
    setOpen(false);
  };

  return (
    <div className="picker-anchor" ref={anchorRef}>
      <button
        type="button"
        className="picker-trigger ghost pressable"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((v) => !v)}
      >
        <Dot body={body} large />
        <span className="body-name">{body.name}</span>
        <svg className="picker-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div className="body-kind">{kind}</div>

      <div className="picker" data-open={open} inert={!open}>
        <input
          className="picker-search"
          placeholder="Search bodies"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && groups[0]) choose(groups[0].bodies[0].id);
          }}
          aria-label="Search bodies"
          ref={searchRef}
        />
        <div className="picker-list" role="listbox">
          {groups.length === 0 && <div className="picker-empty">No match for “{query}”</div>}
          {groups.map((g) => (
            <div key={g.title}>
              <div className="picker-group-title">{g.title}</div>
              {g.bodies.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  role="option"
                  aria-selected={b.id === body.id}
                  aria-current={b.id === body.id}
                  className="picker-item ghost pressable"
                  onClick={() => choose(b.id)}
                >
                  <Dot body={b} />
                  {b.name}
                  {b.type === "moon" && b.parentId && <span className="parent">{bodyMap.get(b.parentId)?.name}</span>}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
