import { BrandKit } from "@arture/schema";
import { FONTS } from "@arture/templates";

const KEY = "arture-brand";
export const DEFAULT_BRAND: BrandKit = {
  name: "My brand",
  colors: ["#1d4ed8", "#111827"],
  heading: FONTS.grotesk,
  body: FONTS.clean,
};

// local first; moves to the account once brand kits sync
export function loadBrand(): BrandKit | undefined {
  try {
    const r = BrandKit.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    return r.success ? r.data : undefined;
  } catch {
    return undefined;
  }
}

// private windows and full storage refuse writes; the kit then lives for this visit only
export function saveBrand(kit: BrandKit) {
  try {
    localStorage.setItem(KEY, JSON.stringify(BrandKit.parse(kit)));
    return true;
  } catch {
    return false;
  }
}
