"use client";

import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tooltip,
} from "@arture/ui";
import { ArrowUp, ImageUp } from "lucide-react";
import { type RefObject, useState } from "react";
import { GROUPS, sizeText, VIDEO_SIZES } from "@/lib/presets";
import { BOX, type Kind, LENGTHS, SLIDE_COUNTS, SLIDES_FOR, slidesAsk, videoAsk } from "./kinds";
import { useMaker } from "./make";
import type { Photo } from "./use-photo";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };
const SIZES = [...GROUPS.Social, ...GROUPS.Print];
const WIDE = { w: 1920, h: 1080 };

// a first question with its answer already in place
function Question<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { id: T; name: string; note?: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as T)}>
      <SelectTrigger
        aria-label={label}
        className="w-auto min-w-0 whitespace-nowrap border-transparent bg-transparent text-fg-muted text-xs shadow-none hover:border-transparent hover:bg-surface-hover hover:text-fg"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.id} value={o.id}>
            {o.name}
            {o.note && <span className="ml-2 text-fg-muted tabular-nums">{o.note}</span>}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
const named = <T extends string>(all: readonly T[]) => all.map((id) => ({ id, name: id }));
const noted = (all: typeof SIZES) =>
  all.map((s) => ({ id: s.id, name: s.name, note: sizeText(s) }));

export function Box({
  kind,
  text,
  onText,
  outline,
  photo,
  input,
}: {
  kind: Kind;
  text: string;
  onText: (t: string) => void;
  // the text is an outline to follow, not a request
  outline: boolean;
  photo: Photo;
  input: RefObject<HTMLTextAreaElement | null>;
}) {
  const make = useMaker();
  const [size, setSize] = useState("post");
  const [whom, setWhom] = useState<(typeof SLIDES_FOR)[number]>("For anyone");
  const [count, setCount] = useState<(typeof SLIDE_COUNTS)[number]>("Any length");
  const [shape, setShape] = useState("reel");
  const [length, setLength] = useState<(typeof LENGTHS)[number]>("Any length");
  const { label, hint, go } = BOX[kind];
  const follow = kind === "Slides" && outline;

  const start = {
    Design: (t: string) => make.design(SIZES.find((s) => s.id === size)!, t),
    Slides: (t: string) => make.design(WIDE, slidesAsk(t, whom, count, outline)),
    Video: (t: string) =>
      make.video(VIDEO_SIZES.find((s) => s.id === shape)!, { ask: videoAsk(t, length) }),
    Doc: (t: string) => make.doc({ text: t }),
    Sheet: (t: string) => make.sheet({ text: t }),
    Photo: (t: string) => photo.need((f) => make.photo(f, { ask: t })),
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const t = text.trim();
        if (t) start[kind](t);
      }}
      className="flex flex-col rounded-lg border border-border-strong bg-surface-raised shadow-ctl transition-[border-color,box-shadow] duration-(--duration-fast) focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20"
    >
      <textarea
        ref={input}
        aria-label={follow ? "Outline for the slides" : label}
        value={text}
        onChange={(e) => onText(e.target.value)}
        onKeyDown={(e) => {
          // an outline, a document and a sheet have lines of their own
          const send =
            kind === "Doc" || kind === "Sheet" || follow ? e.metaKey || e.ctrlKey : !e.shiftKey;
          if (e.key !== "Enter" || !send || e.nativeEvent.isComposing) return;
          e.preventDefault();
          e.currentTarget.form?.requestSubmit();
        }}
        rows={follow ? 6 : 2}
        placeholder={follow ? "Paste your outline, one point on each line" : hint}
        className="block max-h-80 min-h-22 w-full flex-1 resize-none bg-transparent px-4 pt-3.5 text-base outline-none [field-sizing:content] placeholder:text-fg-subtle max-sm:text-lg"
      />
      <div className="flex min-w-0 items-center gap-1 px-2 pt-1 pb-2">
        {kind === "Design" && (
          <Question label="Size" value={size} options={noted(SIZES)} onChange={setSize} />
        )}
        {kind === "Slides" && !outline && (
          <>
            <Question
              label="Who it is for"
              value={whom}
              options={named(SLIDES_FOR)}
              onChange={setWhom}
            />
            <Question
              label="How many slides"
              value={count}
              options={named(SLIDE_COUNTS)}
              onChange={setCount}
            />
          </>
        )}
        {kind === "Video" && (
          <>
            <Question
              label="What it is for"
              value={shape}
              options={noted(VIDEO_SIZES)}
              onChange={setShape}
            />
            <Question
              label="How long"
              value={length}
              options={named(LENGTHS)}
              onChange={setLength}
            />
          </>
        )}
        {kind === "Photo" && (
          <Button
            variant="ghost"
            className="min-w-0 shrink px-2 text-xs"
            onClick={() => photo.choose()}
          >
            {photo.url ? (
              // biome-ignore lint/performance/noImgElement: a file on this device
              <img src={photo.url} alt="" className="size-5 rounded-xs object-cover" />
            ) : (
              <ImageUp {...icon} />
            )}
            <span className="truncate">{photo.file?.name ?? "Choose a photo"}</span>
          </Button>
        )}
        <span className="ml-auto" />
        <Tooltip label={go}>
          <Button
            type="submit"
            variant="primary"
            size="icon"
            aria-label="Start"
            disabled={!text.trim()}
          >
            <ArrowUp {...icon} />
          </Button>
        </Tooltip>
      </div>
    </form>
  );
}
