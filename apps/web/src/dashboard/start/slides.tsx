import type { Card } from "@/components/cards";
import { TemplateThumb } from "@/components/template-thumb";
import { GROUPS } from "@/lib/presets";
import { useMaker } from "./make";
import { Begin, BlankSheet, fit, row, Sheet } from "./sheet";

const BIG = 1.12;

export function SlideStarts({
  cards,
  outline,
  onOutline,
}: {
  cards: Card[];
  outline: boolean;
  onOutline: () => void;
}) {
  const make = useMaker();
  const decks = cards.filter((c) => c.format === "slides" && c.pages > 1).slice(0, 6);
  return (
    <>
      <h2 className="font-semibold text-sm">Blank, or from an outline</h2>
      <ul className={`${row} mt-5`}>
        {GROUPS.Slides.map((s) => (
          <BlankSheet
            key={s.id}
            size={s}
            zoom={BIG}
            onPick={(p) => make.design(p, undefined, "deck")}
          />
        ))}
        <Begin name="Outline" note="Paste your points" aria-pressed={outline} onClick={onOutline}>
          <Sheet w={3} h={4} className="outline-ring outline-offset-3 group-aria-pressed:outline-2">
            <span aria-hidden className="grid w-3/5 gap-[5px]">
              {[0, 1, 1, 0, 1, 1, 0].map((deep, i) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: a fixed drawing
                  key={i}
                  className={deep ? "ml-2.5 h-px bg-current" : "h-[3px] w-4/5 bg-current"}
                />
              ))}
            </span>
          </Sheet>
        </Begin>
      </ul>
      <h2 className="mt-9 font-semibold text-sm">Finished decks</h2>
      <ul className={`${row} mt-5`}>
        {decks.map((c) => (
          <Begin
            key={c.slug}
            name={c.title}
            note={`${c.pages} slides`}
            onClick={() => make.template(c)}
          >
            <span
              style={fit(c.w, c.h, BIG)}
              className="block overflow-hidden ring-1 ring-border transition-shadow duration-(--duration-fast) group-hover:ring-fg"
            >
              <TemplateThumb card={c} />
            </span>
          </Begin>
        ))}
      </ul>
    </>
  );
}
