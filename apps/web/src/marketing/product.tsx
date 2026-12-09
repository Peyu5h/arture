import Image, { type StaticImageData } from "next/image";
import { Scene } from "./scene";
import dashDark from "./shots/dashboard-dark.webp";
import dashLight from "./shots/dashboard-light.webp";
import editorDark from "./shots/editor-dark.webp";
import editorLight from "./shots/editor-light.webp";

function Shot({
  light,
  dark,
  alt,
}: {
  light: StaticImageData;
  dark: StaticImageData;
  alt: string;
}) {
  const sizes = "(min-width: 1152px) 800px, 80vw";
  return (
    <div className="overflow-hidden rounded-lg border border-border-strong bg-surface shadow-lg">
      <Image src={light} alt={alt} sizes={sizes} className="block h-auto w-full dark:hidden" />
      <Image src={dark} alt={alt} sizes={sizes} className="hidden h-auto w-full dark:block" />
    </div>
  );
}

export function Product() {
  return (
    <Scene id="product" track="pass" aria-labelledby="product-title" className="overflow-hidden">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-fg-subtle text-xs">01 / Today&apos;s build</p>
            <h2 id="product-title" className="mt-4 max-w-2xl text-balance font-semibold text-4xl">
              Not a mockup.{" "}
              <span className="font-display font-normal">The app as it is today.</span>
            </h2>
          </div>
          <p className="max-w-sm text-fg-muted">
            Captured from the running product: a home for every draft, and a canvas with frames,
            shapes, text, layers, undo and autosave.
          </p>
        </div>
        <div className="product-stack relative mt-14">
          <div className="w-4/5">
            <Shot
              light={dashLight}
              dark={dashDark}
              alt="Arture home with recent designs and formats"
            />
          </div>
          <div className="parallax absolute top-1/4 right-0 w-3/5">
            <Shot
              light={editorLight}
              dark={editorDark}
              alt="The Arture editor with a poster selected"
            />
          </div>
        </div>
      </div>
    </Scene>
  );
}
