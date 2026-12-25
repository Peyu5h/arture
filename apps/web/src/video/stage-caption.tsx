import { cn } from "@arture/ui";
import { shown, spokenAt } from "@arture/video";
import { captionBox, captionsAt } from "@arture/video/media";
import { useSyncExternalStore } from "react";
import { choose, typeInto } from "./choose";
import { measure } from "./measure";
import type { Session } from "./session";
import type { Fit } from "./stage/geometry";
import type { Guides } from "./stage/press";
import { drag } from "./timeline/drag";

const NEAR = 6;

// the caption on show; carrying it moves all of them, unless this one has a place of its own
export function StageCaption({
  session,
  fit,
  onGuides,
}: {
  session: Session;
  fit: Fit;
  onGuides: (g: Guides | null) => void;
}) {
  const cut = session.cut();
  const { player, tl } = session;
  const now = () => {
    const frame = Math.min(player.frame, player.end - 1);
    const on = captionsAt(cut, frame).at(-1);
    return on && { ...on, at: frame - on.clip.start + 0.5 };
  };
  // renders again only for another line, or another word when each stands alone
  useSyncExternalStore(player.onFrame, () => {
    const on = now();
    if (!on) return "";
    const alone = on.style.look === "one-word";
    return `${on.clip.id} ${alone ? spokenAt(shown(on.clip), on.at) : ""}`;
  });
  const on = now();
  const box = on && captionBox(measure(), cut.project, on.style, on.clip, on.at);
  if (!on || !box) return null;
  const { clip, style } = on;
  const own = clip.x !== undefined || clip.y !== undefined;

  const carry = (e: React.PointerEvent) => {
    const { w, h } = cut.project;
    const { clientX, clientY } = e;
    let to: { x: number; y: number } | null = null;
    // how far between the margins a side is; with no room to move it stays in the middle
    const part = (from: number, size: number, all: number) => {
      const room = all * (1 - style.margin * 2) - size;
      const at = room < 1 ? 0.5 : (from - all * style.margin) / room;
      return Math.abs(at - 0.5) * room < NEAR / fit.k ? 0.5 : Math.round(at * 1000) / 1000;
    };
    const held = (n: number) => Math.max(0, Math.min(1, n));
    drag(e, {
      move(ev) {
        to = {
          x: held(part(box.x + (ev.clientX - clientX) / fit.k, box.w, w)),
          y: held(part(box.y + (ev.clientY - clientY) / fit.k, box.h, h)),
        };
        onGuides({
          x: to.x === 0.5 ? fit.w / 2 : undefined,
          y: to.y === 0.5 ? fit.h / 2 : undefined,
        });
        session.show(own ? { clips: new Map([[clip.id, to]]) } : { captions: to });
      },
      end(ok) {
        onGuides(null);
        if (!ok || !to) return session.show(null);
        session.apply("Move captions", [
          own ? { op: "update", id: clip.id, props: to } : { op: "caption_style", props: to },
        ]);
      },
    });
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: direct manipulation; the panel and inspector are the keyboard path
    <div
      data-caption={clip.id}
      onPointerDown={(e) => {
        if (e.button) return;
        e.stopPropagation();
        choose(session, clip.id);
        carry(e);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        typeInto(session, clip.id);
      }}
      className={cn(
        "pointer-events-auto absolute cursor-move",
        tl.selected.includes(clip.id) && "outline-1 outline-selection",
      )}
      style={{
        left: box.x * fit.k,
        top: box.y * fit.k,
        width: box.w * fit.k,
        height: box.h * fit.k,
      }}
    />
  );
}
