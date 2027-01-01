import type { Spec } from "@arture/pdf/write";
import * as agree from "./agree";
import * as forms from "./forms";
import * as money from "./money";
import * as print from "./print";

const { home, ...agreements } = agree;
const { planner, ...others } = print;
// by the ids of the library
export const FILES: Record<string, Spec> = {
  ...agreements,
  let: home,
  ...money,
  ...forms,
  ...others,
  week: planner,
};
