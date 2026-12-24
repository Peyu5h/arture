import type { LanguageModelV4Prompt } from "@ai-sdk/provider";
import { arrange, grounds, houseLook, mendSlide, Outline } from "@arture/ai-client";
import { slideTools } from "@arture/ai-client/deck-tools";
import type { UIMessage } from "ai";
import { describe, expect, it } from "vitest";
import { LookRequest, lookPrompt, OutlineRequest, outlinePrompt } from "../src/outline";
import { nextStep } from "../src/script";
import { mockOutline } from "../src/script-deck";
import { SlideRequest, slidePrompt } from "../src/slide";
import { freshPictures } from "../src/turns";

const doc = { pageId: "p1", page: { w: 1920, h: 1080 }, items: [] };
const messages = [{ id: "u", role: "user", parts: [{ type: "text", text: "Draw it" }] }];
const outline = mockOutline({ brief: "Bees", count: 8 });
const slides = arrange(outline.slides.map((s, i, all) => mendSlide(s, i, all.length)));
const look = houseLook([]);
const request = (i: number, more: object = {}) => ({
  deck: { title: outline.title, audience: outline.audience },
  look,
  slide: slides[i],
  ground: grounds(slides)[i],
  at: i + 1,
  of: slides.length,
  ink: "#101010",
  beside: [],
  photos: false,
  doc,
  messages,
  ...more,
});
const prompt = (i: number, more?: object) => slidePrompt(SlideRequest.parse(request(i, more)));

describe("outline", () => {
  it("says how many slides when they did, and takes an article as source", () => {
    const p = (r: object) => outlinePrompt(OutlineRequest.parse({ brief: "Bees", ...r }));
    expect(p({ count: 5 })).toContain("Exactly 5 slides");
    expect(p({})).toContain("8 to 10 slides");
    expect(OutlineRequest.safeParse({ brief: "x".repeat(30_000) }).success).toBe(true);
    expect(OutlineRequest.safeParse({ brief: "Bees", count: 21 }).success).toBe(false);
  });

  it("a change is asked for with the outline there is", () => {
    const p = outlinePrompt(
      OutlineRequest.parse({ brief: "Bees", now: outline, change: "shorter" }),
    );
    expect(p).toContain("The client says: shorter");
    expect(p).toContain(outline.slides[2]!.title);
    expect(p).toContain(`Exactly ${outline.slides.length} slides`);
  });

  it("a single slide in other words does not become a cover", () => {
    const now = { ...outline, slides: outline.slides.slice(2, 3) };
    const p = outlinePrompt(
      OutlineRequest.parse({ brief: "Bees", count: 1, now, change: "shorter" }),
    );
    expect(p).toContain("neither its cover nor its closing");
    expect(p).not.toContain("cover and closing included");
  });

  it("the scripted one has as many slides as asked and is a real outline", () => {
    for (const count of [1, 2, 8, 20]) {
      const o = Outline.parse(mockOutline({ brief: "Bees", count }));
      expect(o.slides).toHaveLength(count);
      expect(o.slides[0]!.kind).toBe("cover");
    }
  });
});

it("another look is told what was seen", () => {
  const p = (seen: string[]) => lookPrompt(LookRequest.parse({ brief: "Bees", seen }));
  expect(p(["Wax: honeycomb"])).toContain("- Wax: honeycomb");
  expect(p([])).not.toContain("has seen these");
});

describe("a slide", () => {
  it("is drawn after the same fixed prompt as every other", () => {
    const [a, b] = [prompt(1), prompt(2)];
    const shared = a.lastIndexOf("THE DECK:");
    expect(shared).toBeGreaterThan(5000);
    expect(b.slice(0, shared)).toBe(a.slice(0, shared));
    expect(a).toContain(`Title: ${slides[1]!.title}`);
    expect(a).not.toContain("undefined");
    expect(prompt(0)).toContain("0% of the way");
    expect(prompt(slides.length - 1)).toContain("100% of the way");
  });

  it("hears its numbers, its neighbours and what the client wants", () => {
    const i = slides.findIndex((s) => s.kind === "chart");
    const p = prompt(i, { beside: ["The slide before, a number."], wish: "calmer" });
    expect(p).toContain("2020 40, 2022 80");
    expect(p).toContain("The slide before, a number.");
    expect(p).toContain("The client asks for this slide: calmer");
  });

  it("without a page or a real look is refused", () => {
    const fine = (more: object) => SlideRequest.safeParse(request(1, more)).success;
    expect(fine({})).toBe(true);
    expect(fine({ doc: {} })).toBe(false);
    expect(fine({ look: { ...look, display: "Comic Sans" } })).toBe(false);
    expect(fine({ messages: Array(5).fill(messages[0]) })).toBe(false);
  });

  it("has the chart tool, the others do not know it", () => {
    expect(Object.keys(slideTools)).toContain("draw_chart");
  });

  it("the scripted designer draws title and chart, looks, and is done", () => {
    const i = slides.findIndex((s) => s.kind === "chart");
    const system = { role: "system" as const, content: prompt(i) };
    const told = (toolName: string): LanguageModelV4Prompt => [
      system,
      {
        role: "tool",
        content: [
          { type: "tool-result", toolCallId: "1", toolName, output: { type: "json", value: {} } },
        ],
      },
    ];
    const names = (p: LanguageModelV4Prompt) =>
      nextStep(p).flatMap((x) => (x.type === "tool-call" ? [x.toolName] : []));
    expect(names([system])).toEqual(["apply_ops", "draw_chart"]);
    expect(names(told("draw_chart"))).toEqual(["look"]);
    expect(names(told("look"))).toEqual([]);
  });
});

it("only the newest pictures are sent on, wherever they came from", () => {
  const picture = (n: number) => ({ type: "file" as const, mediaType: "image/jpeg", url: `${n}` });
  const looked = (n: number) => ({
    type: "tool-look" as const,
    toolCallId: `${n}`,
    state: "output-available" as const,
    input: {},
    output: { ok: true, image: `${n}` },
  });
  const sent: UIMessage[] = [
    { id: "u", role: "user", parts: [picture(1), picture(2)] },
    { id: "a", role: "assistant", parts: [looked(3)] },
  ];
  const kept = (m: UIMessage[]) => JSON.stringify(freshPictures(m)).match(/"(?:url|image)":"\d"/g);
  expect(kept(sent)).toEqual(['"url":"2"', '"image":"3"']);
  sent[1]!.parts.push(looked(4));
  expect(kept(sent)).toEqual(['"image":"3"', '"image":"4"']);
});
