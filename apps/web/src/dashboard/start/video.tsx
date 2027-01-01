import { TEMPLATES } from "@arture/video/templates";
import { Film } from "lucide-react";
import { useRef } from "react";
import { VIDEO_SIZES } from "@/lib/presets";
import { AllTemplates } from "./all-templates";
import { useMaker } from "./make";
import { Begin, BlankSheet, fit, row, Sheet } from "./sheet";

// one of each kind; the rest are in the library
const SHOWN = [
  "product-teaser",
  "weekend-reel",
  "event-promo",
  "home-tour",
  "photo-story",
  "flash-sale",
  "lesson-opener",
  "kind-words",
  "film-opening",
].flatMap((slug) => TEMPLATES.find((t) => t.slug === slug) ?? []);

export function VideoStarts() {
  const make = useMaker();
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <h2 className="font-semibold text-sm">Blank, or from your footage</h2>
      <ul className={`${row} mt-5`}>
        {VIDEO_SIZES.map((s) => (
          <BlankSheet key={s.id} size={s} zoom={1.2} onPick={(p) => make.video(p)} />
        ))}
        <Begin
          name="Your footage"
          note="Drop clips, photos or music"
          onClick={() => input.current?.click()}
        >
          <Sheet w={16} h={9} zoom={1.5} className="border-dashed">
            <Film size={20} strokeWidth={1.25} absoluteStrokeWidth />
          </Sheet>
        </Begin>
        <input
          ref={input}
          type="file"
          multiple
          accept="video/*,audio/*,image/*"
          aria-label="Choose footage"
          className="hidden"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            if (files.length) make.video({ w: 1920, h: 1080 }, { files });
          }}
        />
      </ul>
      <h2 className="mt-9 font-semibold text-sm">Finished videos to fill in</h2>
      <ul className={`${row} mt-5`}>
        {SHOWN.map((t) => (
          <Begin
            key={t.slug}
            name={t.title}
            note={`${t.seconds} seconds`}
            onClick={() => make.video(t, { template: t.slug, title: t.title })}
          >
            {/* biome-ignore lint/performance/noImgElement: small picture made by scripts/thumbs.mjs */}
            <img
              src={t.thumbnail}
              alt=""
              style={fit(t.w, t.h)}
              className="object-cover ring-1 ring-border group-hover:ring-fg"
            />
          </Begin>
        ))}
        <AllTemplates
          kind="video"
          w={16}
          h={9}
          onPick={(s) => {
            const t = TEMPLATES.find((x) => x.slug === s.id);
            if (t) make.video(t, { template: t.slug, title: t.title });
          }}
        />
      </ul>
    </>
  );
}
