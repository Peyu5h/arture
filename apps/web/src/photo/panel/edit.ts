import { type Develop, develop, type Layer } from "@arture/photo";
import type { Session } from "../session";

// the settings of one layer: a change shows at once and is written when it is let go
export type Edit = {
  d: Develop;
  try: (patch: Develop) => void;
  set: (patch: Develop) => void;
};
export function editOf(s: Session, { id, develop: d = {} }: Layer): Edit {
  return {
    d,
    try: (patch) => s.try(id, { develop: { ...d, ...patch } }),
    set: (patch) => {
      s.try(null);
      develop(s.photo, id, patch, `develop ${Object.keys(patch)}`);
    },
  };
}
