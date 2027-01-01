import { useEffect, useRef } from "react";
import type { ResumeSession } from "../session";
import { useSession } from "../use-session";
import { Sheet } from "./sheet";
import { useLaid } from "./use-laid";
import { ZoomBar } from "./zoom";

// the pages, drawn again as somebody types
export function Stage({ s }: { s: ResumeSession }) {
  useSession(s);
  const laid = useLaid(s.cv.value);
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (laid) s.setLaid(laid);
  }, [s, laid]);
  // what is being written is kept in sight
  const at = s.spot && `${s.spot.section}/${s.spot.item ?? ""}`;
  useEffect(() => {
    if (!at || !box.current) return;
    const zone = box.current.querySelector(`[data-zone="${CSS.escape(at)}"]`);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    zone?.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
  }, [at]);
  return (
    <>
      <section
        ref={box}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: scrolled with the keys
        tabIndex={0}
        aria-label="Resume"
        className="h-full overflow-auto p-6 outline-none max-md:p-3"
      >
        {laid ? (
          <div
            style={{ width: `calc(min(100%, 860px) * ${s.zoom})` }}
            className="mx-auto space-y-5 pb-14"
          >
            {laid.pages.map((_, i) => (
              <Sheet
                // biome-ignore lint/suspicious/noArrayIndexKey: pages are their numbers
                key={i}
                laid={laid}
                page={i}
                chosen={s.spot}
                onPick={(r) => s.go(r)}
                className="w-full shadow-[0_1px_3px_rgb(0_0_0/0.12)]"
              />
            ))}
          </div>
        ) : (
          <div aria-busy className="mx-auto aspect-[210/297] w-full max-w-[860px] bg-white" />
        )}
      </section>
      <ZoomBar s={s} pages={laid?.pages.length ?? 1} tight={laid?.tight ?? 0} />
    </>
  );
}
