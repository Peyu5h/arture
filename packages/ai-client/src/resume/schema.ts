import { DESIGNS, KINDS, PERSON } from "@arture/resume/model";
import { z } from "zod";

const line = z.string().max(300).optional();
const at = z
  .number()
  .int()
  .min(1)
  .optional()
  .describe("its place from the top; last when left out");
const Item = z.object({
  title: line.describe("the role, degree or name"),
  place: line.describe("employer, school or for whom"),
  where: line.describe("city"),
  from: line.describe("as in Mar 2021"),
  to: line.describe("as in Jun 2024, or Present"),
  link: line,
  text: z.string().max(1000).optional(),
  points: z.array(z.string().min(1).max(400)).max(12).optional(),
  label: line.describe("in skills and languages: the name of a group"),
  items: z.string().max(600).optional().describe("in skills and languages: what is in it"),
  hidden: z.boolean().optional().describe("true keeps it, off the page"),
});

export const ResumeEdit = z.discriminatedUnion("do", [
  z.object({
    do: z.literal("person"),
    set: z.partialRecord(z.enum(PERSON), z.string().max(300)),
  }),
  z.object({
    do: z.literal("part"),
    id: z.string().optional().describe("the part to change; a new one when left out"),
    kind: z
      .enum(Object.keys(KINDS) as [string, ...string[]])
      .optional()
      .describe("for a new one"),
    title: line,
    text: z.string().max(2000).optional().describe("of a summary or interests"),
    hidden: z.boolean().optional(),
    at,
  }),
  z.object({ do: z.literal("add"), part: z.string().describe("its id or kind"), item: Item, at }),
  z.object({ do: z.literal("set"), id: z.string().describe("of the item"), item: Item, at }),
  z.object({
    do: z.literal("point"),
    id: z.string().describe("of the item"),
    n: z.number().int().min(1).describe("which point; one past the last adds one"),
    text: z.string().max(400).describe("nothing takes it away"),
  }),
  z.object({ do: z.literal("remove"), id: z.string().describe("of a part or an item") }),
  z.object({
    do: z.literal("look"),
    design: z.enum(DESIGNS).optional(),
    color: z
      .string()
      .regex(/^#[\da-f]{6}$/i)
      .optional(),
    paper: z.enum(["a4", "letter"]).optional(),
    onePage: z.boolean().optional(),
  }),
]);
export type ResumeEdit = z.infer<typeof ResumeEdit>;

export const EditResume = z.object({
  label: z.string().min(3).max(60).describe("what this does, for the person: Tighten two points"),
  edits: z.array(ResumeEdit).min(1).max(60),
});
export type EditResume = z.infer<typeof EditResume>;
export const CheckResume = z.object({
  job: z.string().max(20_000).optional().describe("what a job asks for, when they gave it"),
});
