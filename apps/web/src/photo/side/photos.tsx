import { toast } from "@arture/ui";
import { useDeferredValue, useState } from "react";
import { SearchField } from "@/components/frame/search-field";
import { keyOf, PhotoGrid } from "@/editor/insert/photo-grid";
import { searchPhotos } from "@/lib/stock";
import type { Photo } from "@/server/photos-schema";
import { StockList } from "@/video/panel/stock-list";
import { useResults } from "@/video/panel/use-results";
import { photoFile } from "@/video/stock-file";
import { bring } from "../bring";
import type { Session } from "../session";

// stock photos: the first makes the picture, others lie on it as layers
export function PhotosPanel({ s }: { s: Session }) {
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const r = useResults<Photo>(useDeferredValue(query.trim()), keyOf, async (q, page, signal) => {
    const got = await searchPhotos(q, page, signal);
    return { items: got.photos, failed: got.errors.length > 0, missing: got.missing.length === 3 };
  });
  const add = async (p: Photo) => {
    setBusy(keyOf(p));
    try {
      const { name, type, get } = photoFile(p);
      await bring(s, [new File([await get()], name, { type })]);
    } catch {
      toast("That photo could not be fetched", { description: "Check your connection." });
    } finally {
      setBusy(null);
    }
  };
  return (
    <>
      <SearchField label="Search photos" value={query} onChange={setQuery} />
      <StockList
        what="photos"
        from={["unsplash", "pexels", "pixabay"]}
        empty={!r.items.length}
        {...r}
      >
        <PhotoGrid
          items={r.items}
          busy={busy}
          loading={r.state === "loading"}
          onPick={add}
          onBroken={r.drop}
        />
      </StockList>
    </>
  );
}
