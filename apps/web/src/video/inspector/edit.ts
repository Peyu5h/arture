import type { Clip } from "@arture/video";

export interface Edit {
  // shown while it changes, written nowhere
  live: (p: Partial<Clip>) => void;
  set: (label: string, p: Partial<Clip>) => void;
}
