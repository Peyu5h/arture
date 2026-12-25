import { PhotoEdit } from "@arture/schema";
import { editImage } from "./edit-image";
import type { Session } from "./workspace";

// what a photo was brought for on the dashboard ("cutout", "adjust", "expand 4:5"): the photo is
// picked, and an edit starts at once. the settings beside it show how that goes
export function firstJob({ engine, pageId }: Session, job: string) {
  const [id] = engine.store.childIds(pageId);
  if (!id) return;
  engine.select([id]);
  const [edit, ratio] = job.split(" ");
  const wish = PhotoEdit.safeParse({ edit, ratio });
  if (wish.success) void editImage(engine, id, wish.data);
}
