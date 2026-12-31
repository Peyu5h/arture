import type { Line } from "@arture/pdf";
import { toast } from "@arture/ui";
import { rewritten } from "./rewrite";
import type { PageNode, PdfSession } from "./session";

export const sayCannot = () =>
  toast("This line cannot be changed", {
    description: "This page is written in a way that would put other words at risk.",
  });

// turns a line of the page into a text layer in its place, open to be written in. a line that is
// left as it was goes back to being a part of the page
export async function changeLine(s: PdfSession, page: PageNode, line: Line) {
  const { vp, engine } = s;
  const ops = await rewritten(s, page, [{ line }]);
  if (!vp) return;
  if (!ops) return void sayCannot();
  const mark = engine.history.mark();
  const id = vp.apply("Change text", ops).ids[`tmp_line_${page.id}_0`];
  if (!id) return;
  engine.select([id]);
  const made = engine.store.get(id);
  vp.editText(id);
  const off = vp.subscribe(() => {
    if (vp.state.editing === id) return;
    off();
    // the text editor hands over what was typed when it goes, which is before this
    setTimeout(() => {
      const now = engine.store.get(id);
      if (now && JSON.stringify(now) === JSON.stringify(made)) engine.history.restore(mark);
    });
  });
}
