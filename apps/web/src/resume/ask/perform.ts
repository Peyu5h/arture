import { CheckResume, EditResume } from "@arture/ai-client/resume";
import { matchJob } from "@arture/resume";
import type { ResumeSession } from "../session";
import { applyEdits } from "./edit";
import { told } from "./told";

const fail = (error: string) => ({ ok: false as const, error });
const now = (s: ResumeSession) => told(s.cv.value, s.laid?.pages.length ?? 1, "");

// runs a tool of the agent on the open resume
export function perform(s: ResumeSession, tool: string, input: unknown, said: string) {
  if (tool === "edit_resume") {
    const q = EditResume.safeParse(input);
    if (!q.success) return fail(q.error.message);
    const done = applyEdits(s, q.data.edits, said);
    return done.ok ? { ok: true as const, now: now(s) } : done;
  }
  if (tool === "check_resume") {
    const q = CheckResume.safeParse(input);
    if (!q.success) return fail(q.error.message);
    const job = q.data.job || s.cv.job;
    const words = job ? matchJob(s.cv.value, job) : [];
    return {
      ok: true as const,
      checks: s.checks.map(
        (c) => `${c.ref?.item ?? c.ref?.section ?? c.field ?? "all"}: ${c.text}`,
      ),
      ...(words.length && {
        has: words.filter((w) => w.has).map((w) => w.word),
        missing: words.filter((w) => !w.has).map((w) => w.word),
      }),
    };
  }
  return fail(`there is no tool "${tool}"`);
}
