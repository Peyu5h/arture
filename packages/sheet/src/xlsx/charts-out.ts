import { type Rect, refName } from "../a1";
import { chartData } from "../chart";
import type { Sheet } from "../sheet";
import type { ChartSpec } from "../specs";
import { encoded, HEAD } from "./xml";

const EMU = 9525;
const DRAW = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"';
const LINK = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const CHART = "http://schemas.openxmlformats.org/drawingml/2006/chart";
// the same row of colours as on the page
const COLORS = "3A6FC4 D9692F 1F9E8A C98A00 C65B8F 4D8A3A 7A5FC7 C4483F".split(" ");

const GROUP: Record<ChartSpec["type"], [open: string, close: string]> = {
  columns: [
    '<c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/>',
    "</c:barChart>",
  ],
  bars: [
    '<c:barChart><c:barDir val="bar"/><c:grouping val="clustered"/><c:varyColors val="0"/>',
    "</c:barChart>",
  ],
  line: ['<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>', "</c:lineChart>"],
  area: ['<c:areaChart><c:grouping val="standard"/><c:varyColors val="0"/>', "</c:areaChart>"],
  donut: ['<c:doughnutChart><c:varyColors val="1"/>', '<c:holeSize val="60"/></c:doughnutChart>'],
  scatter: [
    '<c:scatterChart><c:scatterStyle val="lineMarker"/><c:varyColors val="0"/>',
    "</c:scatterChart>",
  ],
};

export function chartOut(sheet: Sheet, spec: ChartSpec): string | null {
  const kept = sheet.rect(spec.range);
  const b = kept && sheet.trimmed(kept);
  const data = chartData(sheet, spec);
  if (!b || !data) return null;
  const top = b.r0 + (spec.head ? 1 : 0);
  const fixed = (at: Rect) => {
    const end = (r: number, c: number) => ({ r, c, ar: true, ac: true });
    const one = at.r0 === at.r1 && at.c0 === at.c1;
    return encoded(
      refName({ sheet: sheet.name, a: end(at.r0, at.c0), ...(!one && { b: end(at.r1, at.c1) }) }),
    );
  };
  const own = (c: number) => ({ r0: top, r1: b.r1, c0: c, c1: c });
  const numbers = (values: (number | null)[]) => {
    const points = values.map((v, i) =>
      v === null ? "" : `<c:pt idx="${i}"><c:v>${v}</c:v></c:pt>`,
    );
    const code = encoded(data.format ?? "General");
    return `<c:numCache><c:formatCode>${code}</c:formatCode><c:ptCount val="${values.length}"/>${points.join("")}</c:numCache>`;
  };
  const texts = (all: string[]) =>
    `<c:strCache><c:ptCount val="${all.length}"/>${all.map((t, i) => `<c:pt idx="${i}"><c:v>${encoded(t)}</c:v></c:pt>`).join("")}</c:strCache>`;
  const scatter = spec.type === "scatter";
  const across = !!data.xs || (spec.names && b.c1 > b.c0);
  // the columns its series came from, in the same way chartData finds them
  const drawn: number[] = [];
  for (let c = b.c0 + (across ? 1 : 0); c <= b.c1 && drawn.length < data.series.length; c++) {
    if (!sheet.colTrack.sizeOf(c) || spec.skip?.includes(sheet.cols.id(c))) continue;
    let some = false;
    for (let r = top; r <= b.r1 && !some; r++) some = typeof sheet.value(r, c) === "number";
    if (some) drawn.push(c);
  }
  const paint = (i: number) =>
    !i && spec.color ? spec.color.slice(1).toUpperCase() : COLORS[i % 8]!;
  const fill = (i: number) => `<a:solidFill><a:srgbClr val="${paint(i)}"/></a:solidFill>`;
  const look = (i: number) => {
    if (spec.type === "line")
      return `<c:spPr><a:ln w="28575" cap="rnd">${fill(i)}<a:round/></a:ln></c:spPr><c:marker><c:symbol val="none"/></c:marker>`;
    if (scatter)
      return `<c:spPr><a:ln w="19050"><a:noFill/></a:ln></c:spPr><c:marker><c:symbol val="circle"/><c:size val="6"/><c:spPr>${fill(i)}</c:spPr></c:marker>`;
    if (spec.type === "donut")
      return data.labels
        .map(
          (_, k) =>
            `<c:dPt><c:idx val="${k}"/><c:bubble3D val="0"/><c:spPr>${fill(k)}</c:spPr></c:dPt>`,
        )
        .join("");
    return `<c:spPr>${fill(i)}</c:spPr>${spec.type === "area" ? "" : '<c:invertIfNegative val="0"/>'}`;
  };
  const series = data.series.map((s, i) => {
    const c = drawn[i] ?? b.c0;
    const name = spec.head
      ? `<c:strRef><c:f>${fixed({ r0: b.r0, r1: b.r0, c0: c, c1: c })}</c:f>${texts([s.name])}</c:strRef>`
      : `<c:v>${encoded(s.name)}</c:v>`;
    // words along the bottom of points are written as words
    const names = data.xs
      ? `<c:numRef><c:f>${fixed(own(b.c0))}</c:f>${numbers(data.xs)}</c:numRef>`
      : `<c:strRef><c:f>${fixed(own(b.c0))}</c:f>${texts(data.labels)}</c:strRef>`;
    const kind = scatter ? "xVal" : "cat";
    const x = across ? `<c:${kind}>${names}</c:${kind}>` : "";
    const tag = scatter ? "yVal" : "val";
    const y = `<c:${tag}><c:numRef><c:f>${fixed(own(c))}</c:f>${numbers(s.values)}</c:numRef></c:${tag}>`;
    const smooth = spec.type === "line" || scatter ? '<c:smooth val="0"/>' : "";
    return `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx>${name}</c:tx>${look(i)}${x}${y}${smooth}</c:ser>`;
  });
  const [open, close] = GROUP[spec.type];
  const gap = /^(columns|bars)$/.test(spec.type) ? '<c:gapWidth val="60"/>' : "";
  const line =
    '<c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="D4D4D8"/></a:solidFill></a:ln></c:spPr>';
  const grid = `<c:majorGridlines>${line}</c:majorGridlines>`;
  const axis = (kind: string, id: number, cross: number, side: string, more = "") =>
    `<c:${kind}><c:axId val="${id}"/><c:scaling><c:orientation val="${kind === "catAx" && spec.type === "bars" ? "maxMin" : "minMax"}"/></c:scaling><c:delete val="0"/><c:axPos val="${side}"/>${more}<c:numFmt formatCode="General" sourceLinked="1"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/>${line}<c:crossAx val="${cross}"/><c:crosses val="autoZero"/></c:${kind}>`;
  const flat = spec.type === "bars";
  const axes =
    spec.type === "donut"
      ? ""
      : axis(scatter ? "valAx" : "catAx", 1, 2, flat ? "l" : "b") +
        axis("valAx", 2, 1, flat ? "b" : "l", grid);
  const ids = axes && '<c:axId val="1"/><c:axId val="2"/>';
  const title = spec.title
    ? `<c:title><c:tx><c:rich><a:bodyPr/><a:p><a:pPr><a:defRPr sz="1300" b="1"/></a:pPr><a:r><a:rPr lang="en" sz="1300" b="1"/><a:t>${encoded(spec.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>`
    : "";
  const legend =
    series.length > 1 || spec.type === "donut"
      ? '<c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>'
      : "";
  return `${HEAD}<c:chartSpace xmlns:c="${CHART}" ${DRAW} ${LINK}><c:roundedCorners val="0"/><c:chart>${title}<c:autoTitleDeleted val="${title ? 0 : 1}"/><c:plotArea><c:layout/>${open}${series.join("")}${gap}${spec.type === "line" ? '<c:marker val="1"/>' : ""}${ids}${close}${axes}</c:plotArea>${legend}<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>`;
}

// where the charts of a sheet stand; each is a part of its own, rId1 and on
export function drawingOut(sheet: Sheet, charts: ChartSpec[]): string {
  const one = (c: ChartSpec, i: number) =>
    `<xdr:oneCellAnchor><xdr:from><xdr:col>${Math.max(0, sheet.cols.index(c.col))}</xdr:col><xdr:colOff>${c.dx * EMU}</xdr:colOff><xdr:row>${Math.max(0, sheet.rows.index(c.row))}</xdr:row><xdr:rowOff>${c.dy * EMU}</xdr:rowOff></xdr:from><xdr:ext cx="${Math.round(c.w) * EMU}" cy="${Math.round(c.h) * EMU}"/><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${i + 2}" name="Chart ${i + 1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${CHART}"><c:chart xmlns:c="${CHART}" r:id="rId${i + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:oneCellAnchor>`;
  return `${HEAD}<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" ${DRAW} ${LINK}>${charts.map(one).join("")}</xdr:wsDr>`;
}
