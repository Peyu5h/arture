import type { JSONContent } from "@tiptap/core";
import { keepPhoto, searchPhotos } from "@/lib/stock";

// the first stock photo of something, as a block of the page
export async function photoOf(search: string, caption = ""): Promise<JSONContent | string> {
  const [found] =
    (await searchPhotos(search, 1, undefined, "wide").catch(() => null))?.photos ?? [];
  if (!found) return `no photo of ${JSON.stringify(search)} was found`;
  const { url } = await keepPhoto(found);
  const { alt, w, h } = found;
  return {
    type: "picture",
    attrs: { src: url, url: null, alt, w, h, width: 100 },
    ...(caption && { content: [{ type: "text", text: caption }] }),
  };
}
