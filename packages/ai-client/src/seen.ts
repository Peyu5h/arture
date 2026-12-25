import { z } from "zod";

// a tool result with a jpeg data url beside its facts; the model gets it as a real picture
export const Seen = z.looseObject({
  ok: z.boolean(),
  image: z.string().optional(),
  thumbs: z.array(z.string()).optional(),
});
export function picture({ image, thumbs: _, ...facts }: z.infer<typeof Seen>) {
  const data = image?.split(",")[1];
  return {
    type: "content" as const,
    value: [
      { type: "text" as const, text: JSON.stringify(facts) },
      ...(data
        ? [
            {
              type: "file" as const,
              mediaType: "image/jpeg",
              data: { type: "data" as const, data },
            },
          ]
        : []),
    ],
  };
}
