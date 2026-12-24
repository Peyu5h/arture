import { groundUnder, layoutsOf, type SlideBrief, shuffled } from "@arture/ai-client";
import type { Engine } from "@arture/engine";
import type { Line } from "../draft-line";
import { keepPhotos } from "../tools";
import { reworded } from "./plan";
import { isOpen, pool } from "./pool";
import { drawSlide, photosFor, type SlideJob } from "./slide";
import type { SlideWish } from "./slide-request";
import { pagesFor, slidesOf, unmade } from "./slides";

const elsewhere = ({ slide }: SlideBrief) =>
  `Another layout. Until now it was this one: ${layoutsOf(slide.kind)[slide.layout]?.how} In the new one the title stands in another place and the picture has another size, crop or angle, so that nobody takes it for the old one.`;

// everyone who draws slides of one design, three at a time
export function studio(engine: Engine, at: Promise<Line>) {
  const work = pool<SlideJob>(async (job, signal, say) => {
    const whole = (id: string) => (work.get().get(id)?.state ?? "done") === "done";
    let { brief } = job;
    if (job.again?.what === "rewrite") {
      say("Rewriting");
      brief = await reworded(at, brief, job.again.wish ?? "", signal);
    }
    await drawSlide(engine, at, { ...job, brief }, signal, say, whole);
    // once, by the last one out
    const { length } = [...work.get().values()].filter(isOpen);
    if (length < 2) void keepPhotos(engine);
  });
  const draw = (jobs: SlideJob[]) => {
    for (const j of jobs) {
      void photosFor(j.brief);
      work.add(j.page, j);
    }
  };
  return {
    work,
    draw,
    // draws every slide that is not there yet and gives back the pages of all of them
    make(slides: { id?: string; brief: SlideBrief }[], open: string) {
      const pages = pagesFor(engine, slides, open);
      const empty = new Set(unmade(engine).map((s) => s.id));
      draw(
        slides.flatMap(({ brief }, i) =>
          empty.has(pages[i]!) ? [{ page: pages[i]!, brief }] : [],
        ),
      );
      return pages;
    },
    // one slide once more: as it is, laid out another way, or in other words
    remake(page: string, { what, wish }: Pick<SlideWish, "what" | "wish">) {
      const all = slidesOf(engine);
      const i = all.findIndex((s) => s.id === page);
      const brief = all[i]?.brief;
      if (!brief) return;
      const slides = all.map((s) => s.brief.slide);
      const slide = what === "layout" ? shuffled(slides, i) : brief.slide;
      const ground = groundUnder(slide, brief.look, brief.ground);
      const again = what === "layout" ? { what, wish: elsewhere(brief) } : { what, wish };
      draw([{ page, brief: { ...brief, slide, ground }, again }]);
    },
    // a deck without the slides nobody got to
    async stop() {
      await work.stop();
      const left = unmade(engine);
      if (!left.length) return;
      engine.history.beginGroup();
      for (const { id } of left) engine.removePage(id);
      engine.history.endGroup();
    },
  };
}
export type Studio = ReturnType<typeof studio>;
