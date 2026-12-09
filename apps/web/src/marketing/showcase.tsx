import Image from "next/image";
import { FormatArt } from "@/dashboard/format-art";
import type { ArtKind } from "@/lib/presets";
import { at } from "./at";
import { Scene } from "./scene";
import editorDark from "./shots/editor-dark.webp";
import editorLight from "./shots/editor-light.webp";

const MODULES: { word: string; kind: ArtKind; line: string; live?: boolean }[] = [
  {
    word: "Design",
    kind: "square",
    line: "A fast canvas with frames, shapes, text, layers and undo you can trust.",
    live: true,
  },
  {
    word: "Slides",
    kind: "slides",
    line: "Decks from an outline, one layout per idea, on the same canvas.",
  },
  {
    word: "Docs",
    kind: "doc",
    line: "Long-form writing where suggestions arrive as changes you accept.",
  },
  { word: "Sheets", kind: "sheet", line: "Formulas and charts in a grid that shares your brand." },
  { word: "Video", kind: "video", line: "Cut, caption and export short reels in the browser." },
  { word: "Sites", kind: "site", line: "Pages assembled from the designs you already made." },
];
const n = MODULES.length;

function Status({ live }: { live?: boolean }) {
  return live ? (
    <span className="inline-flex h-6 items-center gap-1.5 rounded-sm bg-highlight px-2 font-medium text-highlight-fg text-xs">
      <span className="size-1.5 rounded-full bg-brand" /> Live in preview
    </span>
  ) : (
    <span className="inline-flex h-6 items-center rounded-sm bg-surface-active px-2 font-medium text-fg-muted text-xs">
      Planned
    </span>
  );
}

export function Showcase() {
  return (
    <>
      <Scene
        id="modules"
        aria-labelledby="modules-title"
        className="scene-4 relative hidden md:block"
      >
        <div className="sticky top-0 mx-auto grid h-dvh max-w-6xl grid-cols-12 items-center gap-8 px-6">
          <div className="col-span-5">
            <h2 id="modules-title" className="font-mono text-fg-subtle text-xs">
              02 / One suite
            </h2>
            <div className="giant giant-window mt-4 font-display">
              <div className="words">
                {MODULES.map((m) => (
                  <p key={m.word}>{m.word}.</p>
                ))}
              </div>
            </div>
            <div className="relative mt-6 h-24">
              {MODULES.map((m, i) => (
                <div
                  key={m.word}
                  style={at(i ? i / n : -1, 0.02, i === n - 1 ? 1.01 : (i + 1) / n)}
                  className="window show absolute inset-0"
                >
                  <p className="max-w-sm text-fg-muted text-lg">{m.line}</p>
                  <div className="mt-3">
                    <Status live={m.live} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative col-span-7 aspect-4/3 overflow-hidden rounded-lg border border-border bg-canvas">
            <div aria-hidden className="absolute inset-0 dot-grid" />
            {MODULES.map((m, i) => (
              <div
                key={m.word}
                style={at(i ? i / n : -1, 0.02, i === n - 1 ? 1.01 : (i + 1) / n)}
                className="window fade absolute inset-8"
              >
                {i === 0 ? <EditorShot /> : <FormatArt kind={m.kind} className="size-full" />}
              </div>
            ))}
          </div>
        </div>
      </Scene>

      <section aria-label="One suite" className="mx-auto max-w-6xl px-6 py-20 md:hidden">
        <p className="font-mono text-fg-subtle text-xs">02 / One suite</p>
        <ul className="mt-6 space-y-10">
          {MODULES.map((m) => (
            <li key={m.word}>
              <div className="aspect-4/3 overflow-hidden rounded-lg border border-border bg-canvas p-6">
                <FormatArt kind={m.kind} className="size-full" />
              </div>
              <p className="mt-4 font-display text-5xl">{m.word}.</p>
              <p className="mt-2 text-fg-muted">{m.line}</p>
              <div className="mt-3">
                <Status live={m.live} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function EditorShot() {
  const cls = "absolute inset-0 m-auto h-auto w-full rounded-md ring-1 ring-border-strong";
  return (
    <>
      <Image src={editorLight} alt="" sizes="700px" className={`${cls} dark:hidden`} />
      <Image src={editorDark} alt="" sizes="700px" className={`${cls} hidden dark:block`} />
    </>
  );
}
