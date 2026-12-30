import { Button, toast } from "@arture/ui";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { safeName } from "@/editor/export/files";
import { localDocs } from "@/lib/local-docs";
import { toDesign } from "@/lib/photo-trip";
import { storeFile } from "@/lib/store-file";
import type { Session } from "../session";
import { encode, render } from "./render";

const FINE = 95;

const STRIP = 256;
function seeThrough(canvas: HTMLCanvasElement) {
  const { width, height } = canvas;
  const ctx = canvas.getContext("2d")!;
  for (let y = 0; y < height; y += STRIP) {
    const { data } = ctx.getImageData(0, y, width, Math.min(STRIP, height - y));
    for (let i = 3; i < data.length; i += 4) if (data[i]! < 255) return true;
  }
  return false;
}

// see-through parts need a format that keeps them; not every browser writes the small one
async function finished(s: Session) {
  const canvas = await render(s, 1);
  if (!seeThrough(canvas)) return encode(canvas, "jpg", FINE);
  return encode(canvas, "webp", FINE).catch(() => encode(canvas, "png", 100));
}

export const useFromDesign = (id: string) =>
  useSyncExternalStore(
    localDocs.subscribe,
    () => !!localDocs.get(id)?.from,
    () => false,
  );

// puts the finished picture where it came from
export function BackButton({ s }: { s: Session }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      const blob = await finished(s);
      const name = safeName(localDocs.get(s.id)?.title ?? "photo");
      const kept = await storeFile(
        new File([blob], `${name}.${blob.type.split("/")[1]}`, { type: blob.type }),
      );
      if (typeof kept === "string") throw new Error(kept);
      const href = toDesign(s.id, kept);
      if (href) router.push(href);
    } catch (e) {
      setBusy(false);
      toast.error("The picture could not be put back", {
        description: e instanceof Error ? e.message : String(e),
      });
    }
  };
  return (
    <Button
      variant="primary"
      className="ml-1"
      disabled={busy || s.photo.empty}
      aria-busy={busy}
      onClick={() => void go()}
    >
      {busy ? "Putting it back" : "Use in design"}
    </Button>
  );
}
