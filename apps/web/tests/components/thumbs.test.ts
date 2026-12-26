import { existsSync } from "node:fs";
import { TEMPLATES } from "@arture/templates";
import { templateCut, TEMPLATES as VIDEOS } from "@arture/video/library";
import { expect, test } from "vitest";
import { staticThumb, thumbHash } from "@/components/thumbs";
import { urlOf } from "@/video/media-store";

const PUBLIC = new URL("../../public", import.meta.url).pathname;

// a template edit without fresh pictures would quietly fall back to drawing in the browser
test("every template has a current pre-rendered thumbnail (pnpm --filter @arture/web thumbs)", () => {
  const stale = TEMPLATES.filter((t) => {
    const url = staticThumb(t);
    return !url || !existsSync(`${PUBLIC}${url.split("?")[0]}`);
  }).map((t) => t.slug);
  expect(stale).toEqual([]);
});

test("a changed template does not reuse its old picture", () => {
  const t = TEMPLATES[0]!;
  expect(thumbHash({ ...t, background: "#010203" })).not.toBe(thumbHash(t));
  expect(staticThumb({ ...t, background: "#010203" })).toBeNull();
});

test("every ready video has its picture and its sample files (the same command)", () => {
  const files = VIDEOS.flatMap((t) => [
    t.thumbnail,
    ...Object.keys(templateCut(t).assets).map((id) => urlOf(id) ?? id),
  ]);
  expect(files.filter((f) => !existsSync(PUBLIC + f))).toEqual([]);
});
