"use client";

import { Engine } from "@arture/engine";
import { Button, cn } from "@arture/ui";
import { EyeOff } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";
import { loadCanvasFonts } from "@/lib/canvas-fonts";
import { images } from "@/lib/images";
import { localDocs, UNTITLED } from "@/lib/local-docs";
import { slidesOf, step } from "./deck";
import { useNow } from "./elapsed";
import { SlidePicture } from "./picture";
import { Controls, Notes } from "./presenter-parts";
import { fontsReady } from "./ready";
import { bindKeys, Show, useShow } from "./show";

// reads the saved design and lets go of it: this window never writes, the stage sends its changes
async function openDeck(docId: string) {
  const ydoc = new Y.Doc();
  const saved = new IndexeddbPersistence(`arture:doc:${docId}`, ydoc);
  await saved.whenSynced;
  await saved.destroy();
  const engine = new Engine(ydoc);
  await Promise.all([loadCanvasFonts(), fontsReady(engine)]);
  void images.ready(engine);
  return engine;
}

export function Presenter({ docId }: { docId: string }) {
  const [show, setShow] = useState<Show | null>(null);
  useEffect(() => {
    let made: Show | undefined;
    let over = false;
    void openDeck(docId).then((engine) => {
      if (over) return;
      const at = location.hash.slice(1) || slidesOf(engine)[0]?.id || "";
      made = new Show(engine, docId, "presenter", at);
      setShow(made);
    });
    return () => {
      over = true;
      made?.close();
    };
  }, [docId]);
  return show ? <Room show={show} title={localDocs.get(docId)?.title ?? UNTITLED} /> : <Waiting />;
}

const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

function Room({ show, title }: { show: Show; title: string }) {
  const { engine } = show;
  const { at, black, live } = useShow(show);
  useSyncExternalStore(
    (l) => engine.store.subscribe(l),
    () => engine.store.version,
  );
  const now = useNow();
  useEffect(() => bindKeys(show, () => {}), [show]);
  useEffect(() => {
    document.title = `Presenter · ${title}`;
  }, [title]);
  const slides = slidesOf(engine);
  const slide = slides.find((s) => s.id === at) ?? slides[0];
  const next = slide && step(slides, slide.id, 1);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: a pressed button must not keep the focus, or space presses it again
    <div
      onMouseDown={(e) => {
        if ((e.target as Element).closest("button")) e.preventDefault();
      }}
      className="flex h-dvh flex-col bg-bg text-fg text-sm"
    >
      <header className="flex h-12 shrink-0 items-center gap-3 border-border border-b bg-surface px-4">
        <h1 className="truncate font-medium">{title}</h1>
        <p role="status" className="truncate text-fg-muted text-xs">
          {!live && "Not on screen. Press Present in the editor."}
        </p>
        <span className="flex-1" />
        <time className="text-fg-muted tabular-nums">{time.format(now)}</time>
        <Button disabled={!live} onClick={show.end}>
          End show
        </Button>
      </header>
      {slide ? (
        <>
          <main className="flex min-h-0 flex-1 max-md:flex-col max-md:overflow-y-auto">
            <section
              aria-label="Current slide"
              className="flex min-w-0 flex-col gap-3 p-4 max-md:shrink-0 md:flex-[3]"
            >
              <div className="relative min-h-0 md:flex-1">
                <SlidePicture
                  engine={engine}
                  id={slide.id}
                  className="aspect-video w-full md:aspect-auto md:h-full"
                />
                {black && (
                  <p className="absolute inset-0 grid place-items-center bg-black/90 text-white">
                    The screen is black. Press B to bring the slide back.
                  </p>
                )}
              </div>
              <Controls show={show} />
            </section>
            <div className="flex min-w-0 flex-col border-border max-md:border-t md:flex-[2] md:border-l">
              <section aria-label="Next slide" className="shrink-0 p-4 max-md:hidden">
                <Label>Next</Label>
                {next ? (
                  <SlidePicture
                    engine={engine}
                    id={next}
                    className="mx-auto aspect-video w-full max-w-[min(100%,48vh)]"
                  />
                ) : (
                  <p className="mx-auto grid aspect-video w-full max-w-[min(100%,48vh)] place-items-center bg-bg-subtle text-fg-muted">
                    Last slide
                  </p>
                )}
              </section>
              <Notes text={slide.notes ?? ""} />
            </div>
          </main>
          <List show={show} />
        </>
      ) : (
        <div className="grid flex-1 place-items-center p-6 text-center">
          <p className="max-w-xs text-fg-muted">
            The slides are not here yet. Press Present in the editor and they will come up.
          </p>
        </div>
      )}
    </div>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <h2 className="mb-2 font-medium text-fg-muted text-xs">{children}</h2>;
}

// every slide, to jump to; hidden ones too, since a question may need one
function List({ show }: { show: Show }) {
  const { at } = useShow(show);
  const on = useRef<HTMLButtonElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: when another slide is on
  useEffect(() => {
    on.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [at]);
  return (
    <nav aria-label="Slides" className="shrink-0 overflow-x-auto border-border border-t bg-surface">
      <ol className="flex h-[72px] w-max items-center gap-3 px-4">
        {slidesOf(show.engine).map((s, i) => (
          <li key={s.id}>
            <button
              ref={s.id === at ? on : null}
              type="button"
              aria-label={`Slide ${i + 1}${s.skipped ? ", hidden" : ""}`}
              aria-current={s.id === at ? "true" : undefined}
              onClick={() => show.go(s.id)}
              className={cn(
                "relative block rounded-xs outline-none focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-3",
                s.id === at
                  ? "shadow-[0_0_0_2px_var(--selection)]"
                  : "shadow-[0_0_0_1px_var(--border)] hover:shadow-[0_0_0_1px_var(--fg-subtle)]",
              )}
            >
              <SlidePicture
                engine={show.engine}
                id={s.id}
                style={{ aspectRatio: `${s.w} / ${s.h}` }}
                className={cn("h-12", s.skipped && "opacity-30")}
              />
              {s.skipped && (
                <EyeOff
                  size={14}
                  strokeWidth={1.5}
                  aria-hidden
                  className="absolute inset-0 m-auto"
                />
              )}
              <span className="absolute bottom-0.5 left-0.5 rounded-xs bg-surface px-1 text-[10px] text-fg-muted tabular-nums leading-[14px]">
                {i + 1}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Waiting() {
  return (
    <div aria-busy className="flex h-dvh flex-col bg-bg">
      <div className="h-12 border-border border-b bg-surface" />
      <div className="flex min-h-0 flex-1 gap-4 p-4">
        <div className="flex-[3] animate-pulse rounded-xs bg-surface-hover" />
        <div className="h-1/3 flex-[2] animate-pulse rounded-xs bg-surface-hover max-md:hidden" />
      </div>
      <div className="h-[72px] border-border border-t bg-surface" />
    </div>
  );
}
