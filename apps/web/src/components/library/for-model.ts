import { Template } from "@arture/ai-client/action";
import type { Kind } from "@arture/templates/starters";
import { relatedTo } from "@/lib/related";

// the library for a model: what fits a wish, or one of them put into the empty file
export async function templateFor(
  kind: Kind,
  input: unknown,
  // false when the file has something in it
  fill: (id: string) => Promise<boolean>,
) {
  const fail = (error: string) => ({ ok: false as const, error });
  const q = Template.safeParse(input);
  if (!q.success) return fail(q.error.message);
  const { find = "", use } = q.data;
  const { findStarters, startersOf } = await import("@arture/templates/starters");
  if (!use) {
    const related = find ? await relatedTo(find) : undefined;
    const ideas = related?.ideas.map(([name]) => name);
    const found = find ? findStarters(find, { kind }, ideas).found : startersOf(kind);
    const lines = found.slice(0, 8).map((s) => `${s.id}: ${s.title}, ${s.note}`);
    return { ok: true as const, text: lines.join("\n") || "nothing fits: make it yourself" };
  }
  const known = startersOf(kind).find((s) => s.id === use);
  if (!known) return fail(`there is no template "${use}"; find lists them`);
  return (await fill(use))
    ? { ok: true as const, text: `filled with: ${known.title}` }
    : fail("the file is not empty: change what is in it, or ask the person first");
}
