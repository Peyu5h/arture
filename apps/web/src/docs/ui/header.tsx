import { Button, cn, Menu, MenuContent, MenuItem, MenuTrigger, Tooltip, toast } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { yUndoPluginKey } from "@tiptap/y-tiptap";
import { ChevronLeft, Download, FileText, FileType, Printer, Redo2, Undo2 } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { keyLabel } from "@/editor/key-label";
import { iconBtn } from "@/editor/toolbar";
import { print, saveMarkdown, saveWord } from "../convert/files";
import type { Page } from "../session";
import { useTitle } from "./title";
import { useEditorValue } from "./use-editor";

const icon = { size: 16, strokeWidth: 1.25, absoluteStrokeWidth: true, "aria-hidden": true };

export function Header({
  id,
  editor,
  page,
  // the title has scrolled away, so the bar says what this is
  named,
  children,
}: {
  id: string;
  editor: Editor | null;
  page: Page | null;
  named: boolean;
  children: ReactNode;
}) {
  const title = useTitle(id);
  return (
    <header
      data-chrome
      className="z-(--z-panel) grid h-12 shrink-0 grid-cols-[1fr_auto] items-center gap-2 border-border border-b bg-surface px-2"
    >
      <div className="flex min-w-0 items-center gap-1">
        <Tooltip label="All designs">
          <Button asChild variant="ghost" size="icon" aria-label="All designs">
            <Link href="/app">
              <ChevronLeft {...icon} />
            </Link>
          </Button>
        </Tooltip>
        <span
          aria-hidden
          className={cn(
            "truncate px-1.5 font-medium text-sm transition-opacity duration-(--duration-base)",
            named ? "opacity-100" : "doc-unnamed opacity-0",
          )}
        >
          {title}
        </span>
        <span
          title={editor ? "Saved on this device" : "Opening"}
          className="flex shrink-0 items-center gap-1.5 text-fg-subtle text-xs"
        >
          <span
            aria-hidden
            className={cn("size-1.5 rounded-full", editor ? "bg-success" : "bg-fg-subtle")}
          />
          <span className="max-lg:sr-only">{editor ? "Saved on this device" : "Opening"}</span>
        </span>
      </div>
      <div className="flex items-center justify-end gap-1">
        {editor && <Steps editor={editor} />}
        {children}
        {editor && page ? (
          <Export id={id} editor={editor} page={page} />
        ) : (
          <ExportButton disabled />
        )}
      </div>
    </header>
  );
}

function Steps({ editor }: { editor: Editor }) {
  const can = useEditorValue(editor, (e) => {
    const um = yUndoPluginKey.getState(e.state)?.undoManager;
    return { undo: !!um?.undoStack.length, redo: !!um?.redoStack.length };
  });
  return (
    <>
      <Tooltip label="Undo" keys={keyLabel("Mod Z")!}>
        <button
          type="button"
          aria-label="Undo"
          data-anim="undo"
          disabled={!can.undo}
          onClick={() => editor.chain().undo().focus().run()}
          className={cn(iconBtn, "anim")}
        >
          <Undo2 {...icon} />
        </button>
      </Tooltip>
      <Tooltip label="Redo" keys={keyLabel("Mod Shift Z")!}>
        <button
          type="button"
          aria-label="Redo"
          data-anim="redo"
          disabled={!can.redo}
          onClick={() => editor.chain().redo().focus().run()}
          className={cn(iconBtn, "anim max-sm:hidden")}
        >
          <Redo2 {...icon} />
        </button>
      </Tooltip>
    </>
  );
}

function ExportButton({ busy, ...props }: { busy?: boolean; disabled?: boolean }) {
  return (
    <Button variant="primary" data-anim="export" className="anim ml-1" {...props}>
      <Download strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
      {busy ? "Saving" : "Export"}
    </Button>
  );
}

function Export({ id, editor, page }: { id: string; editor: Editor; page: Page }) {
  const [busy, setBusy] = useState(false);
  const save = async (run: () => ReturnType<typeof saveWord>) => {
    setBusy(true);
    const r = await run().catch((e: unknown) => ({ ok: false as const, error: String(e) }));
    setBusy(false);
    if (r.ok) toast(`Exported ${r.name}`, { description: "Saved to your downloads" });
    else toast.error("Could not export", { description: r.error });
  };
  const row = "h-auto items-start py-1.5 [&_svg]:mt-0.5";
  return (
    <Menu>
      <MenuTrigger asChild>
        <ExportButton busy={busy} disabled={busy} />
      </MenuTrigger>
      <MenuContent align="end" className="w-64">
        <MenuItem className={row} onSelect={() => void save(() => saveWord(id, editor, page.ydoc))}>
          <FileText strokeWidth={1.5} aria-hidden />
          <Words title="Word" note="Opens in Word, Pages and Google Docs" />
        </MenuItem>
        {/* the menu has to be gone before the page is printed */}
        <MenuItem className={row} onSelect={() => setTimeout(() => void print(), 200)}>
          <Printer strokeWidth={1.5} aria-hidden />
          <Words title="PDF or paper" note="Choose Save as PDF in the print window" />
        </MenuItem>
        <MenuItem className={row} onSelect={() => void save(() => saveMarkdown(id, editor))}>
          <FileType strokeWidth={1.5} aria-hidden />
          <Words title="Markdown" note="Plain text, with pictures beside it" />
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

const Words = ({ title, note }: { title: string; note: string }) => (
  <span>
    <span className="block">{title}</span>
    <span className="block text-fg-muted text-xs">{note}</span>
  </span>
);
