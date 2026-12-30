import { BrandKit } from "@arture/schema";
import { FONTS } from "@arture/templates";
import { useCallback, useEffect, useState } from "react";

const KEY = "arture-brand";
export const DEFAULT_BRAND: BrandKit = {
  name: "My brand",
  colors: ["#1d4ed8", "#111827"],
  heading: FONTS.grotesk,
  body: FONTS.clean,
  auto: true,
};
const text = (k: BrandKit) => JSON.stringify(BrandKit.parse(k));

// local first; moves to the account once brand kits sync. the one we start people off with is
// nobody's brand, though it used to be saved as soon as it was seen
export function loadBrand(): BrandKit | undefined {
  try {
    const r = BrandKit.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    return r.success && text(r.data) !== text(DEFAULT_BRAND) ? r.data : undefined;
  } catch {
    return undefined;
  }
}

// private windows and full storage refuse writes; the kit then lives for this visit only
function saveBrand(kit: BrandKit) {
  try {
    localStorage.setItem(KEY, text(kit));
  } catch {}
}

export function useBrand() {
  const [kit, setKit] = useState<BrandKit>();
  useEffect(() => setKit(loadBrand() ?? DEFAULT_BRAND), []);
  const edit = useCallback(
    (p: Partial<BrandKit>) =>
      setKit((k) => {
        const next = { ...(k ?? DEFAULT_BRAND), ...p };
        saveBrand(next);
        return next;
      }),
    [],
  );
  return [kit, edit] as const;
}
