"use client";

import type { Transition } from "@arture/schema";
import {
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
  Tooltip,
} from "@arture/ui";
import { ChevronDown, Play, Presentation, SkipBack } from "lucide-react";
import { keyLabel } from "../key-label";
import type { Viewport } from "../viewport";
import { slidesOf, transitionOf } from "./deck";
import { openPresenter, showing } from "./request";

const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;
const TURNS = { none: "None", fade: "Fade", push: "Push" } as const;

export function PresentButton({
  vp,
  page,
  docId,
}: {
  vp: Viewport | null;
  page: string;
  docId: string;
}) {
  if (!vp || vp.stacked) return null;
  const slides = slidesOf(vp.engine);
  const first = slides[0]?.id ?? page;
  return (
    <div
      className="ml-1 flex"
      onPointerEnter={() => void import("./stage")}
      // the menu button would take the shortcut for a plain enter
      onKeyDownCapture={(e) => {
        if (e.key !== "Enter" || !(e.metaKey || e.ctrlKey)) return;
        e.preventDefault();
        e.stopPropagation();
        showing.start(e.shiftKey ? first : page);
      }}
    >
      <Tooltip label="Present from this slide" keys={keyLabel("Mod Enter")}>
        <Button
          aria-label="Present"
          onClick={() => showing.start(page)}
          className="focus-visible:z-10 sm:rounded-r-none max-sm:w-7 max-sm:px-0"
        >
          <Play {...ic} />
          <span className="max-sm:hidden">Present</span>
        </Button>
      </Tooltip>
      <Menu>
        <MenuTrigger asChild>
          <Button
            aria-label="Presenting options"
            className="-ml-px w-6 rounded-l-none px-0 max-sm:hidden"
          >
            <ChevronDown {...ic} size={12} className="size-3" />
          </Button>
        </MenuTrigger>
        <MenuContent align="end" className="min-w-60">
          <MenuItem shortcut={keyLabel("Mod Shift Enter")} onSelect={() => showing.start(first)}>
            <SkipBack {...ic} />
            From the beginning
          </MenuItem>
          <MenuItem
            // a click opens a window or goes full screen, not both; the stage offers the other
            onSelect={() => openPresenter(docId, page) && showing.start(page, false)}
          >
            <Presentation {...ic} />
            With the presenter window
          </MenuItem>
          <MenuSeparator />
          <MenuLabel>Between slides</MenuLabel>
          <MenuRadioGroup
            value={transitionOf(slides)}
            onValueChange={(t) =>
              void import("../slides/ops").then((m) =>
                m.setTransition(vp, t as Transition | "none"),
              )
            }
          >
            {Object.entries(TURNS).map(([t, label]) => (
              <MenuRadioItem key={t} value={t}>
                {label}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
    </div>
  );
}
