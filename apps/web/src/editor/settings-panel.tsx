"use client";

import type { Engine } from "@arture/engine";
import { SegmentedControl } from "@arture/ui";
import { X } from "lucide-react";
import { useState } from "react";
import { Inspector } from "./inspector";
import { Layers } from "./layers";
import type { UiState, Viewport } from "./viewport";

type View = "settings" | "layers";

// everything there is to set by hand, when someone asks for it
export function SettingsPanel({
  onClose,
  ...p
}: {
  engine: Engine;
  pageId: string;
  vp: Viewport;
  ui: UiState;
  onClose: () => void;
}) {
  const [view, setView] = useState<View>("settings");
  return (
    <>
      <header className="flex h-10 shrink-0 items-center justify-between border-border border-b pr-1.5 pl-2">
        <SegmentedControl
          label="Panel"
          value={view}
          items={[
            { value: "settings", label: "Settings" },
            { value: "layers", label: "Layers" },
          ]}
          onChange={setView}
        />
        <button
          type="button"
          aria-label="Close settings"
          onClick={onClose}
          className="grid size-7 place-items-center rounded-sm text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
        >
          <X size={14} strokeWidth={1.5} />
        </button>
      </header>
      {view === "layers" ? (
        <Layers {...p} />
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <Inspector {...p} />
        </div>
      )}
    </>
  );
}
