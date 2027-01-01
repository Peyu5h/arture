import { type Cut, endOf } from "@arture/video";
import { useTheme } from "next-themes";
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import type { Ctx } from "../commands";
import { useFrame, usePlaying, useSession } from "../use-session";
import { useDrop } from "./drop";
import { enclose, scrub } from "./lane";
import { TimelineMenu } from "./menu";
import { pinch } from "./pinch";
import { Marks, Ruler } from "./ruler";
import { TrackRow } from "./track";
import { HEAD, RULER } from "./view";

export function Timeline({ ctx }: { ctx: Ctx }) {
  const { session, view } = ctx;
  const scroller = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLSpanElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const version = useSession(session);
  const state = useSyncExternalStore(view.subscribe, view.getState, view.getState);
  const { playing } = usePlaying(session);
  const { resolvedTheme } = useTheme();
  const { gesture } = session;
  const cut = session.cut();
  const { fps } = cut.project;
  const { end } = session.tl.store;

  useEffect(() => view.attach(scroller.current!), [view]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a wider timeline is fitted again
  useEffect(() => view.fit(end, false), [view, end, state.width]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs after the zoom has been laid out
  useLayoutEffect(() => view.settle(), [view, state.scale]);

  // ctrl or a pinch zooms; it needs a listener that may cancel the page's own zoom
  useEffect(() => {
    const el = scroller.current!;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      view.zoom(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.004)), e.clientX);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [view]);

  useEffect(() => pinch(scroller.current!, view), [view]);

  const move = (el: HTMLElement, f: number) => {
    el.style.transform = `translateX(${Math.round(f * view.getState().scale)}px)`;
  };
  useFrame(session, line, (el, f) => {
    move(el, f);
    if (playing) view.follow(f);
  });
  useFrame(session, head, move);

  const drop = useDrop(session, view);
  const rows = [...cut.tracks].reverse().filter((t) => t.kind === "visual");
  const sounds = cut.tracks.filter((t) => t.kind === "audio");
  const said = cut.tracks.filter((t) => t.kind === "caption");
  const nameOf = (t: Cut["tracks"][number]) => {
    if (t.kind === "caption") return "captions";
    const [name, all] = t.kind === "audio" ? ["sound", sounds] : ["picture", rows];
    return `${name} track ${all.indexOf(t) + 1}`;
  };
  // captions may run on past the end of the film
  const last = Math.max(end, ...said.flatMap((t) => t.clips.slice(-1).map(endOf)));
  const width = Math.max(state.width, (last + fps * 4) * state.scale, state.to - 1024);

  return (
    <TimelineMenu ctx={ctx}>
      <section
        ref={scroller}
        aria-label="Timeline"
        data-version={version}
        className="relative min-h-0 flex-1 select-none overflow-auto overscroll-contain bg-surface"
        {...drop}
      >
        {/* biome-ignore lint/a11y/noStaticElementInteractions: scrubbing by pointer; arrows and home do it by key */}
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: same */}
        <div
          className="relative flex min-h-full flex-col"
          style={{ width: width + HEAD }}
          onPointerDown={(e) => {
            if (e.button || e.pointerType === "touch") return;
            if ((e.target as HTMLElement).closest("button")) return;
            enclose(e, session, view, box.current!);
          }}
          onClick={(e) => {
            // a tap on empty space; a drag there scrolls
            if ((e.nativeEvent as PointerEvent).pointerType !== "touch") return;
            if ((e.target as HTMLElement).closest("button,[data-clip]")) return;
            session.tl.select([]);
            session.player.seek(view.frameAt(e.clientX));
          }}
        >
          <div
            className="sticky top-0 z-30 flex shrink-0 border-border border-b bg-surface"
            style={{ height: RULER }}
          >
            <div
              className="sticky left-0 z-10 shrink-0 border-border border-r bg-surface"
              style={{ width: HEAD }}
            />
            <div
              className="relative min-w-0 flex-1 touch-none"
              data-ruler
              onPointerDown={(e) => {
                if (e.button) return;
                e.stopPropagation();
                scrub(e, session, view);
              }}
            >
              <Ruler scale={state.scale} fps={fps} from={state.from} to={state.to} />
              <Marks session={session} view={view} />
              <div ref={head} className="pointer-events-none absolute top-0 left-0">
                <span className="absolute -left-[5px] bottom-[-23px] h-3 w-[11px] rounded-[3px_3px_6px_6px] bg-selection" />
              </div>
            </div>
          </div>

          <div className="flex-1 pt-2 pb-6">
            {[...said, ...rows, ...sounds].map((t) => (
              <TrackRow
                key={t.id}
                track={t}
                name={nameOf(t)}
                cut={cut}
                session={session}
                view={view}
                state={state}
                theme={resolvedTheme}
              />
            ))}
          </div>

          {gesture?.guide !== undefined && (
            <span
              className="pointer-events-none absolute inset-y-0 z-10 w-px bg-selection/70"
              style={{ left: HEAD + gesture.guide * state.scale }}
            />
          )}
          <span
            ref={box}
            hidden
            className="pointer-events-none absolute z-20 border border-selection bg-selection/10"
          />
          <div
            ref={line}
            data-playhead
            className="pointer-events-none absolute inset-y-0 z-10 w-px bg-selection"
            style={{ left: HEAD, top: RULER }}
          />
        </div>
      </section>
    </TimelineMenu>
  );
}
