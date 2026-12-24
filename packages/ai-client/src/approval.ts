import { isTmpId, OpBatch } from "@arture/schema";

export const BULK = 30;

// writes the user signs off first: deleting several layers of theirs, or changing over BULK of
// them. one layer is what they just asked for, and one undo away.
// layers the agent made for this request (mine) are its own draft, so it may redo them freely
export function needsApproval(name: string, input: unknown, mine?: ReadonlySet<string>) {
  if (name !== "apply_ops") return null;
  const b = OpBatch.safeParse(input);
  if (!b.success) return null;
  const theirs = b.data.ops.filter((o) => {
    if (o.op === "create") return false;
    return ("ids" in o ? o.ids : [o.id]).some((id) => !isTmpId(id) && !mine?.has(id));
  });
  const deletes = theirs.filter((o) => o.op === "delete").length;
  if (deletes < 2 && theirs.length <= BULK) return null;
  return { deletes, total: b.data.ops.length };
}

export const DECLINED = {
  ok: false,
  declined: true,
  error: "The user declined this change. Ask what they want instead.",
} as const;
