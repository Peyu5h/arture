import type { Develop } from "@arture/photo";

// the settings of one layer: a change shows at once and is written when it is let go
export type Edit = {
  d: Develop;
  try: (patch: Develop) => void;
  set: (patch: Develop) => void;
};
