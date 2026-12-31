import { useState } from "react";
import { SearchField } from "@/components/frame/search-field";
import { ShapeGrid } from "../node/shape-grid";

export function ShapesPanel({ onPick }: { onPick: (name: string) => void }) {
  const [q, setQ] = useState("");
  return (
    <>
      <SearchField label="Search shapes" value={q} onChange={setQ} />
      <div className="px-3 pb-3">
        <ShapeGrid q={q} onPick={onPick} className="grid-cols-5" />
      </div>
    </>
  );
}
