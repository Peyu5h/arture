import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  toast,
} from "@arture/ui";
import { useEffect, useRef, useState } from "react";
import type { PdfSession } from "../session";
import { LANGUAGES, type Language } from "./languages";

const KEPT = "arture:pdf-language";
const begin = () => {
  const was = localStorage.getItem(KEPT);
  return LANGUAGES.find((l) => l.value === was)?.value ?? "eng";
};

// makes the words of scanned pages words: to be found, copied and read out
export default function ScanWindow({ s }: { s: PdfSession }) {
  const [language, setLanguage] = useState<Language>(begin);
  // null until the pages were looked at
  const [scans, setScans] = useState<string[] | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const job = useRef<AbortController>(null);
  useEffect(() => {
    void import("./read").then(({ scansIn }) => scansIn(s)).then(setScans);
    return () => job.current?.abort();
  }, [s]);

  const close = () => s.set("scanning", false);
  const count = scans?.length ?? 0;
  const read = async () => {
    if (!scans) return;
    job.current = new AbortController();
    const { signal } = job.current;
    localStorage.setItem(KEPT, language);
    setDone(0);
    try {
      const { readScans } = await import("./read");
      const words = await readScans(s, scans, language, { signal, onPage: setDone });
      if (signal.aborted) return;
      close();
      if (words)
        toast(`${words} words can be found now`, {
          description: "They are in the file you save as well.",
        });
      else toast("No words were found", { description: "Is it another language?" });
    } catch (e) {
      if (signal.aborted) return;
      console.warn(e);
      setDone(null);
      toast.error("The pages could not be read", {
        description: navigator.onLine
          ? "The letters of this language could not be loaded. Try again in a moment."
          : "This needs a connection the first time a language is used.",
      });
    }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent
        title="Read scanned pages"
        description="Finds the words in pictures of pages, so you can search, copy and mark them. It all happens on this device."
      >
        {done === null ? (
          <div className="space-y-1.5">
            <p className="text-fg-muted text-xs">Language</p>
            <Select value={language} onValueChange={(v) => setLanguage(v as Language)}>
              <SelectTrigger aria-label="Language">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((l) => (
                  <SelectItem key={l.value} value={l.value}>
                    {l.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {scans && !count && (
              <p className="text-fg-muted text-xs">
                Every page already has its words. Nothing here is a scan.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <p role="status" className="text-xs">
              {`Reading page ${Math.min(done + 1, count)} of ${count}`}
            </p>
            <div className="h-1 overflow-hidden rounded-full bg-surface-active">
              <div
                className="h-full bg-fg transition-[width]"
                style={{ width: `${((done + 0.5) / count) * 100}%` }}
              />
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={close}>
            {done === null ? "Cancel" : "Stop"}
          </Button>
          <Button variant="primary" disabled={!count || done !== null} onClick={() => void read()}>
            {!scans ? "Looking" : count === 1 ? "Read 1 page" : `Read ${count} pages`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
