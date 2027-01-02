import { applyOps, type Engine, LOCAL, type Origin, sourceSize } from "@arture/engine";
import type { NodeOf, PhotoEdit } from "@arture/schema";
import { editPhoto } from "@/lib/edit-photo";
import { images } from "@/lib/images";
import { sample, subjectBox } from "@/lib/pixels";
import { hasShape, placeCutout, placeExpanded, ratioFor } from "./edit-place";

type Kind = PhotoEdit["edit"];
export type Job =
  | { state: "busy"; edit: Kind; by: Origin; stop: () => void }
  | { state: "done"; edit: Kind; url: string }
  | { state: "error"; edit: Kind; error: string };

// edits under way and how they ended, by layer: they outlive the panel that started them
const jobs = new Map<string, Job>();
const listeners = new Set<() => void>();
const set = (id: string, job?: Job) => {
  if (job) jobs.set(id, job);
  else jobs.delete(id);
  for (const l of listeners) l();
};
export const photoJobs = {
  get: (id: string) => jobs.get(id),
  stop(by: Origin) {
    for (const j of jobs.values()) if (j.state === "busy" && j.by === by) j.stop();
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

const LABEL: Record<Kind, string> = {
  cutout: "Remove background",
  erase: "Erase from photo",
  expand: "Expand photo",
  enhance: "Enhance photo",
};
// library drawings are image layers too, and there is no photo in them to edit
export const isPhoto = (n: NodeOf<"image">) =>
  !/\.svg$|^data:image\/svg|^\/assets\/library\//.test(n.asset);

const no = (error: string) => ({ ok: false as const, error });

// edits the photo of a layer in place, as one undo step
export async function editImage(
  engine: Engine,
  id: string,
  asked: PhotoEdit,
  origin: Origin = LOCAL,
) {
  const n = engine.store.get(id);
  if (n?.type !== "image" || !isPhoto(n)) return no("This layer is not a photo.");
  if (n.locked) return no("This layer is locked.");
  if (jobs.get(id)?.state === "busy") return no("This photo is already being edited.");
  // erasing the background is a cut-out by another name
  const backdrop = asked.edit === "erase" && /^\W*(the )?background\W*$/i.test(asked.what ?? "");
  const wish: PhotoEdit = backdrop ? { edit: "cutout" } : asked;
  const { edit } = wish;
  const stop = new AbortController();
  set(id, { state: "busy", edit, by: origin, stop: () => stop.abort() });
  const r = await run(engine, n, wish, origin, stop.signal).catch(() =>
    no("The edit could not be put on the page. Try again."),
  );
  if (r.ok) set(id, { state: "done", edit, url: r.url });
  else set(id, stop.signal.aborted ? undefined : { state: "error", edit, error: r.error });
  return r;
}

async function run(
  engine: Engine,
  before: NodeOf<"image">,
  wish: PhotoEdit,
  origin: Origin,
  signal: AbortSignal,
) {
  const { id, asset } = before;
  const src = await images.load(asset);
  if (!src) return no("The photo has not loaded. Check your connection and try again.");
  const size = sourceSize(src);
  const page = engine.store.absolute(id).page ?? before;
  const ratio = wish.ratio ?? ratioFor(before, size, page);
  if (wish.edit === "expand" && hasShape(size, ratio))
    return no(`This photo is already ${ratio}. Pick another shape.`);
  const made = await editPhoto(asset, wish.edit === "expand" ? { ...wish, ratio } : wish, signal);
  if (!made.ok) return made;
  const picture = await images.load(made.url);
  // it may have been moved, replaced or deleted in the meantime, so its place is worked out now
  const n = engine.store.get(id);
  if (n?.type !== "image") return no("The photo was deleted while it was being edited.");
  // the same photo under its cloud address shares its picture
  if (n.asset !== asset && images.get(n.asset) !== src)
    return no("The photo was replaced while it was being edited.");
  const props: Record<string, unknown> = { asset: made.url };
  if (wish.edit === "expand") Object.assign(props, placeExpanded(n, size, made, ratio));
  if (wish.edit === "cutout") {
    const pixels = picture && sample(picture, 500);
    const subject = pixels ? subjectBox(pixels) : null;
    if (!subject) return no("No clear subject was found in this photo.");
    Object.assign(props, placeCutout(n, size, subject));
  }
  const ops = [{ op: "update", id, props }];
  const { errors } = applyOps(engine, { label: LABEL[wish.edit], ops }, { origin });
  return errors[0] ? no(errors[0].message) : { ok: true as const, url: made.url };
}
