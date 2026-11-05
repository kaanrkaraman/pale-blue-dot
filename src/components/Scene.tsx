import { useEffect, useRef, useState } from "react";
import { ScaleBar } from "./ScaleBar";
import { ZoomControls } from "./ZoomControls";

const IDLE_MS = 2500;

export function Scene({ children }: { children: React.ReactNode }) {
  const [idle, setIdle] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const wake = () => {
    setIdle(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setIdle(true), IDLE_MS);
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <main className="scene" data-idle={idle} onPointerMove={wake} onPointerDown={wake} onWheel={wake}>
      {children}
      <ScaleBar />
      <ZoomControls />
    </main>
  );
}
