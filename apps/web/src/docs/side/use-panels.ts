import { useEffect, useState } from "react";
import { useSide } from "@/components/frame/side";
import type { Panel } from "./list";

const KEY = "arture:pages";

// the list of pages stays open on the way from one page to the next
export function usePanels(id: string) {
  const [first] = useState<Panel | null>(() =>
    localStorage.getItem(KEY) === "open" ? "pages" : null,
  );
  const side = useSide<Panel>(id, first);
  const open = side.panel === "pages";
  useEffect(() => localStorage.setItem(KEY, open ? "open" : ""), [open]);
  return side;
}
