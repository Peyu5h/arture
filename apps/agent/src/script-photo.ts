import type { Script } from "./script-files";
import { call, json, streamed, text } from "./script-parts";

const edit = (label: string, edits: object[]) => streamed("edit_layers", { label, edits });

// looks first when it is asked to better a photo, retouches when something has to go, else sets
// words and light at once
export const photoStep: Script = (ask, last) => {
  if (last?.toolName === "look")
    return edit("Better light", [
      { do: "light", set: { exposure: 20, contrast: 12 } },
      { do: "light", set: { exposure: -45 }, only: { shape: "top", h: 50 } },
    ]);
  if (last) {
    const { ok, error } = json(last) as { ok?: boolean; error?: string };
    return text(ok ? "Done. (offline model)" : `That did not work: ${error}. (offline model)`);
  }
  if (/\bbest\b/i.test(ask)) return call("look", {});
  if (/\bbackground\b/i.test(ask)) return call("retouch", { edit: "cutout" });
  if (/\bcrop\b/i.test(ask)) return edit("Crop to 4:5", [{ do: "crop", ratio: "4:5", x: 30 }]);
  if (/\bblank\b/i.test(ask))
    return edit("A blank picture", [
      { do: "size", w: 800, h: 600 },
      { do: "shape", name: "circle", color: "#d33a2c", x: 40, y: 40, w: 15, h: 20 },
    ]);
  return edit("Add a title", [
    {
      do: "fill",
      fill: { colors: ["#00000000", "#000000cc"] },
      only: { shape: "bottom", h: 60 },
    },
    { do: "words", as: "title", text: ask.slice(0, 40), size: 9, color: "#ffffff", y: 80 },
  ]);
};
