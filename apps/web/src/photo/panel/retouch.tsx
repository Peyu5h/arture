import type { Layer } from "@arture/photo";
import type { PhotoEdit } from "@arture/schema";
import { useState } from "react";
import { EditButtons } from "@/editor/edit-buttons";
import { retouch } from "../retouch";
import type { Session } from "../session";

type Ended = { edit: PhotoEdit["edit"]; error?: string };

// what our cloud can do to the picture of a layer. that it is under way shows below the picture
export function RetouchPanel({ s, layer }: { s: Session; layer: Layer }) {
  const [ended, setEnded] = useState<Ended | null>(null);
  const start = async (wish: PhotoEdit) => {
    setEnded(null);
    const r = await retouch(s, layer.id, wish);
    setEnded({ edit: wish.edit, ...(!r.ok && { error: r.error }) });
  };
  return (
    <section aria-label="Retouch" className="border-border border-b p-3">
      <EditButtons
        off={!!s.busy}
        cut={false}
        busy={null}
        done={ended && !ended.error ? ended.edit : undefined}
        error={ended?.error}
        start={(wish) => void start(wish)}
      />
    </section>
  );
}
