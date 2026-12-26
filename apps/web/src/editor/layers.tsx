"use client";

import type { Engine } from "@arture/engine";
import type { Node } from "@arture/schema";
import { cn } from "@arture/ui";
import {
  ChevronRight,
  Circle,
  Eye,
  EyeOff,
  Frame,
  Group,
  Image,
  Lock,
  LockOpen,
  Spline,
  Square,
  Type,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { nameOf } from "./name-of";
import type { UiState, Viewport } from "./viewport";

const ICON = {
  frame: Frame,
  rect: Square,
  ellipse: Circle,
  text: Type,
  image: Image,
  path: Spline,
  group: Group,
} as const;
const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;

const isParent = (n: Node) => n.type === "frame" || n.type === "group";

const hasWords = (engine: Engine, id: string) =>
  engine.store.descendants(id).some((d) => {
    const type = engine.store.get(d)?.type;
    return type === "text" || type === "image";
  });
const flipped = (set: ReadonlySet<string>, nodes: Node[]) => {
  const next = new Set(set);
  for (const { id } of nodes) if (!next.delete(id)) next.add(id);
  return next;
};

// top of the stack first, like every design tool
const DRAG = "application/x-arture-layer";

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
  // a drawing starts closed: its parts say little. what is in here is the other way round
  const [turned, setTurned] = useState<ReadonlySet<string>>(new Set());
  const isOpen = (n: Node) => turned.has(n.id) !== hasWords(engine, n.id);
  const rows: [Node, number][] = [];
  const walk = (parent: string, depth: number) => {
    for (const id of [...engine.store.childIds(parent)].reverse()) {
      const n = engine.store.get(id);
      if (!n) continue;
      rows.push([n, depth]);
      if (isParent(n) && isOpen(n)) walk(id, depth + 1);
    }
  };
  walk(pageId, 0);
  const [editing, setEditing] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const open = useRef(isOpen);
  open.current = isOpen;
  const last = ui.selection.at(-1);
  // selecting on the canvas brings the row into view, and opens its parents
  useEffect(() => {
    if (!last) return;
    const shut: Node[] = [];
    let p = engine.store.get(engine.store.get(last)?.parentId ?? "");
    while (p && p.id !== pageId) {
      if (!open.current(p)) shut.push(p);
      p = engine.store.get(p.parentId ?? "");
    }
    if (shut.length) setTurned((t) => flipped(t, shut));
    requestAnimationFrame(() => {
      const ul = list.current;
      const row = ul?.querySelector(`[data-id="${CSS.escape(last)}"]`);
      if (!ul || !row) return;
      // the list alone: scrollIntoView would take a phone's whole panel along
      const [box, r] = [ul.getBoundingClientRect(), row.getBoundingClientRect()];
      ul.scrollTop += Math.min(0, r.top - box.top) + Math.max(0, r.bottom - box.bottom);
    });
  }, [last, engine, pageId]);
  // rows are drawn top first, so dropping above a row puts the layer in front of it
  const drop = (dragged: string, target: Node) => {
    const d = engine.store.get(dragged);
    if (!d || d.id === target.id || d.parentId !== target.parentId) return;
    vp.apply("Reorder", [{ op: "reorder", id: d.id, to: { after: target.id } }]);
  };

  return (
    <section aria-label="Layers" className="flex min-h-0 flex-1 flex-col">
      <h2 className="px-3 pt-2.5 pb-1.5 font-medium text-xs">Layers</h2>
      {rows.length === 0 ? (
        <p className="px-3 text-fg-subtle text-xs">
          Shapes, text and images you add are listed here.
        </p>
      ) : (
        <ul
          ref={list}
          onPointerLeave={() => vp.setHover(null)}
          className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-3"
        >
          {rows.map(([n, depth]) => {
            const Icon = ICON[n.type as keyof typeof ICON] ?? Square;
            const on = ui.selection.includes(n.id);
            const toggle = (props: Partial<Node>) =>
              vp.apply("Layer", [{ op: "update", id: n.id, props }]);
            return (
              <li
                key={n.id}
                data-id={n.id}
                onPointerEnter={() => vp.setHover(n.id)}
                draggable={editing !== n.id}
                onDragStart={(e) => {
                  e.dataTransfer.setData(DRAG, n.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e) => {
                  if (!e.dataTransfer.types.includes(DRAG)) return;
                  e.preventDefault();
                  setOver(n.id);
                }}
                onDragLeave={() => setOver((o) => (o === n.id ? null : o))}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver(null);
                  drop(e.dataTransfer.getData(DRAG), n);
                }}
                className={cn(
                  "group flex h-7 items-center gap-1 rounded-sm pr-1 text-xs has-focus-visible:outline-2 has-focus-visible:outline-ring has-focus-visible:-outline-offset-2",
                  over === n.id && "shadow-[inset_0_2px_0_var(--selection)]",
                  on
                    ? "bg-selection/12 text-fg"
                    : "text-fg-muted hover:bg-surface-hover hover:text-fg",
                  !n.visible && "opacity-50",
                )}
                style={{ paddingLeft: 2 + depth * 14 }}
              >
                {isParent(n) ? (
                  <button
                    type="button"
                    aria-label={isOpen(n) ? "Collapse" : "Expand"}
                    aria-expanded={isOpen(n)}
                    onClick={() => setTurned((t) => flipped(t, [n]))}
                    className="grid size-5 shrink-0 place-items-center rounded-xs text-fg-subtle hover:bg-surface-active hover:text-fg"
                  >
                    <ChevronRight
                      size={12}
                      strokeWidth={1.5}
                      className={cn(
                        "transition-transform duration-(--duration-fast)",
                        isOpen(n) && "rotate-90",
                      )}
                    />
                  </button>
                ) : (
                  <span className="size-5 shrink-0" />
                )}
                {editing === n.id ? (
                  <input
                    aria-label="Layer name"
                    // biome-ignore lint/a11y/noAutofocus: rename starts from a double click on this row
                    autoFocus
                    defaultValue={nameOf(n)}
                    onFocus={(e) => e.currentTarget.select()}
                    onBlur={(e) => {
                      const name = e.target.value.trim();
                      if (name && name !== n.name)
                        vp.apply("Rename", [{ op: "update", id: n.id, props: { name } }]);
                      setEditing(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                      if (e.key === "Escape") setEditing(null);
                    }}
                    className="h-6 min-w-0 flex-1 rounded-xs border border-ring bg-surface px-1 text-xs outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onDoubleClick={() => setEditing(n.id)}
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
                    <span className="truncate">{nameOf(n)}</span>
                  </button>
                )}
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
