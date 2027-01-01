import { Button, Menu, MenuContent, MenuItem, MenuTrigger, toast } from "@arture/ui";
import { Braces, Download, FileText, FileType, type LucideIcon, ScanText } from "lucide-react";
import { useState } from "react";
import { type Format, saveAs } from "./save";
import type { ResumeSession } from "./session";

const WAYS: [Format, LucideIcon, title: string, note: string][] = [
  ["pdf", FileText, "PDF", "For people, and for most forms"],
  ["word", FileType, "Word", "One column, where a form asks for it"],
  ["text", ScanText, "Plain text", "What a program reads in it"],
  ["json", Braces, "JSON Resume", "To take it to another builder"],
];

export async function save(s: ResumeSession, format: Format) {
  try {
    toast(`Exported ${await saveAs(s, format)}`, { description: "Saved to your downloads" });
  } catch (e) {
    toast.error("Could not export", { description: e instanceof Error ? e.message : String(e) });
  }
}

export function SaveMenu({ s }: { s: ResumeSession | null }) {
  const [busy, setBusy] = useState(false);
  const button = (
    <Button data-anim="export" className="anim ml-1" disabled={!s || busy}>
      <Download strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
      {busy ? "Saving" : "Export"}
    </Button>
  );
  if (!s) return button;
  return (
    <Menu>
      <MenuTrigger asChild>{button}</MenuTrigger>
      <MenuContent align="end" className="w-64">
        {WAYS.map(([format, Icon, title, note]) => (
          <MenuItem
            key={format}
            className="h-auto items-start py-1.5 [&_svg]:mt-0.5"
            onSelect={async () => {
              setBusy(true);
              await save(s, format);
              setBusy(false);
            }}
          >
            <Icon strokeWidth={1.5} aria-hidden />
            <span>
              <span className="block">{title}</span>
              <span className="block text-fg-muted text-xs">{note}</span>
            </span>
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}
