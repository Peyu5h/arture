import { cn } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { useHeadings } from "../ui/headings";
import { useWords } from "../ui/words";

export function OutlinePanel({ editor, scroller }: { editor: Editor; scroller: HTMLElement }) {
  const { list, on, go } = useHeadings(editor, scroller);
  const words = useWords(editor);
  return (
    <>
      <p className="px-3 pt-3 pb-1.5 text-fg-subtle text-xs tabular-nums">{words}</p>
      {list.length ? (
        <ol className="px-1.5 pb-3">
          {list.map((h, i) => (
            <li key={h.pos}>
              <button
                type="button"
                aria-current={i === on ? "location" : undefined}
                onClick={() => go(h)}
                style={{ paddingLeft: 6 + h.deep * 14 }}
                className={cn(
                  "min-h-7 w-full break-words rounded-sm py-1 pr-1.5 text-left text-fg-muted text-xs hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2",
                  i === on && "bg-surface-active text-fg",
                )}
              >
                {h.text}
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="px-3 text-fg-subtle text-xs">Headings on the page are listed here.</p>
      )}
    </>
  );
}
