"use client";

import { Studio } from "./studio";
import { jazz } from "./works";

// the works hold functions, which only a client component can hand on
export function CraftStudio() {
  return <Studio work={jazz} className="h-110 w-full md:h-140" />;
}
