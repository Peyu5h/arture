import { useEffect } from "react";

// less than this is a bar of the browser
const LEAST = 120;

// how much of the page the keyboard of a phone covers, which no css tells on all of them
export function useKeyboard() {
  useEffect(() => {
    const seen = window.visualViewport;
    const root = document.documentElement;
    if (!seen || !matchMedia("(pointer: coarse)").matches) return;
    const fit = () => {
      const under = Math.round(window.innerHeight - seen.height * seen.scale);
      const typing = under > LEAST;
      root.toggleAttribute("data-typing", typing);
      root.style.setProperty("--keyboard", `${typing ? under : 0}px`);
      // the page was pushed up to show a field that now has room
      if (typing) window.scrollTo(0, 0);
    };
    seen.addEventListener("resize", fit);
    return () => {
      seen.removeEventListener("resize", fit);
      root.removeAttribute("data-typing");
      root.style.removeProperty("--keyboard");
    };
  }, []);
}
