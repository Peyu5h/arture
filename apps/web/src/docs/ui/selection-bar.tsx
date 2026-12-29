import { cn, Tooltip } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { ExternalLink, Link as LinkIcon, MessageSquarePlus, Pencil, PenLine } from "lucide-react";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { keyLabel } from "@/editor/key-label";
import { LinkField } from "./link-field";
import { AlignMenu, InkMenu } from "./look-menus";
import { MarkButtons, TurnMenu } from "./marks";
import { chip, ic, useEditorValue, useNear, within } from "./use-editor";

type Look = { from: number; to: number; text: boolean; href: string | null };

const look = (e: Editor): Look => {
  const { selection } = e.state;
  const code = selection.$from.parent.type.spec.code;
  return {
    from: selection.from,
    to: selection.to,
    text: !(selection instanceof NodeSelection) && !selection.empty && !code,
    href: (e.getAttributes("link").href as string | undefined) ?? null,
  };
};

// what can be done with the words that are selected, or with the link at the caret
export function SelectionBar({
  editor,
  root,
  linking,
  onLinking,
  onWrite,
  onComment,
}: {
  editor: Editor;
  root: HTMLElement;
  linking: boolean;
  onLinking: (on: boolean) => void;
  onWrite: () => void;
  onComment: () => void;
}) {
  const at = useEditorValue(editor, look);
  const near = useNear();
  const [held, setHeld] = useState(false);
  const bar = useRef<HTMLDivElement>(null);

  // it waits for the mouse to let go, so it never sits in the way of a drag
  useEffect(() => {
    const down = () => setHeld(true);
    const up = () => setHeld(false);
    const { dom } = editor.view;
    dom.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      dom.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [editor]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new selection closes the field
  useEffect(() => onLinking(false), [at.from, at.to]);

  const kind = linking ? "field" : at.text ? "marks" : at.href ? "link" : null;
  const open = kind && (linking || (!held && near));

  // biome-ignore lint/correctness/useExhaustiveDependencies: each kind of bar has its own width
  useLayoutEffect(() => {
    const el = bar.current;
    if (!open || !el) return;
    const start = editor.view.coordsAtPos(at.from);
    const end = editor.view.coordsAtPos(at.to, -1);
    const line = Math.abs(start.top - end.top) < 4;
    const middle = line ? (start.left + end.right) / 2 : start.left + el.offsetWidth / 3;
    const { x, y } = within(root, { left: middle, top: start.top });
    const above =
      start.top - el.offsetHeight - 8 > (root.parentElement?.getBoundingClientRect().top ?? 0);
    const under = within(root, { left: 0, top: end.bottom }).y;
    const left = Math.max(
      8,
      Math.min(x - el.offsetWidth / 2, root.clientWidth - el.offsetWidth - 8),
    );
    el.style.left = `${left}px`;
    el.style.top = `${above ? y - el.offsetHeight - 8 : under + 8}px`;
  }, [open, kind, at, editor, root]);

  if (!open) return null;
  return (
    <div
      ref={bar}
      role="toolbar"
      aria-label="Selected text"
      // the selection stays while a button is pressed
      onMouseDown={(e) => !(e.target instanceof HTMLInputElement) && e.preventDefault()}
      onKeyDown={(e) => e.key === "Escape" && editor.view.focus()}
      className={cn(
        "absolute z-(--z-panel) flex items-center gap-0.5 rounded-lg bg-surface-raised p-0.5 shadow-md",
        kind === "marks" && "max-md:hidden",
      )}
    >
      {kind === "field" ? (
        <LinkField editor={editor} onDone={() => onLinking(false)} />
      ) : kind === "marks" ? (
        <>
          <Tooltip label="Write with Arture" keys={keyLabel("Mod J")!} side="top">
            <button
              type="button"
              onClick={onWrite}
              className={cn(chip, "flex w-auto items-center gap-1.5 px-2 text-fg text-xs")}
            >
              <PenLine {...ic} size={14} /> Arture
            </button>
          </Tooltip>
          <Rule />
          <TurnMenu editor={editor} />
          <Rule />
          <MarkButtons editor={editor} />
          <InkMenu editor={editor} />
          <AlignMenu editor={editor} />
          <Rule />
          <Tooltip label="Link" keys={keyLabel("Mod K")!} side="top">
            <button
              type="button"
              aria-label="Link"
              aria-pressed={!!at.href}
              onClick={() => onLinking(true)}
              className={cn(chip, at.href && "bg-surface-selected text-fg")}
            >
              <LinkIcon {...ic} />
            </button>
          </Tooltip>
          <Tooltip label="Comment" keys={keyLabel("Mod Alt M")!} side="top">
            <button type="button" aria-label="Comment" onClick={onComment} className={chip}>
              <MessageSquarePlus {...ic} />
            </button>
          </Tooltip>
        </>
      ) : (
        <LinkCard href={at.href!}>
          <Tooltip label="Edit link" side="top">
            <button
              type="button"
              aria-label="Edit link"
              onClick={() => onLinking(true)}
              className={chip}
            >
              <Pencil {...ic} />
            </button>
          </Tooltip>
        </LinkCard>
      )}
    </div>
  );
}

const Rule = () => <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />;

function LinkCard({ href, children }: { href: string; children: ReactNode }) {
  return (
    <>
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="flex h-7 max-w-72 items-center gap-2 rounded-sm px-2 text-sm hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
      >
        <ExternalLink {...ic} className="shrink-0 text-fg-muted" />
        <span className="truncate">{href.replace(/^(https?:\/\/|mailto:)/, "")}</span>
      </a>
      {children}
    </>
  );
}
