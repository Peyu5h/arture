"use client";

import { Button, Kbd } from "@arture/ui";
import { Menu, Plus, Search, Upload } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Card } from "@/components/cards";
import { LogoMark } from "@/components/logo";
import { docHref, localDocs } from "@/lib/local-docs";
import { AccountMenu } from "./account-menu";
import { NewMenu } from "./new-menu";
import { Recent } from "./recent";
import { Sidebar } from "./sidebar";
import type { Tab } from "./start/design";
import type { Kind } from "./start/kinds";
import { type Maker, MakerContext, maker } from "./start/make";
import { StartArea } from "./start/start";
import { usePhoto } from "./start/use-photo";
import { type Filters, TemplatesRow } from "./templates";
import { useFileDrop } from "./use-file-drop";
import { useSearchKey } from "./use-search-key";

const BrandDialog = dynamic(() => import("./brand-dialog").then((m) => m.BrandDialog), {
  ssr: false,
});
const Palette = dynamic(() => import("./palette").then((m) => m.Palette), { ssr: false });
const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };

export function Dashboard({ cards, filters }: { cards: Card[]; filters: Filters }) {
  const router = useRouter();
  const docs = useSyncExternalStore(localDocs.subscribe, localDocs.list, localDocs.serverList);
  const [ready, setReady] = useState(false);
  const [filter, setFilter] = useState<"all" | "starred">("all");
  const [palette, setPalette] = useState<boolean>();
  const [brand, setBrand] = useState(false);
  const [nav, setNav] = useState(false);
  const closeNav = useCallback(() => setNav(false), []);
  const [kind, setKind] = useState<Kind>("Design");
  const [tab, setTab] = useState<Tab>("Popular");
  const photo = usePhoto();
  const picker = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setReady(true);
    // here before the keys are pressed
    const later = setTimeout(() => setPalette((o) => o ?? false), 1000);
    return () => clearTimeout(later);
  }, []);

  const make = useMemo<Maker>(
    () => ({
      ...maker((doc) => router.push(docHref(doc))),
      ownSize() {
        setKind("Design");
        setTab("Your own");
        scrollTo({ top: 0 });
      },
      pickPhoto() {
        setKind("Photo");
        scrollTo({ top: 0 });
        photo.choose();
      },
      pickFiles: () => picker.current?.click(),
    }),
    [router, photo.choose],
  );

  // links to a template open it straight away; the param is dropped first so it runs once.
  // a link from outside does so before the page is drawn (open-template.ts)
  useEffect(() => {
    const slug = new URLSearchParams(location.search).get("template");
    if (slug === null) return;
    history.replaceState(null, "", location.pathname);
    const t = cards.find((c) => c.slug === slug);
    if (t) router.replace(docHref(localDocs.create(t.w, t.h, t.title, t.slug)));
  }, [router, cards]);

  const dragging = useFileDrop((files) => {
    // a single picture is what the photo starts are waiting for
    if (kind === "Photo" && files.length === 1 && files[0]!.type.startsWith("image/"))
      void photo.take(files[0]);
    else void make.files(files);
  });

  const typed = useRef<string | null>(null);
  useSearchKey(!!palette, setPalette, typed);

  return (
    <MakerContext value={make}>
      <div className="relative grid min-h-dvh grid-cols-1 bg-bg text-fg md:grid-cols-[240px_1fr]">
        <Sidebar
          count={docs.length}
          filter={filter}
          onFilter={setFilter}
          onBrand={() => setBrand(true)}
          open={nav}
          onClose={closeNav}
        />

        <div className="min-w-0">
          <header className="sticky top-0 z-(--z-panel) flex h-12 items-center gap-3 border-border border-b bg-bg px-4 lg:px-6">
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={nav}
              aria-controls="workspace-nav"
              onClick={() => setNav(true)}
              className="-ml-1.5 grid size-8 shrink-0 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring md:hidden"
            >
              <Menu {...icon} />
            </button>
            <LogoMark className="h-4 shrink-0 max-sm:hidden md:hidden" />
            <button
              type="button"
              onClick={() => setPalette(true)}
              onPointerEnter={() => void import("./palette")}
              className="flex h-8 w-full max-w-md items-center gap-2 rounded-md border border-border bg-bg-subtle px-2.5 text-fg-subtle text-sm transition-colors duration-(--duration-fast) hover:border-border-strong hover:text-fg-muted focus-visible:outline-2 focus-visible:outline-ring md:mx-auto"
            >
              <Search {...icon} />
              <span className="truncate">Search or start something</span>
              <Kbd className="ml-auto hidden sm:inline-flex">⌘K</Kbd>
            </button>
            <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
              <Button variant="ghost" onClick={make.pickFiles} className="hidden sm:inline-flex">
                <Upload {...icon} /> Import
              </Button>
              <input
                ref={picker}
                type="file"
                multiple
                aria-label="Choose files to import"
                className="hidden"
                onChange={(e) => {
                  void make.files(e.target.files);
                  e.target.value = "";
                }}
              />
              <NewMenu>
                <Button variant="primary">
                  <Plus {...icon} /> New
                </Button>
              </NewMenu>
              <AccountMenu />
            </div>
          </header>

          <main className="mx-auto w-full max-w-360 px-6 pt-8 pb-16 lg:px-8">
            <StartArea
              kind={kind}
              onKind={setKind}
              tab={tab}
              onTab={setTab}
              cards={cards}
              photo={photo}
            />
            {docs.length > 0 && (
              <Recent docs={docs} ready={ready} filter={filter} onFilter={setFilter} />
            )}
            <TemplatesRow cards={cards} filters={filters} onUse={make.template} />
          </main>
        </div>

        <input
          ref={photo.input}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
          aria-label="Choose a photo"
          className="hidden"
          onChange={(e) => {
            void photo.take(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {brand && <BrandDialog onClose={() => setBrand(false)} />}
        {palette !== undefined && (
          <Palette open={palette} onOpenChange={setPalette} docs={docs} typed={typed} />
        )}

        {dragging && (
          <div className="pointer-events-none fixed inset-2 z-(--z-dialog) grid place-items-center rounded-lg border-2 border-ring border-dashed bg-bg/90 text-center">
            <div>
              <p className="font-medium text-lg">Drop to open</p>
              <p className="mt-1 max-w-96 text-balance text-fg-muted text-sm">
                Pictures become a design, clips and sound a video, Word and Markdown a document.
                PDF, PowerPoint and Excel cannot be opened yet.
              </p>
            </div>
          </div>
        )}
      </div>
    </MakerContext>
  );
}
