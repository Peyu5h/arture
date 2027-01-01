"use client";

import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from "@arture/ui";
import type { ReactNode } from "react";
import { GROUPS, sizeText, VIDEO_SIZES } from "@/lib/presets";
import { useMaker } from "./start/make";

const { Social, Print, Slides } = GROUPS;
const DESIGNS = [Social[0]!, Social[1]!, Social[2]!, Print[0]!, Print[7]!];
const [upright, , , wide] = VIDEO_SIZES;

export function NewMenu({
  children,
  align = "end",
}: {
  children: ReactNode;
  align?: "start" | "end";
}) {
  const make = useMaker();
  const items = (sizes: typeof VIDEO_SIZES, start: (s: (typeof VIDEO_SIZES)[number]) => void) =>
    sizes.map((s) => (
      <MenuItem key={s.id} onSelect={() => start(s)}>
        {s.name}
        <span className="ml-auto text-fg-muted text-xs tabular-nums">{sizeText(s)}</span>
      </MenuItem>
    ));
  return (
    <Menu>
      <MenuTrigger asChild>{children}</MenuTrigger>
      <MenuContent align={align} className="w-60">
        <MenuLabel>Design</MenuLabel>
        {items(DESIGNS, make.design)}
        <MenuItem onSelect={make.ownSize}>Your own size</MenuItem>
        <MenuSeparator />
        <MenuItem onSelect={() => make.design(Slides[0]!, undefined, "deck")}>Slides</MenuItem>
        <MenuItem onSelect={() => make.video(upright!)}>
          Video <span className="ml-auto text-fg-muted text-xs">Upright</span>
        </MenuItem>
        <MenuItem onSelect={() => make.video(wide!)}>
          Video <span className="ml-auto text-fg-muted text-xs">Widescreen</span>
        </MenuItem>
        <MenuItem onSelect={() => make.doc()}>Document</MenuItem>
        <MenuItem onSelect={() => make.resume()}>Resume</MenuItem>
        <MenuItem onSelect={make.pickPhoto}>Edit a photo</MenuItem>
        <MenuSeparator />
        <MenuItem onSelect={make.pickFiles}>Import files</MenuItem>
      </MenuContent>
    </Menu>
  );
}
