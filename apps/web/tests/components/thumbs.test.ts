import { existsSync } from "node:fs";
import { TEMPLATES } from "@arture/templates";
import { expect, test } from "vitest";
import { staticThumb, thumbHash } from "@/components/thumbs";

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
