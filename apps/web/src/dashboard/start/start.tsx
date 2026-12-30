"use client";

import { cn, Tabs, TabsContent, TabsList, TabsTrigger, Tooltip } from "@arture/ui";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { Card } from "@/components/cards";
import { Box } from "./box";
import { DesignStarts, type Tab } from "./design";
import { BOX, KINDS, type Kind } from "./kinds";
import type { Photo } from "./use-photo";

const Waiting = () => <div aria-busy className="h-44" />;
const load = {
  Slides: () => import("./slides").then((m) => m.SlideStarts),
  Video: () => import("./video").then((m) => m.VideoStarts),
  Doc: () => import("./doc").then((m) => m.DocStarts),
  Photo: () => import("./photo").then((m) => m.PhotoStarts),
};
const SlideStarts = dynamic(load.Slides, { loading: Waiting });
const VideoStarts = dynamic(load.Video, { loading: Waiting });
const DocStarts = dynamic(load.Doc, { loading: Waiting });
const PhotoStarts = dynamic(load.Photo, { loading: Waiting });

// one question, and everything that follows from its answer
export function StartArea({
  kind,
  onKind,
  tab,
  onTab,
  cards,
  photo,
}: {
  kind: Kind;
  onKind: (k: Kind) => void;
  // which blank canvases are on show
  tab: Tab;
  onTab: (t: Tab) => void;
  cards: Card[];
  photo: Photo;
}) {
  const [text, setText] = useState("");
  const [outline, setOutline] = useState(false);
  const [greeting, setGreeting] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    setGreeting(greet());
    const q = new URLSearchParams(location.search);
    const make = KINDS.find((k) => k.toLowerCase() === q.get("make"));
    if (make) onKind(make);
    const ask = q.get("prompt")?.trim();
    if (ask) {
      setText(ask.slice(0, 500));
      input.current?.focus();
    }
    if (make || ask) history.replaceState(null, "", location.pathname);
  }, [onKind]);
  const { examples } = BOX[kind];

  return (
    <Tabs
      value={kind}
      onValueChange={(k) => {
        onKind(k as Kind);
        setOutline(false);
      }}
    >
      <p className="h-5 text-fg-muted text-sm">{greeting}</p>
      <h1 id="making" className="mt-1 font-semibold text-3xl tracking-tight">
        What are you making?
      </h1>
      <TabsList
        aria-labelledby="making"
        className="mt-3 h-10 justify-start gap-5 overflow-x-auto px-0 [scrollbar-width:none] max-sm:justify-between max-sm:gap-3"
      >
        {KINDS.map((k) => (
          <TabsTrigger
            key={k}
            value={k}
            onPointerEnter={() => k !== "Design" && void load[k]()}
            className="h-9.5 shrink-0 text-base"
          >
            {k}
          </TabsTrigger>
        ))}
        <Tooltip label="Spreadsheets are on the way">
          <span className="flex h-9.5 shrink-0 items-center gap-1.5 text-base text-fg-subtle">
            Sheet <span className="text-2xs">soon</span>
          </span>
        </Tooltip>
      </TabsList>

      <TabsContent value={kind} forceMount tabIndex={-1} className="outline-none">
        <div className="mt-5 grid gap-x-8 gap-y-3 lg:grid-cols-12">
          <div className={cn("grid", examples.length ? "lg:col-span-8" : "lg:col-span-12")}>
            <Box
              kind={kind}
              text={text}
              onText={setText}
              outline={outline}
              photo={photo}
              input={input}
            />
          </div>
          {examples.length > 0 && (
            <ul
              aria-label="Examples"
              className="flex flex-wrap gap-x-4 gap-y-1 lg:col-span-4 lg:flex-col lg:flex-nowrap lg:gap-0 lg:divide-y lg:divide-border"
            >
              {examples.map((e) => (
                <li key={e.title}>
                  <button
                    type="button"
                    onClick={() => {
                      setText(e.prompt);
                      setOutline(false);
                      input.current?.focus();
                    }}
                    className="group flex h-7 w-full items-center gap-2.5 text-left text-fg-muted text-sm transition-colors duration-(--duration-fast) hover:text-fg focus-visible:outline-2 focus-visible:outline-ring lg:h-9"
                  >
                    {e.picture && (
                      <span className="h-7 w-6 shrink-0 overflow-hidden max-lg:hidden">
                        {/* biome-ignore lint/performance/noImgElement: small picture made at build time */}
                        <img
                          src={e.picture}
                          alt=""
                          loading="lazy"
                          className="size-full object-cover"
                        />
                      </span>
                    )}
                    <span className="truncate underline-offset-4 max-lg:underline">{e.title}</span>
                    <span className="ml-auto shrink-0 text-fg-subtle text-xs max-lg:hidden">
                      {e.note}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <section aria-label={`Start with ${NAMES[kind]}`} className="mt-9">
          {kind === "Design" && <DesignStarts tab={tab} onTab={onTab} />}
          {kind === "Slides" && (
            <SlideStarts
              cards={cards}
              outline={outline}
              onOutline={() => {
                setOutline(true);
                input.current?.focus();
              }}
            />
          )}
          {kind === "Video" && <VideoStarts />}
          {kind === "Doc" && <DocStarts />}
          {kind === "Photo" && <PhotoStarts photo={photo} />}
        </section>
      </TabsContent>
    </Tabs>
  );
}

const NAMES: Record<Kind, string> = {
  Design: "a blank canvas",
  Slides: "slides",
  Video: "a video",
  Doc: "a document",
  Photo: "a photo",
};

function greet() {
  const h = new Date().getHours();
  if (h < 5) return "Working late";
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
