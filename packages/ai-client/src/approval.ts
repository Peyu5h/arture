import { OpBatch } from "@arture/schema";

export const BULK = 30;

// writes the user signs off first: any delete, or a batch over BULK ops (PLAN AI-4)
export function needsApproval(name: string, input: unknown) {
  if (name !== "apply_ops") return null;
  const b = OpBatch.safeParse(input);
  if (!b.success) return null;
  const deletes = b.data.ops.filter((o) => o.op === "delete").length;
  if (!deletes && b.data.ops.length <= BULK) return null;
  return { deletes, total: b.data.ops.length };
}

export const DECLINED = {
  ok: false,
  declined: true,
  error: "The user declined this change. Ask what they want instead.",
} as const;
