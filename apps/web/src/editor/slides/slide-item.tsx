"use client";

import { cn, Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@arture/ui";
import { ArrowLeft, ArrowRight, Copy, CopyPlus, Ellipsis, Eye, EyeOff, Trash2 } from "lucide-react";
import { useState } from "react";
import { MAKE, slideWork } from "../ask/deck/slide-work";
import { keyLabel } from "../key-label";
import { type Slide, shown } from "../present/deck";
import { SlidePicture } from "../present/picture";
import type { Viewport } from "../viewport";
import { copySlides, duplicateSlides, removeSlides, shiftSlides, skipSlides } from "./ops";
import type { Slides } from "./use-slides";

const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;

export function SlideItem({
  vp,
  set,
  slide,
  n,
  big = false,
  onOpen,
}: {
  vp: Viewport;
  set: Slides;
  slide: Slide;
  n: number;
  big?: boolean;
  onOpen?: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const { id, skipped } = slide;
  const open = id === set.page;
  const many = set.sel.length > 1;
  const picked = many && set.sel.includes(id);
  const drop = set.drop?.id === id ? set.drop : null;
  return (
    <li className={cn("group relative", !big && "shrink-0")} {...set.dragOf(id)}>
      {drop && (
        <span
          aria-hidden
          className={cn(
            "absolute inset-y-0 w-0.5 bg-selection",
            big ? "-mx-[9px]" : "-mx-[7px]",
            drop.after ? "right-0" : "left-0",
          )}
        />
      )}
      <button
        type="button"
        data-slide={id}
        tabIndex={open ? 0 : -1}
        aria-label={`Slide ${n}${skipped ? ", hidden" : ""}`}
        aria-current={open ? "page" : undefined}
        aria-pressed={many ? picked : undefined}
        onClick={(e) => set.press(e, id)}
        onDoubleClick={onOpen}
        onContextMenu={(e) => {
          e.preventDefault();
          if (!set.sel.includes(id)) set.pick(id);
          setMenu(true);
        }}
        className={cn(
          "relative block overflow-hidden rounded-xs outline-none transition-shadow focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-3",
          big && "w-full",
          open
            ? "shadow-[0_0_0_2px_var(--selection)]"
            : picked
              ? "shadow-[0_0_0_1px_var(--selection)]"
              : "shadow-[0_0_0_1px_var(--border)] hover:shadow-[0_0_0_1px_var(--fg-subtle)]",
        )}
      >
        <SlidePicture
          engine={vp.engine}
          id={id}
          style={{ aspectRatio: `${slide.w} / ${slide.h}` }}
          className={cn(big ? "w-full" : "h-12", skipped && "opacity-30")}
        />
        {picked && <span aria-hidden className="absolute inset-0 bg-selection/15" />}
        {skipped && !big && (
          <span
            aria-hidden
            className="absolute inset-0 m-auto grid size-5 place-items-center rounded-xs bg-surface text-fg"
          >
            <EyeOff {...ic} size={12} />
          </span>
        )}
      </button>
      {big ? (
        <div className="flex h-7 items-center gap-1.5 text-fg-muted text-xs">
          <span className={cn("tabular-nums", open && "font-medium text-fg")}>{n}</span>
          {skipped && (
            <span className="flex items-center gap-1 text-fg-subtle">
              <EyeOff {...ic} size={12} aria-hidden />
              Hidden
            </span>
          )}
          <span className="flex-1" />
        </div>
      ) : (
        <span className="pointer-events-none absolute bottom-0.5 left-0.5 rounded-xs bg-surface px-1 text-[10px] text-fg-muted tabular-nums leading-[14px]">
          {n}
        </span>
      )}
      <Menu open={menu} onOpenChange={setMenu}>
        <MenuTrigger
          aria-label={`Slide ${n} actions`}
          tabIndex={open ? 0 : -1}
          className={cn(
            "absolute right-0.5 grid size-5 place-items-center rounded-xs bg-surface text-fg-muted opacity-0 transition-opacity hover:text-fg focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring group-hover:opacity-100 data-[state=open]:opacity-100",
            big ? "right-0 bottom-1 bg-transparent pointer-coarse:opacity-100" : "top-0.5",
            open && "pointer-coarse:opacity-100",
          )}
        >
          <Ellipsis {...ic} />
        </MenuTrigger>
        <SlideMenu vp={vp} set={set} ids={set.sel.includes(id) ? set.sel : [id]} up={!big} />
      </Menu>
    </li>
  );
}

function SlideMenu({
  vp,
  set,
  ids,
  up,
}: {
  vp: Viewport;
  set: Slides;
  ids: string[];
  up: boolean;
}) {
  const what = ids.length > 1 ? `${ids.length} slides` : "slide";
  const mine = set.slides.filter((s) => ids.includes(s.id));
  const hidden = mine.every((s) => s.skipped);
  const left = shown(set.slides).filter((s) => !ids.includes(s.id));
  // a slide of a deck arture made can be made again
  const page = ids.length === 1 ? vp.engine.store.get(ids[0]!) : undefined;
  const made = page?.type === "page" && page.brief ? page.id : undefined;
  return (
    <MenuContent align={up ? "start" : "end"} side={up ? "top" : "bottom"} className="min-w-52">
      <MenuItem
        shortcut={keyLabel("Mod D")}
        onSelect={() => set.setPicked(duplicateSlides(vp, ids))}
      >
        <CopyPlus {...ic} />
        Duplicate {what}
      </MenuItem>
      <MenuItem shortcut={keyLabel("Mod C")} onSelect={() => void copySlides(vp.engine, ids)}>
        <Copy {...ic} />
        Copy {what}
      </MenuItem>
      <MenuItem disabled={!hidden && !left.length} onSelect={() => skipSlides(vp, ids, !hidden)}>
        {hidden ? <Eye {...ic} /> : <EyeOff {...ic} />}
        {hidden ? "Show" : "Hide"} {what}
      </MenuItem>
      {made && (
        <>
          <MenuSeparator />
          {MAKE.map(({ what, label, Icon }) => (
            <MenuItem key={what} onSelect={() => slideWork.ask({ page: made, what })}>
              <Icon {...ic} />
              {label}
            </MenuItem>
          ))}
        </>
      )}
      <MenuSeparator />
      <MenuItem
        shortcut={keyLabel("Mod ←")}
        disabled={ids[0] === set.slides[0]?.id}
        onSelect={() => shiftSlides(vp, ids, -1)}
      >
        <ArrowLeft {...ic} />
        Move earlier
      </MenuItem>
      <MenuItem
        shortcut={keyLabel("Mod →")}
        disabled={ids.at(-1) === set.slides.at(-1)?.id}
        onSelect={() => shiftSlides(vp, ids, 1)}
      >
        <ArrowRight {...ic} />
        Move later
      </MenuItem>
      <MenuSeparator />
      <MenuItem
        variant="danger"
        shortcut={keyLabel("Del")}
        disabled={set.slides.length < 2}
        onSelect={() => removeSlides(vp, ids)}
      >
        <Trash2 {...ic} />
        Delete {what}
      </MenuItem>
    </MenuContent>
  );
}
