import type { Kind, Starter } from "@arture/templates/starters";
import { LayoutGrid } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Begin, Sheet } from "./sheet";

const Library = dynamic(() => import("@/components/library/library"), { ssr: false });

// the way from the few on show to the whole library
export function AllTemplates({
  kind,
  name = "All templates",
  w,
  h,
  onPick,
}: {
  kind: Kind;
  name?: string;
  w: number;
  h: number;
  onPick: (s: Starter) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Begin name={name} note="Search by what you need" onClick={() => setOpen(true)}>
        <Sheet w={w} h={h} zoom={1.2}>
          <LayoutGrid size={20} strokeWidth={1.25} absoluteStrokeWidth />
        </Sheet>
      </Begin>
      {open && <Library kind={kind} open onOpenChange={setOpen} onPick={onPick} />}
    </>
  );
}
