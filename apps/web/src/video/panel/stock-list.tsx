import type { ReactNode } from "react";
import { FROM } from "../stock-file";
import { byArrows, Nothing } from "./shelf";
import type { useResults } from "./use-results";

const HOME = {
  pexels: "https://www.pexels.com",
  pixabay: "https://pixabay.com",
  unsplash: "https://unsplash.com",
} as const;

// what a search for stock found, or why it found nothing
export function StockList({
  what,
  from,
  state,
  q,
  empty,
  sentinel,
  children,
}: Pick<ReturnType<typeof useResults>, "state" | "q" | "sentinel"> & {
  what: string;
  from: readonly (keyof typeof FROM)[];
  empty: boolean;
  children: ReactNode;
}) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: arrows between the buttons in it
    <div
      aria-busy={state === "loading"}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3"
      onKeyDown={byArrows}
    >
      {state === "missing" ? (
        <Nothing title={`Stock ${what} are not connected yet`}>
          This server has no keys for {from.map((f) => FROM[f]).join(" or ")}.
        </Nothing>
      ) : state === "error" && empty ? (
        <div role="alert">
          <Nothing title={`The ${what} did not load`}>Try again in a minute.</Nothing>
        </div>
      ) : state === "end" && empty ? (
        <Nothing title={`No ${what} for “${q}”`}>Name what is in it in one or two words.</Nothing>
      ) : (
        <>
          <h3 className="pb-1.5 text-fg-subtle text-xs">{q ? "Best matches" : "For today"}</h3>
          {children}
          <p className="py-3 text-center text-[11px] text-fg-subtle">
            {what === "videos" ? "Videos" : "Photos"} from{" "}
            {from.map((f, i) => (
              <span key={f}>
                {i > 0 && (i === from.length - 1 ? " and " : ", ")}
                <a
                  href={HOME[f]}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-2 hover:text-fg"
                >
                  {FROM[f]}
                </a>
              </span>
            ))}
          </p>
        </>
      )}
      <div ref={sentinel} className="h-px" />
    </div>
  );
}
