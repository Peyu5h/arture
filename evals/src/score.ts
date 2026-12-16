import { type Engine, lint } from "@arture/engine";
import type { Brief } from "./briefs";
import type { Call } from "./harness";

export type Check = { name: string; pass: boolean; detail?: string };

// code scorers only; each is a yes or no so a score is the share of checks passed
export function score(brief: Brief, engine: Engine, pageId: string, calls: Call[]) {
  const nodes = [...engine.store.all()].filter((n) => n.type !== "page");
  const text = nodes
    .flatMap((n) => (n.type === "text" ? [n.runs.map((r) => r.text).join("")] : []))
    .join("\n");
  const issues = lint(engine.store, pageId);
  const errors = issues.filter((i) => i.severity === "error");
  const warns = issues.filter((i) => i.severity === "warn");
  const has = (kind: string) => issues.some((i) => i.kind === kind);
  const failed = calls.filter((c) => !c.ok).length;
  const edit = !!brief.setup;
  const checks: Check[] = [
    { name: "wrote", pass: calls.some((c) => c.name === "apply_ops" || c.name === "add_element") },
    { name: "tool_errors", pass: failed <= 1, detail: `${failed} failed calls` },
    {
      name: "lint_errors",
      pass: errors.length === 0,
      detail: errors.map((i) => i.message).join("; "),
    },
    { name: "lint_warnings", pass: warns.length <= 3, detail: `${warns.length} warnings` },
    {
      name: "node_count",
      pass: nodes.length >= 3 && nodes.length <= 60,
      detail: `${nodes.length} nodes`,
    },
    { name: "fonts", pass: !has("too_many_fonts") },
    { name: "hierarchy", pass: !has("weak_hierarchy") },
    ...(brief.expect ?? []).map((re) => ({ name: `text ${re.source}`, pass: re.test(text) })),
    ...(brief.verify
      ? [
          (() => {
            const miss = brief.verify(engine, pageId);
            return { name: "outcome", pass: !miss, detail: miss ?? "" };
          })(),
        ]
      : []),
    ...(edit ? [] : [{ name: "used_kit", pass: calls.some((c) => c.name === "design_kit") }]),
  ];
  const passed = checks.filter((c) => c.pass).length;
  return { score: Math.round((passed / checks.length) * 100) / 100, checks };
}
