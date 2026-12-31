import { useEffect, useState } from "react";
import { type Link, linksIn } from "../note/in-file";
import type { PageNode, PdfSession } from "../session";
import { showPage } from "../view";

const look =
  "absolute rounded-xs hover:bg-[#2563eb1f] focus-visible:outline-2 focus-visible:outline-[#2563eb]";

// links of the file, over the words they belong to
export function PageLinks({ s, page }: { s: PdfSession; page: PageNode }) {
  const [links, setLinks] = useState<Link[]>([]);
  const { file, page: n, turn } = page.source!;
  useEffect(() => {
    let off = false;
    linksIn(s, { file, page: n, turn, gone: [], strings: 0 }).then(
      (all) => !off && setLinks(all),
      () => undefined,
    );
    return () => {
      off = true;
    };
  }, [s, file, n, turn]);
  return links.map(({ box: { x: left, y: top, w: width, h: height }, to }) => {
    const props = { "data-field": "", className: look, style: { left, top, width, height } };
    const key = `${left} ${top}`;
    if ("url" in to)
      return (
        <a
          key={key}
          {...props}
          href={to.url}
          target="_blank"
          rel="noopener noreferrer"
          title={to.url}
          aria-label={to.url}
        />
      );
    const at = s.pages.findIndex((p) => p.source?.file === to.file && p.source.page === to.page);
    if (at < 0) return null;
    return (
      <button
        key={key}
        {...props}
        type="button"
        title={`Page ${at + 1}`}
        aria-label={`Go to page ${at + 1}`}
        onClick={() => s.vp && showPage(s.vp, s.pages[at]!.id)}
      />
    );
  });
}
