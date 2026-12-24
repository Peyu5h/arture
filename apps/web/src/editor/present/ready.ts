import type { Engine } from "@arture/engine";
import { ensureFont, ensureScripts } from "@/lib/font-catalogue";
import { images } from "@/lib/images";

export function fontsReady(engine: Engine) {
  const runs = [...engine.store.all()].flatMap((n) => (n.type === "text" ? n.runs : []));
  const families = [...new Set(runs.map((r) => r.font))];
  return Promise.all([...families.map(ensureFont), ensureScripts(runs.map((r) => r.text))]);
}

// resolves when these slides can be drawn as they are; a picture that will not come is not waited for
export function slidesReady(engine: Engine, ids: (string | null)[]) {
  const pictures = ids
    .flatMap((id) => (id ? engine.store.descendants(id) : []))
    .flatMap((id) => {
      const n = engine.store.get(id);
      return n?.type === "image" ? [images.load(n.asset)] : [];
    });
  const late = new Promise((r) => setTimeout(r, 4000));
  return Promise.race([Promise.all([fontsReady(engine), ...pictures]), late]);
}
