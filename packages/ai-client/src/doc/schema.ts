import { z } from "zod";

const block = z.number().int().min(1);
const run = {
  from: block.describe("the first block, by the number the page shows"),
  to: block.optional().describe("the last one; only the first when left out"),
};
const after = z.number().int().min(0).describe("the block it goes under; 0 is the top");
const text = z.string().min(1).describe("Markdown");

export const DocEdit = z.discriminatedUnion("do", [
  z.object({ do: z.literal("insert"), after, text }),
  z.object({ do: z.literal("replace"), ...run, text }),
  z.object({ do: z.literal("remove"), ...run }),
  z.object({ do: z.literal("move"), ...run, after }),
  z.object({
    do: z.literal("words"),
    from: block,
    find: z.string().min(1).describe("as they stand, letter by letter"),
    with: z.string(),
  }),
  z.object({
    do: z.literal("photo"),
    after,
    search: z.string().min(2).describe("what is in the picture, two to four words"),
    caption: z.string().optional(),
  }),
]);
export type DocEdit = z.infer<typeof DocEdit>;

export const EditDoc = z.object({
  label: z.string().min(3).max(60).describe("what this does, for the person: Shorten the intro"),
  title: z.string().max(200).optional().describe("the name of the page, when it is to change"),
  edits: z.array(DocEdit).max(80).default([]),
});
export type EditDoc = z.infer<typeof EditDoc>;

export const ReadDoc = z.object({ from: block, to: block.optional() });
export const Comment = z.object({
  comments: z
    .array(
      z.object({
        from: block,
        words: z.string().min(1).describe("the words it is about, as they stand"),
        text: z.string().min(1).max(1000),
      }),
    )
    .min(1)
    .max(20),
});
