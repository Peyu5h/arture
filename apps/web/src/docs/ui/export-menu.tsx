import { Button, Menu, MenuContent, MenuItem, MenuTrigger, toast } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { Download, FileText, FileType, Printer } from "lucide-react";
import { useState } from "react";
import { print, saveMarkdown, saveWord } from "../convert/files";
import type { Page } from "../session";

export function ExportButton({ busy, ...props }: { busy?: boolean; disabled?: boolean }) {
  return (
    <Button data-anim="export" className="anim ml-1" {...props}>
      <Download strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
      {busy ? "Saving" : "Export"}
    </Button>
  );
}

export function ExportMenu({ id, editor, page }: { id: string; editor: Editor; page: Page }) {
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
