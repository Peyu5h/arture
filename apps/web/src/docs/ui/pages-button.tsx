import { Tooltip } from "@arture/ui";
import { PanelLeft } from "lucide-react";
import { useCallback, useState } from "react";
import { keyLabel } from "@/editor/key-label";
import { iconBtn } from "@/editor/toolbar";

const KEY = "arture:pages";

// whether the list of pages is open is kept for the next document. on a phone it covers the
// page, so there it starts closed
export function usePages() {
  const [open, setOpen] = useState(
    () => window.innerWidth >= 768 && localStorage.getItem(KEY) === "open",
  );
  const show = useCallback((on: boolean) => {
    setOpen(on);
    if (window.innerWidth >= 768) localStorage.setItem(KEY, on ? "open" : "");
  }, []);
  return [open, show] as const;
}

export const PagesButton = ({ open, onClick }: { open: boolean; onClick: () => void }) => (
  <Tooltip label="Pages" keys={keyLabel("Mod \\")!}>
    <button
      type="button"
      aria-label="Pages"
      aria-expanded={open}
      onClick={onClick}
      className={iconBtn}
    >
      <PanelLeft size={16} strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
    </button>
  </Tooltip>
);
