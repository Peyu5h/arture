import type { Entry } from "@arture/assets";
import { SegmentedControl, toast } from "@arture/ui";
import { useEffect, useState } from "react";
import { Browse } from "@/editor/insert/browse";
import { DRAG_TYPE } from "@/editor/insert/drag";
import { type Lib, loadLibrary } from "@/editor/insert/library";
import type { Drop } from "../add-media";
import type { Session } from "../session";
import { carry } from "./carry";
import { addSticker, STICKER_SECONDS } from "./sticker";

const TABS = [
  { value: "stickers", label: "Stickers" },
  { value: "elements", label: "Shapes" },
  { value: "icons", label: "Icons" },
] as const;

// the same library the design editor has, put on the picture
export function StickersPanel({ session }: { session: Session }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("stickers");
  const [lib, setLib] = useState<Lib | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    loadLibrary().then(setLib, () => setFailed(true));
  }, []);
  const add = (e: Entry, to?: Partial<Drop>) =>
    void addSticker(session, e, to).catch(() =>
      toast("That could not be added", { description: "Check your connection and try again." }),
    );
  return (
    <>
      <div className="shrink-0 px-3">
        <SegmentedControl
          label="Kind"
          items={TABS}
          value={tab}
          onChange={setTab}
          className="w-full [&>*]:flex-1"
        />
      </div>
      {failed ? (
        <p role="alert" className="p-4 text-fg-muted text-xs">
          The library did not load. Check your connection and open the panel again.
        </p>
      ) : (
        // biome-ignore lint/a11y/noStaticElementInteractions: passes on what a tile inside carries
        <div
          className="flex min-h-0 flex-1 flex-col"
          onDragStart={(ev) => {
            const e = lib?.byId.get(ev.dataTransfer.getData(DRAG_TYPE));
            const { fps } = session.tl.store.project;
            if (e)
              carry.now = { kind: "visual", dur: STICKER_SECONDS * fps, drop: (to) => add(e, to) };
          }}
          onDragEnd={() => {
            carry.now = null;
          }}
        >
          <Browse key={tab} tab={tab} lib={lib} onPick={(e) => add(e)} />
        </div>
      )}
    </>
  );
}
