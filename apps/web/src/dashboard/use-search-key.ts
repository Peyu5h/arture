import { type RefObject, useEffect } from "react";

// ctrl or cmd k, from anywhere. what is typed before the search is on the screen belongs to the
// search, not to whatever button has the focus: it waits in typed, which is null when nobody waits
export function useSearchKey(
  open: boolean,
  setOpen: (o: boolean) => void,
  typed: RefObject<string | null>,
) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (e.key.toLowerCase() === "k" && mod) {
        e.preventDefault();
        typed.current = open ? null : "";
        setOpen(!open);
      } else if (typed.current !== null && !mod && e.key !== "Tab") {
        e.preventDefault();
        e.stopPropagation();
        if (e.key.length === 1) typed.current += e.key;
        else if (e.key === "Backspace") typed.current = typed.current.slice(0, -1);
      }
    };
    addEventListener("keydown", onKey, true);
    return () => removeEventListener("keydown", onKey, true);
  }, [open, setOpen, typed]);
}
