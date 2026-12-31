import { cn } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { useHeadings } from "./headings";

// the headings beside a wide page; the one being read stands out
export function Outline({ editor, scroller }: { editor: Editor; scroller: HTMLElement }) {
  const { list, on, go } = useHeadings(editor, scroller);
  if (list.length < 2) return null;
  return (
    <div data-chrome className="doc-outline pointer-events-none absolute inset-y-0">
      <nav aria-label="Outline" className="pointer-events-auto sticky overflow-y-auto">
        <ul className="border-border border-l">
          {list.map((h, i) => (
            <li key={h.pos}>
              <button
                type="button"
                aria-current={i === on ? "location" : undefined}
                onClick={() => go(h)}
                style={{ paddingLeft: 12 + h.deep * 12 }}
                className={cn(
                  "-ml-px block w-full truncate border-transparent border-l py-1 pr-1 text-left text-fg-subtle text-xs hover:text-fg focus-visible:outline-2 focus-visible:outline-ring",
                  i === on && "border-fg text-fg",
                )}
              >
                {h.text}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
