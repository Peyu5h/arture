import { toast } from "@arture/ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LocalFile } from "@/lib/blobs";

// the photo somebody brought, for the photo starts and the box. what needed one goes on with it
export function usePhoto() {
  const [file, setFile] = useState<LocalFile | null>(null);
  const url = useMemo(() => file && URL.createObjectURL(file.blob), [file]);
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);
  const input = useRef<HTMLInputElement>(null);
  const next = useRef<((f: LocalFile) => void) | undefined>(undefined);

  const take = useCallback(async (f: File | undefined) => {
    if (!f) return;
    const { storeFile } = await import("@/lib/store-file");
    const r = await storeFile(f);
    if (typeof r === "string") return void toast("Could not open photo", { description: r });
    setFile(r);
    next.current?.(r);
    next.current = undefined;
  }, []);
  const choose = useCallback((then?: (f: LocalFile) => void) => {
    next.current = then;
    input.current?.click();
  }, []);
  // with the photo there already, at once
  const need = (then: (f: LocalFile) => void) => (file ? then(file) : choose(then));
  return { file, url, input, take, choose, need };
}
export type Photo = ReturnType<typeof usePhoto>;
