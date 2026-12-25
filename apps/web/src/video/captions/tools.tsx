import {
  Button,
  cn,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  NumberField,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
  toast,
} from "@arture/ui";
import {
  CAPTIONS_ID,
  captionsOf,
  type TimelineOpInput,
  usualChars,
  usualStyle,
} from "@arture/video";
import { Ellipsis, MoveHorizontal, Search, WrapText } from "lucide-react";
import { type ReactNode, useState } from "react";
import { iconBtn } from "@/editor/toolbar";
import { Slider } from "../controls";
import type { Session } from "../session";
import { saveSubtitles } from "./files";
import { Find } from "./find";

const ic = { size: 15, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

export function Tools({ session, onAgain }: { session: Session; onAgain: () => void }) {
  const [finding, setFinding] = useState(false);
  const many = captionsOf(session.tl).length;
  const run = (label: string, op: TimelineOpInput) => {
    const { errors } = session.apply(label, [op]);
    if (errors[0]) toast("Nothing was changed", { description: errors[0].message });
  };
  return (
    <div className="shrink-0 border-border border-y">
      <div role="toolbar" aria-label="Captions" className="flex h-9 items-center gap-0.5 px-1">
        <Tooltip label="Find and replace">
          <button
            type="button"
            aria-label="Find and replace"
            aria-pressed={finding}
            onClick={() => setFinding(!finding)}
            className={cn(iconBtn, "size-7", finding && "bg-surface-active")}
          >
            <Search {...ic} />
          </button>
        </Tooltip>
        <Tool label="Shift the times" Icon={MoveHorizontal}>
          <Shift session={session} run={run} />
        </Tool>
        <Tool label="Line length" Icon={WrapText}>
          <Length session={session} run={run} />
        </Tool>
        <span className="flex-1 pr-1 text-right text-fg-muted text-xs tabular-nums">
          {many === 1 ? "1 line" : `${many} lines`}
        </span>
        <Menu>
          <MenuTrigger asChild>
            <button type="button" aria-label="More" className={cn(iconBtn, "size-7")}>
              <Ellipsis {...ic} />
            </button>
          </MenuTrigger>
          <MenuContent align="end">
            <MenuItem onSelect={() => void saveSubtitles(session, "srt")}>Save as SRT</MenuItem>
            <MenuItem onSelect={() => void saveSubtitles(session, "vtt")}>
              Save as VTT, with word times
            </MenuItem>
            <MenuSeparator />
            <MenuItem onSelect={onAgain}>Start again</MenuItem>
            <MenuItem
              variant="danger"
              onSelect={() => run("Delete captions", { op: "delete_track", id: CAPTIONS_ID })}
            >
              Delete all captions
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
      {finding && <Find session={session} run={run} />}
    </div>
  );
}

function Tool({
  label,
  Icon,
  children,
}: {
  label: string;
  Icon: typeof Search;
  children: ReactNode;
}) {
  return (
    <Popover>
      <Tooltip label={label}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={label}
            className={cn(iconBtn, "size-7 data-[state=open]:bg-surface-active")}
          >
            <Icon {...ic} />
          </button>
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent align="start" aria-label={label} className="w-60 space-y-2 p-3">
        <p className="font-medium text-xs">{label}</p>
        {children}
      </PopoverContent>
    </Popover>
  );
}

export type Run = (label: string, op: TimelineOpInput) => void;

function Shift({ session, run }: { session: Session; run: Run }) {
  const { fps } = session.tl.store.project;
  const [by, setBy] = useState(Math.round(fps / 5));
  const [rest, setRest] = useState(false);
  const shift = (n: number) =>
    run("Shift captions", {
      op: "shift_captions",
      by: n,
      ...(rest && { from: session.player.frame }),
    });
  return (
    <>
      <div className="flex items-center justify-between text-xs">
        <NumberField label="Frames" glyph="F" value={by} min={1} max={100_000} onCommit={setBy} />
        <span className="shrink-0 text-fg-muted tabular-nums">{(by / fps).toFixed(2)} s</span>
      </div>
      <label className="flex h-7 items-center gap-2 px-2 text-xs">
        <input
          type="checkbox"
          checked={rest}
          onChange={(e) => setRest(e.target.checked)}
          className="size-3.5 accent-(--brand)"
        />
        Only those after the playhead
      </label>
      <div className="grid grid-cols-2 gap-1.5">
        <Button onClick={() => shift(-by)}>Earlier</Button>
        <Button onClick={() => shift(by)}>Later</Button>
      </div>
    </>
  );
}

function Length({ session, run }: { session: Session; run: Run }) {
  const { project, tracks } = session.cut();
  const [chars, setChars] = useState(() =>
    usualChars(project, tracks.find((t) => t.style)?.style ?? usualStyle(project)),
  );
  return (
    <>
      <Slider
        label="Letters"
        value={chars}
        min={4}
        max={60}
        onLive={setChars}
        onCommit={(n) => run("Line length", { op: "remake_captions", chars: n })}
      />
      <p className="text-fg-muted text-xs">
        All lines are made again at about this length. Every word keeps its time.
      </p>
    </>
  );
}
