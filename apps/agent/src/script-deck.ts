import type { Outline, Slide } from "@arture/ai-client/deck";
import type { z } from "zod";
import type { OutlineRequest } from "./outline";

const KINDS = [
  "cover",
  "statement",
  "number",
  "chart",
  "timeline",
  "comparison",
  "points",
] as const satisfies Slide["kind"][];
const TITLE: Record<(typeof KINDS)[number], string> = {
  cover: "Bees in town",
  statement: "A city roof feeds more bees than a field",
  number: "One hive visits two million flowers",
  chart: "Hives doubled every other year",
  timeline: "It took ten years to be allowed",
  comparison: "Town honey beats country honey",
  points: "Three things a hive needs",
};

// an outline without a model, for tests and for development without spend
export function mockOutline({ count = 8, now, change }: z.infer<typeof OutlineRequest>): Outline {
  if (now && change)
    return { ...now, slides: now.slides.map((s) => ({ ...s, title: change, message: "" })) };
  const slides = Array.from({ length: count }, (_, i): Slide => {
    const last = i === count - 1 && i > 0;
    const kind = last ? "closing" : i ? KINDS[1 + ((i - 1) % (KINDS.length - 1))]! : "cover";
    const chart =
      kind === "chart"
        ? {
            form: "columns" as const,
            unit: "",
            labels: ["2020", "2022", "2024", "2026"],
            series: [{ name: "Hives", values: [40, 80, 160, 320] }],
          }
        : { form: "none" as const, unit: "", labels: [], series: [] };
    return {
      title: kind === "closing" ? "Put a hive on your roof" : TITLE[kind],
      message: i ? "A plain sentence that proves it." : "",
      kind,
      layout: "",
      facts:
        kind === "points" ? ["Water within a walk", "Shade at noon", "A neighbour who asks"] : [],
      chart,
      picture: "",
      photo: "",
      sample: kind === "chart",
      notes: "Tell them about the first summer.",
    };
  });
  return { title: "Bees in town", audience: "Neighbours with a roof", slides };
}
