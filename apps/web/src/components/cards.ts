import type { Template } from "@arture/templates";
import { staticThumb } from "./thumbs";

// what a gallery needs of a template. made on the server where it can be, so a page with a few
// pictures does not carry all the templates; src is null when the picture has to be drawn
export type Card = Pick<
  Template,
  "slug" | "title" | "format" | "tags" | "w" | "h" | "look" | "wish"
> & {
  pages: number;
  src: string | null;
};
export const cardOf = (t: Template): Card => ({
  slug: t.slug,
  title: t.title,
  format: t.format,
  tags: t.tags,
  look: t.look,
  ...(t.wish && { wish: t.wish }),
  w: t.w,
  h: t.h,
  pages: t.pages ?? 1,
  src: staticThumb(t),
});
