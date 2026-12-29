import type { MouseEvent } from "react";

// a click on the name of another page opens it
export function followPage(e: MouseEvent, go: (path: string) => void) {
  const link = (e.target as Element).closest<HTMLAnchorElement>("a.doc-page[href]");
  if (!link) return;
  e.preventDefault();
  if (e.metaKey || e.ctrlKey) window.open(link.href, "_blank", "noopener");
  else go(link.pathname);
}
