import { type DesignId, type Laid, layOut, type Resume } from "@arture/resume";
import { useEffect, useMemo, useRef, useState } from "react";
import { loadDesign, measure } from "./fonts";

// the pages of a resume, once the letters of its design are here. until then the last ones stay
export function useLaid(r: Resume, design: DesignId = r.look.design): Laid | null {
  const [ready, setReady] = useState<DesignId>();
  const last = useRef<Laid | null>(null);
  useEffect(() => {
    let live = true;
    // without them it is drawn in what the browser has
    void loadDesign(design)
      .catch(() => {})
      .then(() => live && setReady(design));
    return () => {
      live = false;
    };
  }, [design]);
  return useMemo(() => {
    if (ready !== design) return last.current;
    const look = design === r.look.design ? r.look : { ...r.look, design, color: null };
    last.current = layOut({ ...r, look }, measure);
    return last.current;
  }, [r, ready, design]);
}
