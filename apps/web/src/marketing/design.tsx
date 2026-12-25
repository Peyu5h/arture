"use client";

import { at } from "./at";
import { Caption, Pinned, Word } from "./scene";
import { Studio } from "./studio/studio";
import { shoe } from "./studio/works";

const art =
  "absolute inset-x-6 top-44 bottom-52 md:top-20 md:right-10 md:bottom-12 md:left-2/5 lg:left-[36%]";
const words = "absolute right-6 bottom-8 left-6 md:right-auto md:bottom-10 md:left-10";

export function DesignScene() {
  return (
    <Pinned id="design" label="Design" className="h-scene">
      <div className="absolute top-24 left-6 md:left-10">
        <Word text="Design" />
      </div>
      <Caption n="01" word="Design" className={words}>
        One sentence in. Arture sets the type, cuts out the photo, lights it and lines it all up
        where you can watch, then hands you the layers.
      </Caption>
      <div className={art}>
        <div style={at(0, 0.3)} className="ramp tilt h-full">
          <Studio work={shoe} className="h-full" />
        </div>
      </div>
    </Pinned>
  );
}
