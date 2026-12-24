import { tool } from "ai";
import { z } from "zod";
import { tools } from "./tools";

const Colour = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const DrawChart = z.object({
  x: z.number(),
  y: z.number(),
  w: z.number(),
  h: z.number(),
  mark: z.string().optional().describe("the label of the part to bring out"),
  size: z.number().optional().describe("px of its labels, 28 when left out"),
  color: Colour.optional().describe("the marks"),
  accent: Colour.optional().describe("the marked part"),
  ink: Colour.optional().describe("words and lines"),
});

const { apply_ops, look, find_photos, edit_photo, find_elements, add_element } = tools;
// what somebody drawing one slide of a deck needs: the page, the look and the words are settled
export const slideTools = {
  apply_ops,
  look,
  find_photos,
  edit_photo,
  find_elements,
  add_element,
  draw_chart: tool({
    description:
      "Draws the numbers of this slide exactly, as real layers in one group: columns, bars, a line or a donut with every value and name written on it. x, y, w and h are its box on the page, words included. Returns where each value stands, so you can point at it. A second call replaces the first.",
    inputSchema: DrawChart,
  }),
};
