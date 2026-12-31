import { LOCAL } from "@arture/photo";
import dynamic from "next/dynamic";
import { bringBack } from "@/components/history/restore";
import { TextPresets } from "@/editor/insert/text-presets";
import { putShape, putWords } from "../node/make";
import { AdjustPanel } from "../panel/adjust";
import { editOf } from "../panel/edit";
import { Layers } from "../panel/layers";
import { LooksBox } from "../panel/looks";
import type { Session } from "../session";
import type { Panel } from "./list";
import { PhotosPanel } from "./photos";
import { ShapesPanel } from "./shapes";

const HistoryPanel = dynamic(() => import("@/components/history/panel"), { ssr: false });

export function SidePanel({
  s,
  panel,
  onImport,
}: {
  s: Session;
  panel: Panel;
  onImport: () => void;
}) {
  if (panel === "photos") return <PhotosPanel s={s} />;
  if (panel === "history")
    return (
      <HistoryPanel
        id={s.id}
        ydoc={s.ydoc}
        onRestore={(was) => {
          bringBack(s.ydoc, was, LOCAL);
          s.camera.fit(s.photo.size);
        }}
      />
    );
  if (panel === "layers") return <Layers s={s} onImport={onImport} />;
  if (panel === "adjust") return <AdjustPanel s={s} />;
  if (s.photo.empty)
    return <p className="p-3 text-fg-subtle text-xs">Begin with a photo or a blank picture.</p>;
  if (panel === "text") return <TextPresets onPick={(p) => putWords(s, p)} />;
  if (panel === "shapes") return <ShapesPanel onPick={(name) => putShape(s, name)} />;
  const { layer } = s;
  return layer ? (
    <div className="p-3">
      <LooksBox key={layer.id} s={s} edit={editOf(s, layer)} />
    </div>
  ) : (
    <p className="p-3 text-fg-subtle text-xs">Choose a layer to give it a look.</p>
  );
}
