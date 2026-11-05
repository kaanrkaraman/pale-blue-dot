import { useState } from "react";
import { InfoPanel } from "./InfoPanel";
import { SettingsPanel } from "./SettingsPanel";

const TABS = ["Overview", "Settings"] as const;

export function Sidebar() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");

  return (
    <aside className="sidebar">
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            className="tab pressable"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="sidebar-body" role="tabpanel">
        {tab === "Overview" ? <InfoPanel /> : <SettingsPanel />}
      </div>
    </aside>
  );
}
