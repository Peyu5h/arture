import { toast } from "@arture/ui";
import type { Session } from "./session";

export const SHAPES = [
  { value: "16:9", w: 1920, h: 1080 },
  { value: "9:16", w: 1080, h: 1920 },
  { value: "1:1", w: 1080, h: 1080 },
  { value: "4:5", w: 1080, h: 1350 },
];

// another shape for the whole edit, everything refitted as the agent does it
export async function reshape(session: Session, { w, h }: { w: number; h: number }) {
  if (!session.tl.store.end)
    return void session.apply("Shape", [{ op: "project", props: { w, h } }]);
  const [{ editTimeline }, { hostOf }] = await Promise.all([
    import("@arture/ai-client/video"),
    import("./ask/host"),
  ]);
  const ops = [{ op: "resize", w, h }];
  const r = editTimeline(session.tl, { label: "Shape", ops }, hostOf(session), new Set());
  if (!r.ok) toast("The shape could not be changed");
}
