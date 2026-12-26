"use client";

import type { Engine } from "@arture/engine";
import type { Node } from "@arture/schema";
import { Button, Tooltip } from "@arture/ui";
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceAround,
  type LucideIcon,
} from "lucide-react";
import { type Align, align, canGroup, distribute, group } from "./arrange";
import { Section } from "./panel-parts";
import { Slider } from "./slider";
import type { Viewport } from "./viewport";

const ic = { size: 15, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;
const ALIGN: [how: Align, label: string, Icon: LucideIcon][] = [
  ["left", "Align left", AlignStartVertical],
  ["center", "Align centre", AlignCenterVertical],
  ["right", "Align right", AlignEndVertical],
  ["top", "Align top", AlignStartHorizontal],
  ["middle", "Align middle", AlignCenterHorizontal],
  ["bottom", "Align bottom", AlignEndHorizontal],
];

// what can be done with more than one layer at a time
export function SeveralProps({
  nodes,
  engine,
  pageId,
  vp,
}: {
  nodes: Node[];
  engine: Engine;
  pageId: string;
  vp: Viewport;
}) {
  const few = nodes.length < 3;
  return (
    <>
      <Section title="Arrange">
        <div className="grid grid-cols-6 gap-1">
          {ALIGN.map(([how, label, Icon]) => (
            <Tooltip key={how} label={label}>
              <button
                type="button"
                aria-label={label}
                onClick={() => align(vp, engine, pageId, how)}
                className="grid h-7 place-items-center rounded-sm border border-border text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
              >
                <Icon {...ic} />
              </button>
            </Tooltip>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <Button
            size="sm"
            className="px-0"
            disabled={few}
            onClick={() => distribute(vp, engine, "x")}
          >
            <AlignHorizontalSpaceAround {...ic} />
            Space across
          </Button>
          <Button
            size="sm"
            className="px-0"
            disabled={few}
            onClick={() => distribute(vp, engine, "y")}
          >
            <AlignVerticalSpaceAround {...ic} />
            Space down
          </Button>
        </div>
        <Button
          size="sm"
          className="w-full"
          disabled={!canGroup(engine)}
          onClick={() => group(vp, engine)}
        >
          Group
        </Button>
      </Section>
      <Section title="Look">
        <Slider
          label="Opacity"
          min={0}
          max={100}
          value={Math.round(nodes[0]!.opacity * 100)}
          onMove={(v) => {
            for (const n of nodes) vp.setPreview(n.id, { opacity: v / 100 });
          }}
          onChange={(v) => {
            for (const n of nodes) vp.setPreview(n.id, null);
            vp.apply(
              "Opacity",
              nodes.map((n) => ({ op: "update", id: n.id, props: { opacity: v / 100 } })),
            );
          }}
        />
      </Section>
    </>
  );
}
