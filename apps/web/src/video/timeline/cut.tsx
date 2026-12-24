import {
  cn,
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@arture/ui";
import { type Clip, clock, type TransitionType } from "@arture/video";
import { Blend, Plus, Trash2 } from "lucide-react";
import type { Session } from "../session";
import { cutOf, setTransition, TRANSITIONS } from "../transitions";
import type { ViewState } from "./view";

const SIZE = 16;
const LENGTHS = [0.25, 0.5, 1, 2];
const ic = { size: 10, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

// the place where two clips touch: shows the transition there, or offers one
export function CutHandle({
  session,
  clip,
  state,
}: {
  session: Session;
  clip: Clip;
  state: ViewState;
}) {
  const { scale, from, to } = state;
  const cut = cutOf(session, clip);
  const x = clip.start * scale;
  if (!cut || x < from || x > to) return null;
  const { before, join, most } = cut;
  // no room for it beside the trim handles
  if (!join && most * scale < 28) return null;
  const { fps } = session.tl.store.project;
  const wanted = "transition" in clip ? clip.transition : undefined;
  const width = Math.max(SIZE, (join?.dur ?? 0) * scale);
  const near = [before.id, clip.id].some((id) => session.tl.selected.includes(id));
  const set = (type: TransitionType, dur = wanted?.dur ?? Math.round(fps / 2)) =>
    setTransition(session, clip, { type, dur });
  const name = TRANSITIONS.find((t) => t.value === join?.type)?.label;

  return (
    <Menu>
      <MenuTrigger
        data-cut={clip.id}
        aria-label={`${name ?? "Add a transition"}, at ${clock(clip.start / fps)}`}
        title={name ?? "Add a transition"}
        onPointerDown={(e) => e.stopPropagation()}
        className={cn(
          "absolute bottom-0.5 z-10 grid place-items-center rounded-sm border border-border-control bg-surface-raised text-fg transition-opacity duration-(--duration-fast) hover:bg-surface-hover focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active data-[state=open]:border-selection data-[state=open]:opacity-100",
          !join && !near && "opacity-0 group-hover/lane:opacity-100",
        )}
        style={{
          left: join ? (join.from + join.dur / 2) * scale : x,
          width,
          height: SIZE,
          translate: "-50%",
        }}
      >
        {join ? <Blend {...ic} /> : <Plus {...ic} />}
      </MenuTrigger>
      <MenuContent align="center" className="min-w-48">
        <MenuLabel>Transition</MenuLabel>
        <MenuRadioGroup value={join?.type ?? ""} onValueChange={(v) => set(v as TransitionType)}>
          {TRANSITIONS.map((t) => (
            <MenuRadioItem key={t.value} value={t.value} onSelect={(e) => e.preventDefault()}>
              {t.label}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
        <MenuSeparator />
        <MenuLabel>Length</MenuLabel>
        <MenuRadioGroup
          value={String((join?.dur ?? 0) / fps)}
          onValueChange={(v) => join && set(join.type, Math.round(Number(v) * fps))}
        >
          {LENGTHS.map((s) => (
            <MenuRadioItem
              key={s}
              value={String(Math.round(s * fps) / fps)}
              disabled={!join || Math.round(s * fps) > most}
              onSelect={(e) => e.preventDefault()}
            >
              {s} s
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
        {join && (
          <>
            <MenuSeparator />
            <MenuItem variant="danger" onSelect={() => setTransition(session, clip, null)}>
              <Trash2 strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
              Remove
            </MenuItem>
          </>
        )}
      </MenuContent>
    </Menu>
  );
}
