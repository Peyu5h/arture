import { cn } from "@arture/ui";
import { ImageUp } from "lucide-react";
import { type ReactNode, useState } from "react";
import { GROUPS, type Size, sizeText } from "@/lib/presets";
import { AllTemplates } from "./all-templates";
import { useMaker } from "./make";
import { Begin, fit, row, Sheet } from "./sheet";
import type { Photo } from "./use-photo";

const BIG = 1.35;
const MOST = 4000;
const SHAPES = ["1:1", "4:5", "3:4", "9:16", "4:3", "16:9"];
const [wide] = GROUPS.Slides;
const CROPS = [...GROUPS.Social.slice(0, 7), wide!, GROUPS.Print[0]!];
const DESIGNS = [...GROUPS.Social.slice(0, 4), wide!, ...GROUPS.Print.slice(0, 3)];

const Img = ({ src, className }: { src: string; className?: string }) => (
  // biome-ignore lint/performance/noImgElement: a small sample or a file on this device
  <img src={src} alt="" className={cn("absolute inset-0 size-full object-cover", className)} />
);
const Right = ({ children }: { children: ReactNode }) => (
  <span className="absolute inset-0 border-white [clip-path:inset(0_0_0_50%)]">{children}</span>
);
const half = <span className="absolute inset-y-0 left-1/2 w-px bg-zinc-950" />;
const SAMPLE = "/start/photo.webp";

// what each one does, shown on the same small photo
const ART = {
  cutout: (
    <>
      <Img src={SAMPLE} />
      <Right>
        <span className="absolute inset-0 bg-[conic-gradient(#d4d4d8_25%,#fff_0_50%,#d4d4d8_0_75%,#fff_0)] bg-[length:12px_12px]" />
        <Img src="/start/cut.webp" />
      </Right>
      {half}
    </>
  ),
  crop: (
    <>
      <Img src={SAMPLE} className="opacity-35" />
      <span className="absolute inset-0 [clip-path:inset(14%_14%_30%_14%)]">
        <Img src={SAMPLE} />
      </span>
      <span className="absolute inset-[14%_14%_30%] border border-zinc-950" />
    </>
  ),
  edit: (
    <>
      <Img src={SAMPLE} className="brightness-90 contrast-75 saturate-50" />
      <Right>
        <Img src={SAMPLE} className="contrast-110 saturate-150" />
      </Right>
      {half}
    </>
  ),
  expand: (
    <span className="absolute inset-[16%_24%] border border-zinc-950 border-dashed">
      <Img src={SAMPLE} />
    </span>
  ),
  design: (
    <>
      <Img src={SAMPLE} className="h-[62%]" />
      <span className="absolute bottom-[21%] left-[9%] h-[7%] w-[62%] bg-zinc-900" />
      <span className="absolute bottom-[13%] left-[9%] h-px w-[74%] bg-zinc-500" />
      <span className="absolute bottom-[8%] left-[9%] h-px w-[52%] bg-zinc-500" />
    </>
  ),
};
type Job = keyof typeof ART;
const JOBS: { id: Job; name: string; note: string }[] = [
  { id: "edit", name: "Edit it", note: "Light, retouch, layers" },
  { id: "cutout", name: "Remove background", note: "Keeps the subject" },
  { id: "crop", name: "Crop to a size", note: "Post, story, print" },
  { id: "expand", name: "Expand", note: "Paints new edges" },
  { id: "design", name: "Put on a design", note: "Add words and shapes" },
];
const ASKS = { crop: "Crop to", expand: "Expand to", design: "Put it on" } as const;
type Asks = keyof typeof ASKS;
const asks = (j: Job): j is Asks => j in ASKS;

export function PhotoStarts({ photo }: { photo: Photo }) {
  const make = useMaker();
  const [job, setJob] = useState<Asks | null>(null);
  const { file, url } = photo;

  const pick = (j: Job) =>
    photo.need((f) => {
      if (asks(j)) setJob(j);
      else if (j === "edit") make.edit([new File([f.blob], f.name, { type: f.blob.type })]);
      else make.photo(f, { job: j });
    });
  const sizes: Size[] =
    job === "crop"
      ? CROPS
      : job === "design"
        ? DESIGNS
        : file
          ? SHAPES.flatMap((shape) => grown(shape, file.width, file.height))
          : [];
  const go = (s: Size) => {
    if (!file) return;
    if (job === "expand") make.photo(file, { size: s, margin: 0, job: `expand ${s.id}` });
    else make.photo(file, { size: s, ...(job === "design" && { margin: 0.12 }) });
  };

  return (
    <>
      <h2 className="font-semibold text-sm">
        {file ? "What should happen to it?" : "Choose a photo, or what you came to do"}
      </h2>
      <ul className={`${row} mt-5`}>
        {file && url ? (
          <Begin name="Your photo" note="Choose another" onClick={() => photo.choose()}>
            <span
              style={fit(file.width, file.height, BIG)}
              className="relative block ring-1 ring-border-control group-hover:ring-fg"
            >
              <Img src={url} />
            </span>
          </Begin>
        ) : (
          <Begin name="Choose a photo" note="Or drop one here" onClick={() => photo.choose()}>
            <Sheet w={4} h={3} zoom={1.45} className="border-dashed">
              <ImageUp size={20} strokeWidth={1.25} absoluteStrokeWidth />
            </Sheet>
          </Begin>
        )}
        {JOBS.map(({ id, name, note }) => (
          <Begin
            key={id}
            name={name}
            note={note}
            {...(asks(id) && { "aria-pressed": job === id })}
            onClick={() => pick(id)}
          >
            <Sheet
              w={300}
              h={390}
              zoom={BIG}
              className="bg-white outline-ring outline-offset-3 group-aria-pressed:outline-2"
            >
              {ART[id]}
            </Sheet>
          </Begin>
        ))}
        {!file && (
          <AllTemplates
            kind="photo"
            w={300}
            h={390}
            onPick={(ready) => make.edit(undefined, ready)}
          />
        )}
      </ul>
      {job && file && url && (
        <div className="fade-in animate-in duration-(--duration-base)">
          <h2 className="mt-9 font-semibold text-sm">{ASKS[job]}</h2>
          <ul className={`${row} mt-5`}>
            {sizes.map((s) => (
              <Begin
                key={s.id}
                name={s.name}
                {...(job !== "expand" && { note: sizeText(s) })}
                onClick={() => go(s)}
              >
                <Sheet w={s.w} h={s.h} className={cn(job === "expand" && "border-dashed")}>
                  <Img
                    src={url}
                    className={cn(
                      job !== "crop" && "object-contain",
                      job === "design" && "inset-[12%] size-[76%]",
                    )}
                  />
                </Sheet>
              </Begin>
            ))}
          </ul>
        </div>
      )}
      <button
        type="button"
        onClick={() => make.edit()}
        className="mt-7 rounded-xs text-fg-muted text-xs underline-offset-4 hover:text-fg hover:underline focus-visible:outline-2 focus-visible:outline-ring"
      >
        Or begin with a blank picture
      </button>
    </>
  );
}

// the page round a photo that grows to another shape; none when it has that shape already
function grown(shape: string, w: number, h: number): Size[] {
  const [a, b] = shape.split(":").map(Number);
  const r = a! / b!;
  if (Math.abs(r / (w / h) - 1) < 0.03) return [];
  const [pw, ph] = r > w / h ? [h * r, h] : [w, w / r];
  const k = Math.min(1, MOST / Math.max(pw, ph));
  return [{ id: shape, name: shape, w: Math.round(pw * k), h: Math.round(ph * k) }];
}
