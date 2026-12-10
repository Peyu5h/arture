"use client";

import type { Engine } from "@arture/engine";
import type { Node } from "@arture/schema";
import { cn } from "@arture/ui";
import {
  Circle,
  Eye,
  EyeOff,
  Frame,
  Image,
  Lock,
  LockOpen,
  Spline,
  Square,
  Type,
} from "lucide-react";
import type { UiState, Viewport } from "./viewport";

const ICON = {
  frame: Frame,
  rect: Square,
  ellipse: Circle,
  text: Type,
  image: Image,
  path: Spline,
  group: Frame,
} as const;
const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;

// top of the stack first, like every design tool
export function Layers({
  engine,
  pageId,
  vp,
  ui,
}: {
  engine: Engine;
  pageId: string;
  vp: Viewport;
  ui: UiState;
}) {
  const rows: [Node, number][] = [];
  const walk = (parent: string, depth: number) => {
    for (const id of [...engine.store.childIds(parent)].reverse()) {
      const n = engine.store.get(id);
      if (!n) continue;
      rows.push([n, depth]);
      if (n.type === "frame" || n.type === "group") walk(id, depth + 1);
    }
  };
  walk(pageId, 0);

  return (
    <section aria-label="Layers" className="flex min-h-0 flex-1 flex-col">
      <h2 className="px-3 pt-3 pb-1.5 font-medium text-xs">Layers</h2>
      {rows.length === 0 ? (
        <p className="px-3 text-fg-subtle text-xs">
          Shapes, text and images you add are listed here.
        </p>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-3">
          {rows.map(([n, depth]) => {
            const Icon = ICON[n.type as keyof typeof ICON] ?? Square;
            const on = ui.selection.includes(n.id);
            const toggle = (props: Partial<Node>) =>
              vp.apply("Layer", [{ op: "update", id: n.id, props }]);
            return (
              <li
                key={n.id}
                className={cn(
                  "group flex h-7 items-center gap-1.5 rounded-sm pr-1 text-xs",
                  on
                    ? "bg-selection/12 text-fg"
                    : "text-fg-muted hover:bg-surface-hover hover:text-fg",
                  !n.visible && "opacity-50",
                )}
                style={{ paddingLeft: 8 + depth * 14 }}
              >
                <button
                  type="button"
                  onClick={(e) =>
                    engine.select(
                      e.shiftKey
                        ? on
                          ? ui.selection.filter((s) => s !== n.id)
                          : [...ui.selection, n.id]
                        : [n.id],
                    )
                  }
                  className="flex h-full min-w-0 flex-1 items-center gap-1.5 text-left focus-visible:outline-none"
                >
                  <Icon {...ic} className="shrink-0" />
                  <span className="truncate">{n.name ?? n.type}</span>
                </button>
                <button
                  type="button"
                  aria-label={n.locked ? "Unlock" : "Lock"}
                  onClick={() => toggle({ locked: !n.locked })}
                  className={cn(
                    "grid size-5 place-items-center rounded-xs hover:bg-surface-active focus-visible:opacity-100",
                    !n.locked && "opacity-0 group-hover:opacity-100",
                  )}
                >
                  {n.locked ? (
                    <Lock size={12} strokeWidth={1.5} />
                  ) : (
                    <LockOpen size={12} strokeWidth={1.5} />
                  )}
                </button>
                <button
                  type="button"
                  aria-label={n.visible ? "Hide" : "Show"}
                  onClick={() => toggle({ visible: !n.visible })}
                  className={cn(
                    "grid size-5 place-items-center rounded-xs hover:bg-surface-active focus-visible:opacity-100",
                    n.visible && "opacity-0 group-hover:opacity-100",
                  )}
                >
                  {n.visible ? (
                    <Eye size={12} strokeWidth={1.5} />
                  ) : (
                    <EyeOff size={12} strokeWidth={1.5} />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
