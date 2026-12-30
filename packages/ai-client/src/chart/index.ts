import { bars } from "./bars";
import { donut } from "./donut";
import { lines } from "./line";
import type { Chart, Input } from "./parts";

export {
  type Box,
  type Chart,
  type ChartStyle,
  type Layer,
  type Wide,
  written,
} from "./parts";
export { linePath, ticks } from "./scale";

// real layers for real numbers: the same data always gives the same chart, and nothing in it is
// guessed by a model
export function chart(o: Input): Chart {
  const { form, labels } = o.data;
  if (form === "line") return lines(o);
  if (form === "donut") return donut(o);
  // names too long to stand under their columns lie beside them instead
  const room = (o.w / labels.length) * 1.9;
  const long = labels.some((l) => o.wide(l, o.style.size, 500) > room);
  return bars(o, form === "bars" || long);
}
