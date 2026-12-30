import { brandPrompt, LOGO, type PieceBrief, wantsBrand } from "@arture/ai-client/piece";
import { localRef } from "@/lib/blobs";
import { loadBrand } from "@/lib/brand-kit";
import { ensureFont } from "@/lib/font-catalogue";
import { lend } from "./tools";

// what whoever draws is told of the user's brand, when the request is one for it
export function brandFor(text: string, kind: PieceBrief["kind"] | undefined, fresh: boolean) {
  const kit = loadBrand();
  if (!kit || !wantsBrand(kit, text, kind, fresh)) return undefined;
  if (kit.logo) lend(LOGO, localRef(kit.logo.sha));
  for (const f of [kit.heading, kit.body]) void ensureFont(f.family);
  return brandPrompt(kit);
}
