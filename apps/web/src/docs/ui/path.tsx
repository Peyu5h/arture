import { cn } from "@arture/ui";
import Link from "next/link";
import { Fragment, useSyncExternalStore } from "react";
import { pathTo } from "@/lib/doc-tree";
import { docHref, localDocs } from "@/lib/local-docs";
import { useTitle } from "./title";

// where this page is kept, and its own name once the title has scrolled away
export function Path({ id, named }: { id: string; named: boolean }) {
  const title = useTitle(id);
  const docs = useSyncExternalStore(localDocs.subscribe, localDocs.list, localDocs.serverList);
  const path = pathTo(docs, id);
  return (
    <>
      {path.length > 0 && (
        <nav
          aria-label="Kept in"
          className="flex min-w-0 items-center text-fg-muted text-sm max-md:hidden"
        >
          {path.map((d) => (
            <Fragment key={d.id}>
              <Link
                href={docHref(d)}
                className="max-w-40 truncate rounded-sm px-1.5 py-0.5 hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
              >
                {d.title}
              </Link>
              <span aria-hidden className="text-fg-subtle">
                /
              </span>
            </Fragment>
          ))}
        </nav>
      )}
      <span
        aria-hidden
        className={cn(
          "truncate px-1.5 font-medium text-sm transition-opacity duration-(--duration-base)",
          named ? "opacity-100" : "doc-unnamed opacity-0",
        )}
      >
        {title}
      </span>
    </>
  );
}
