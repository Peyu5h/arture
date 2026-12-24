import type { LanguageFn } from "highlight.js";
import { createLowlight } from "lowlight";
import type { LanguageId } from "./languages";

const low = createLowlight();

const LOAD: Record<LanguageId, () => Promise<{ default: LanguageFn }>> = {
  typescript: () => import("highlight.js/lib/languages/typescript"),
  javascript: () => import("highlight.js/lib/languages/javascript"),
  python: () => import("highlight.js/lib/languages/python"),
  xml: () => import("highlight.js/lib/languages/xml"),
  css: () => import("highlight.js/lib/languages/css"),
  json: () => import("highlight.js/lib/languages/json"),
  bash: () => import("highlight.js/lib/languages/bash"),
  sql: () => import("highlight.js/lib/languages/sql"),
  yaml: () => import("highlight.js/lib/languages/yaml"),
  markdown: () => import("highlight.js/lib/languages/markdown"),
  go: () => import("highlight.js/lib/languages/go"),
  rust: () => import("highlight.js/lib/languages/rust"),
  java: () => import("highlight.js/lib/languages/java"),
  kotlin: () => import("highlight.js/lib/languages/kotlin"),
  swift: () => import("highlight.js/lib/languages/swift"),
  cpp: () => import("highlight.js/lib/languages/cpp"),
  csharp: () => import("highlight.js/lib/languages/csharp"),
  php: () => import("highlight.js/lib/languages/php"),
  ruby: () => import("highlight.js/lib/languages/ruby"),
};

export async function learn(id: string) {
  const load = LOAD[id as LanguageId];
  if (load && !low.registered(id)) low.register(id, (await load()).default);
}

type Tree = ReturnType<typeof low.highlight>;

export function paint(code: string, language: string) {
  if (!low.registered(language)) return null;
  const out: { from: number; to: number; class: string }[] = [];
  let at = 0;
  const walk = (nodes: Tree["children"], names: string[]) => {
    for (const n of nodes) {
      if (n.type === "text") {
        if (names.length) out.push({ from: at, to: at + n.value.length, class: names.join(" ") });
        at += n.value.length;
      } else if (n.type === "element")
        walk(n.children, [...names, ...((n.properties.className as string[]) ?? [])]);
    }
  };
  walk(low.highlight(language, code).children, []);
  return out;
}
