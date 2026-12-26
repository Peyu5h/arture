import type { Node } from "@arture/schema";

// what a layer is called until someone names it
export function nameOf(n: Node) {
  if (n.name) return n.name;
  if (n.type === "text")
    return (
      n.runs
        .map((r) => r.text)
        .join("")
        .split("\n")[0]
        ?.slice(0, 40) || "Text"
    );
  return n.type === "rect" ? "Rectangle" : n.type[0]?.toUpperCase() + n.type.slice(1);
}
