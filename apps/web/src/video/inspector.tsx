import { Button } from "@arture/ui";
import { type Clip, isFootage, isVisual, keyed } from "@arture/video";
import { lazy, Suspense } from "react";
import { type Ctx, command } from "./commands";
import { Head, Section } from "./controls";
import { CaptionProps } from "./inspector/caption";
import { Edges, GreenScreen } from "./inspector/edges";
import { EffectProps } from "./inspector/effects";
import { Entrance } from "./inspector/entrance";
import { LookProps } from "./inspector/look";
import { MaskProps } from "./inspector/mask";
import { Picture } from "./inspector/picture";
import { Placement } from "./inspector/placement";
import { ProjectProps } from "./inspector/project";
import { Sound } from "./inspector/sound";
import { SpeedCurve } from "./inspector/speed-curve";
import { Timing } from "./inspector/timing";
import { TransitionProps } from "./inspector/transition";
import { Words } from "./inspector/words";
import { headIn } from "./playhead";
import { nameOf } from "./timeline/clip";
import { useSession } from "./use-session";

const TitleProps = lazy(() =>
  import("./panel/title-props").then((m) => ({ default: m.TitleProps })),
);
const MusicProps = lazy(() =>
  import("./panel/music-props").then((m) => ({ default: m.MusicProps })),
);
const ShapeProps = lazy(() =>
  import("./panel/shape-props").then((m) => ({ default: m.ShapeProps })),
);
const TextLook = lazy(() => import("./inspector/text-look").then((m) => ({ default: m.TextLook })));
export function Inspector({
  ctx,
  onPanel,
}: {
  ctx: Ctx;
  onPanel: (p: "effects" | "animations") => void;
}) {
  const { session } = ctx;
  useSession(session);
  const { store } = session.tl;
  const cut = session.cut();
  const clips = session.tl.selected.flatMap(
    (id) => cut.tracks.flatMap((t) => t.clips).find((c) => c.id === id) ?? [],
  );
  const clip = clips[0];
  if (!clip) return <ProjectProps session={session} project={cut.project} end={store.end} />;
  if (clips.length > 1) {
    const one = !!clip.group && clips.every((c) => c.group === clip.group);
    const sound = one && clips.every((c) => c.type === "audio");
    const title = one && clips.some((c) => c.type === "text" || c.type === "shape");
    if (!sound && !title) return <Several ctx={ctx} count={clips.length} />;
    const Props = sound ? MusicProps : TitleProps;
    return (
      <Suspense>
        <Props key={clip.group} ctx={ctx} clips={clips} />
      </Suspense>
    );
  }
  const asset = "asset" in clip ? cut.assets[clip.asset] : undefined;
  // what has keys gets one at the playhead instead of a new plain value
  const at = (props: Partial<Clip>) => keyed(clip, props, headIn(session, clip));
  const edit = {
    live: (props: Partial<Clip>) => session.show({ clips: new Map([[clip.id, at(props)]]) }),
    set: (label: string, props: Partial<Clip>) =>
      void session.apply(label, [{ op: "update", id: clip.id, props: at(props) }]),
  };
  return (
    <>
      <Head title={nameOf(clip, asset)} />
      <Section>
        <Timing ctx={ctx} clip={clip} fps={cut.project.fps} />
      </Section>
      {clip.type === "video" && !clip.still && (
        <SpeedCurve key={`${clip.id} speed`} session={session} clip={clip} />
      )}
      <TransitionProps session={session} clip={clip} />
      {clip.type === "text" && (
        <>
          <Words key={clip.id} session={session} clip={clip} {...edit} />
          <Suspense>
            <TextLook key={`${clip.id} look`} clip={clip} {...edit} />
          </Suspense>
        </>
      )}
      {clip.type === "shape" && (
        <Suspense>
          <ShapeProps clip={clip} {...edit} />
        </Suspense>
      )}
      {clip.type === "caption" && <CaptionProps session={session} clip={clip} />}
      {isVisual(clip) && (
        <>
          <Entrance session={session} clip={clip} onMore={() => onPanel("animations")} />
          <Placement session={session} clip={clip} {...edit} />
        </>
      )}
      {isFootage(clip) && (
        <>
          <Picture ctx={ctx} />
          <LookProps key={clip.id} session={session} clip={clip} {...edit} />
          <EffectProps clip={clip} {...edit} onMore={() => onPanel("effects")} />
          <MaskProps session={session} clip={clip} {...edit} />
          <Edges clip={clip} {...edit} />
          <GreenScreen session={session} clip={clip} {...edit} />
        </>
      )}
      {"volume" in clip && asset?.sound && !("still" in clip && clip.still) && (
        <Sound ctx={ctx} clip={clip} {...edit} />
      )}
      {clip.type === "audio" && (
        <Suspense>
          <MusicProps key={clip.id} ctx={ctx} clips={[clip]} />
        </Suspense>
      )}
    </>
  );
}

const MANY = ["group", "ungroup", "duplicate", "delete"];
function Several({ ctx, count }: { ctx: Ctx; count: number }) {
  return (
    <>
      <Head title={`${count} clips`} />
      <Section>
        <p className="text-fg-muted text-xs">Drag one to move them all together.</p>
        <div className="grid grid-cols-2 gap-1">
          {MANY.map((id) => {
            const cmd = command(id);
            return (
              <Button key={id} disabled={!cmd.when?.(ctx)} onClick={() => cmd.run(ctx)}>
                {cmd.icon && (
                  <cmd.icon size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
                )}
                {cmd.label}
              </Button>
            );
          })}
        </div>
      </Section>
    </>
  );
}
