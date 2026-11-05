import { useCallback, useMemo } from "react";
import { useSimStore } from "../store";
import { SPEED_STEPS } from "../store/useSimStore";
import { formatSimDate } from "../utils/date";
import { formatSpeed } from "../utils/format";

function Icon({ children, filled }: { children: React.ReactNode; filled?: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function TimeControls() {
  const speed = useSimStore((s) => s.speed);
  const paused = useSimStore((s) => s.paused);
  const simTime = useSimStore((s) => s.simTime);
  const viewMode = useSimStore((s) => s.viewMode);
  const sidebarOpen = useSimStore((s) => s.rightPanelOpen);

  const slowDown = useSimStore((s) => s.slowDown);
  const togglePause = useSimStore((s) => s.togglePause);
  const speedUp = useSimStore((s) => s.speedUp);
  const setSpeed = useSimStore((s) => s.setSpeed);
  const resetToNow = useSimStore((s) => s.resetToNow);
  const stepTime = useSimStore((s) => s.stepTime);
  const toggleViewMode = useSimStore((s) => s.toggleViewMode);
  const toggleSidebar = useSimStore((s) => s.toggleRightPanel);

  const speedIndex = useMemo(() => {
    let closest = 0;
    let minDiff = Math.abs(speed - SPEED_STEPS[0]);
    for (let i = 1; i < SPEED_STEPS.length; i++) {
      const diff = Math.abs(speed - SPEED_STEPS[i]);
      if (diff < minDiff) {
        minDiff = diff;
        closest = i;
      }
    }
    return closest;
  }, [speed]);

  const handleSpeedSlider = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setSpeed(SPEED_STEPS[parseInt(e.target.value, 10)]),
    [setSpeed],
  );

  const date = formatSimDate(simTime);
  const stepAmount = Math.max(speed * 10, 1);
  const percent = (speedIndex / (SPEED_STEPS.length - 1)) * 100;

  return (
    <footer className="bottom-bar">
      <div className="bar-left">
        <button
          type="button"
          className="round-btn ghost pressable"
          onClick={() => stepTime(-stepAmount)}
          aria-label="Step backward"
        >
          <Icon>
            <polygon points="19,20 9,12 19,4" />
            <line x1="5" y1="19" x2="5" y2="5" />
          </Icon>
        </button>
        <button type="button" className="round-btn ghost pressable" onClick={slowDown} aria-label="Slower (-)">
          <Icon>
            <polygon points="19,20 9,12 19,4" />
          </Icon>
        </button>
        <button
          type="button"
          className="round-btn play pressable"
          onClick={togglePause}
          aria-label={paused ? "Play (Space)" : "Pause (Space)"}
        >
          {paused ? (
            <Icon filled>
              <polygon points="7,4 20,12 7,20" />
            </Icon>
          ) : (
            <Icon filled>
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </Icon>
          )}
        </button>
        <button type="button" className="round-btn ghost pressable" onClick={speedUp} aria-label="Faster (+)">
          <Icon>
            <polygon points="5,4 15,12 5,20" />
          </Icon>
        </button>
        <button
          type="button"
          className="round-btn ghost pressable"
          onClick={() => stepTime(stepAmount)}
          aria-label="Step forward"
        >
          <Icon>
            <polygon points="5,4 15,12 5,20" />
            <line x1="19" y1="5" x2="19" y2="19" />
          </Icon>
        </button>
        <div className="rate">
          <input
            type="range"
            className="rate-slider"
            min={0}
            max={SPEED_STEPS.length - 1}
            value={speedIndex}
            onChange={handleSpeedSlider}
            aria-label="Simulation speed"
            style={{ "--p": `${percent}%` } as React.CSSProperties}
          />
          <span className="rate-value tnum">{formatSpeed(speed)}</span>
        </div>
      </div>

      <div className="datetime">
        <span className="date tnum">{date.date}</span>
        <span className="time tnum">{date.time} UTC</span>
      </div>

      <div className="bar-right">
        <button type="button" className="text-btn ghost pressable" onClick={resetToNow}>
          Now
        </button>
        <div className="view-switch">
          <button
            type="button"
            className="pressable"
            aria-pressed={viewMode === "2d"}
            onClick={viewMode === "2d" ? undefined : toggleViewMode}
          >
            2D
          </button>
          <button
            type="button"
            className="pressable"
            aria-pressed={viewMode === "3d"}
            onClick={viewMode === "3d" ? undefined : toggleViewMode}
          >
            3D
          </button>
        </div>
        <button
          type="button"
          className="round-btn ghost pressable"
          onClick={toggleSidebar}
          aria-pressed={sidebarOpen}
          aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
        >
          <Icon>
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <line x1="15" y1="4" x2="15" y2="20" />
          </Icon>
        </button>
        <a
          href="https://github.com/kaanrkaraman/pale-blue-dot"
          target="_blank"
          rel="noopener noreferrer"
          className="round-btn ghost pressable"
          aria-label="View source on GitHub"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
            <title>GitHub</title>
            <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.042-1.416-4.042-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
          </svg>
        </a>
      </div>
    </footer>
  );
}
