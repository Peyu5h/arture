import { Button, Menu, MenuContent, MenuItem, MenuTrigger, toast } from "@arture/ui";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { useState } from "react";
import type { Session } from "../session";
import { saveAs } from "./files";

export function ExportButton({ busy, ...props }: { busy?: boolean; disabled?: boolean }) {
  return (
    <Button variant="primary" data-anim="export" className="anim ml-1" {...props}>
      <Download strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
      {busy ? "Saving" : "Export"}
    </Button>
  );
}

export function Export({ s }: { s: Session }) {
  const [busy, setBusy] = useState(false);
  const save = (as: "xlsx" | "csv") => {
    setBusy(true);
    saveAs(s, as)
      .then(
        (name) => toast(`Exported ${name}`, { description: "Saved to your downloads" }),
        (e: Error) => toast.error("Could not export", { description: e.message }),
      )
      .finally(() => setBusy(false));
  };
  const row = "h-auto items-start py-1.5 [&_svg]:mt-0.5";
  return (
    <Menu>
      <MenuTrigger asChild>
        <ExportButton busy={busy} disabled={busy} />
      </MenuTrigger>
      <MenuContent align="end" className="w-64">
        <MenuItem className={row} onSelect={() => save("xlsx")}>
          <FileSpreadsheet strokeWidth={1.5} aria-hidden />
          <Words title="Excel" note="All sheets, with formulas and charts" />
        </MenuItem>
        <MenuItem className={row} onSelect={() => save("csv")}>
          <FileText strokeWidth={1.5} aria-hidden />
          <Words title="CSV" note="This sheet as plain rows, as it is shown" />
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
