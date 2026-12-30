import { cn, Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger, Tooltip } from "@arture/ui";
import { timecode } from "@arture/video";
import { Ellipsis, Minus, Pause, Play, Plus, SkipBack, SkipForward } from "lucide-react";
import { useRef, useSyncExternalStore } from "react";
import { keyLabel } from "@/editor/key-label";
import { iconBtn } from "@/editor/toolbar";
import { type Ctx, command } from "./commands";
import { MenuItems } from "./menu-items";
import { useFrame, usePlaying, useSession } from "./use-session";

const ic = { size: 16, strokeWidth: 1.25, absoluteStrokeWidth: true, "aria-hidden": true } as const;

export function Transport({ ctx }: { ctx: Ctx }) {
  const { session, view } = ctx;
  const { player, tl } = session;
  const now = useRef<HTMLSpanElement>(null);
  useSession(session);
  const { playing, loop } = usePlaying(session);
  const { snap } = useSyncExternalStore(view.subscribe, view.getState, view.getState);
  const { fps } = tl.store.project;
  const { end } = tl.store;
  useFrame(session, now, (el, f) => {
    const text = timecode(Math.floor(Math.min(f, end)), fps);
    if (el.textContent !== text) el.textContent = text;
  });

  return (
    <div
      role="toolbar"
      aria-label="Timeline tools"
      className="grid h-11 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 border-border border-b bg-surface px-2"
    >
      <div className="flex items-center gap-0.5">
        <Tool ctx={ctx} id="split" />
        <Tool ctx={ctx} id="trim-start" className="max-sm:hidden" />
        <Tool ctx={ctx} id="trim-end" className="max-sm:hidden" />
        <Tool ctx={ctx} id="freeze" className="max-lg:hidden" />
        <Tool ctx={ctx} id="reverse" className="max-lg:hidden" />
        <Tool ctx={ctx} id="marker" className="max-lg:hidden" />
        <Tool ctx={ctx} id="duplicate" className="max-md:hidden" />
        <Tool ctx={ctx} id="delete" />
        <More ctx={ctx} />
      </div>
      <div className="flex items-center gap-0.5">
        <Tooltip label="Go to the start" keys="Home" side="top">
          <button
            type="button"
            aria-label="Go to the start"
            disabled={!end}
            onClick={() => player.seek(0)}
            className={iconBtn}
          >
            <SkipBack {...ic} />
          </button>
        </Tooltip>
        <Tooltip label={playing ? "Pause" : "Play"} keys="Space" side="top">
          <button
            type="button"
            aria-label={playing ? "Pause" : "Play"}
            disabled={!end}
            onClick={() => player.toggle()}
            className={iconBtn}
          >
            {playing ? (
              <Pause {...ic} size={20} fill="currentColor" strokeWidth={0} />
            ) : (
              <Play {...ic} size={20} fill="currentColor" strokeWidth={0} />
            )}
          </button>
        </Tooltip>
        <Tooltip label="Go to the end" keys="End" side="top">
          <button
            type="button"
            aria-label="Go to the end"
            disabled={!end}
            onClick={() => player.seek(end)}
            className={iconBtn}
          >
            <SkipForward {...ic} />
          </button>
        </Tooltip>
        <p className="ml-2 whitespace-nowrap font-mono text-xs tabular-nums">
          <span ref={now} data-time>
            {timecode(player.frame, fps)}
          </span>
          <span data-length className="text-fg-subtle max-sm:hidden">
            {" / "}
            {timecode(end, fps)}
          </span>
        </p>
      </div>
      <div className="flex items-center justify-end gap-0.5">
        <Tool ctx={ctx} id="loop" on={loop} className="max-md:hidden" />
        <Tool ctx={ctx} id="snap" on={snap} className="max-md:hidden" />
        <span className="mx-1 h-5 w-px bg-border max-md:hidden" />
        <button
          type="button"
          aria-label="Zoom the timeline out"
          onClick={() => view.zoom(1 / 1.5)}
          className={cn(iconBtn, "max-sm:hidden")}
        >
          <Minus {...ic} size={14} />
        </button>
        <Tooltip label="Fit the whole edit" keys={keyLabel("Shift 1") ?? ""} side="top">
          <button
            type="button"
            onClick={() => view.fit(end)}
            className="h-8 rounded-sm px-2 text-xs hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
          >
            Fit
          </button>
        </Tooltip>
        <button
          type="button"
          aria-label="Zoom the timeline in"
          onClick={() => view.zoom(1.5)}
          className={cn(iconBtn, "max-sm:hidden")}
        >
          <Plus {...ic} size={14} />
        </button>
      </div>
    </div>
  );
}

function Tool({
  ctx,
  id,
  on,
  className,
}: {
  ctx: Ctx;
  id: string;
  on?: boolean;
  className?: string;
}) {
  const cmd = command(id);
  const Icon = cmd.icon!;
  // whether there is something to split depends on the playhead, so this follows it
  const ready = useSyncExternalStore(ctx.session.player.onFrame, () => cmd.when?.(ctx) ?? true);
  return (
    <Tooltip label={cmd.label} keys={keyLabel(cmd.keys) ?? ""} side="top">
      <button
        type="button"
        aria-label={cmd.label}
        {...(on !== undefined && { "aria-pressed": on })}
        disabled={!ready}
        onClick={() => cmd.run(ctx)}
        className={cn(
          iconBtn,
          on && "bg-surface-active",
          on === false && "text-fg-subtle",
          className,
        )}
      >
        <Icon {...ic} />
      </button>
    </Tooltip>
  );
}

// what there is no room for beside the others on a small screen
const REST = [
  "trim-start",
  "trim-end",
  "freeze",
  "?reverse",
  "?transition",
  "-",
  "copy",
  "paste",
  "?paste-settings",
  "duplicate",
  "?replace",
  "?detach",
  "?group",
  "?ungroup",
  "-",
  "marker",
  "range-start",
  "range-end",
  "?range-clear",
  "loop",
  "snap",
];
const More = ({ ctx }: { ctx: Ctx }) => (
  <Menu>
    <MenuTrigger aria-label="More tools" className={cn(iconBtn, "lg:hidden")}>
      <Ellipsis {...ic} />
    </MenuTrigger>
    <MenuContent align="start" className="max-h-[60dvh] min-w-56 overflow-y-auto">
      <MenuItems ctx={ctx} ids={REST} Item={MenuItem} Line={MenuSeparator} />
    </MenuContent>
  </Menu>
);
