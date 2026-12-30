import { applyOps } from "@arture/engine";
import { PhotoEdit } from "@arture/schema";
import { toast } from "@arture/ui";
import { editImage } from "./edit-image";
import { sync } from "./upload";
import type { Session } from "./workspace";

// what a photo was brought for on the dashboard ("cutout", "expand 4:5"): the photo is
// picked, and an edit starts at once. the settings beside it show how that goes
export function firstJob(s: Session, job: string) {
  const { engine, pageId } = s;
  const [edit, what, asset] = job.split(" ");
  if (edit === "photo" && what && asset) return comeBack(s, what, asset);
  const [id] = engine.store.childIds(pageId);
  if (!id) return;
  engine.select([id]);
  const wish = PhotoEdit.safeParse({ edit, ratio: what });
  if (wish.success) void editImage(engine, id, wish.data);
}

// a picture back from the photo editor takes the place it was opened from
function comeBack({ engine, vp }: Session, id: string, asset: string) {
  const page = engine.store.get(id) && engine.store.absolute(id).page;
  if (!page) {
    toast("The photo is no longer in this design", {
      description: "Your edited copy is on the dashboard.",
    });
    return;
  }
  vp.setPage(page.id);
  engine.select([id]);
  applyOps(engine, { label: "Edit photo", ops: [{ op: "update", id, props: { asset } }] });
  void sync(engine);
}
