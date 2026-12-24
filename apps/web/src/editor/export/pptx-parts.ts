import type { NodeOf } from "@arture/schema";
import { strToU8, type Zippable, zipSync } from "fflate";
import type { Picture } from "./pptx-pictures";
import { esc } from "./pptx-text";

export type Slide = Pick<NodeOf<"page">, "notes" | "skipped" | "transition"> & {
  xml: string;
  pictures: Picture[];
};
type Rel = [type: string, target: string];

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const OFFICE = "http://schemas.openxmlformats.org";
const NS = `xmlns:a="${OFFICE}/drawingml/2006/main" xmlns:r="${OFFICE}/officeDocument/2006/relationships" xmlns:p="${OFFICE}/presentationml/2006/main"`;
const MAP =
  '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>';
const KEEP = "<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>";
const COMES_ON = {
  fade: "<p:transition><p:fade/></p:transition>",
  push: '<p:transition><p:push dir="l"/></p:transition>',
};
const EMPTY =
  '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>';
const WHITE =
  '<p:bg><p:bgPr><a:solidFill><a:schemeClr val="bg1"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>';

const rels = (list: Rel[]) =>
  `${HEAD}<Relationships xmlns="${OFFICE}/package/2006/relationships">${list
    .map(([type, target], i) => {
      const from = type === "metadata/core-properties" ? "package" : "officeDocument";
      return `<Relationship Id="rId${i + 1}" Type="${OFFICE}/${from}/2006/relationships/${type}" Target="${target}"/>`;
    })
    .join("")}</Relationships>`;

const SCHEME = Object.entries({
  dk1: "000000",
  lt1: "FFFFFF",
  dk2: "1F1D1A",
  lt2: "F2F1EE",
  accent1: "1F1D1A",
  accent2: "FF5A1F",
  accent3: "0F766E",
  accent4: "1E3A8A",
  accent5: "B4553A",
  accent6: "5B6470",
  hlink: "1E3A8A",
  folHlink: "5B6470",
}).map(([k, v]) => `<a:${k}><a:srgbClr val="${v}"/></a:${k}>`);
const three = (s: string) => s.repeat(3);
const PH = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';

function theme(title: string, [major, minor]: [string, string]) {
  const font = (f: string) =>
    `<a:latin typeface="${esc(f)}"/><a:ea typeface=""/><a:cs typeface=""/>`;
  return `${HEAD}<a:theme ${NS.split(" xmlns:r")[0]} name="${esc(title)}"><a:themeElements><a:clrScheme name="Arture">${SCHEME.join("")}</a:clrScheme><a:fontScheme name="Arture"><a:majorFont>${font(major)}</a:majorFont><a:minorFont>${font(minor)}</a:minorFont></a:fontScheme><a:fmtScheme name="Arture"><a:fillStyleLst>${three(PH)}</a:fillStyleLst><a:lnStyleLst>${three(`<a:ln w="9525">${PH}</a:ln>`)}</a:lnStyleLst><a:effectStyleLst>${three("<a:effectStyle><a:effectLst/></a:effectStyle>")}</a:effectStyleLst><a:bgFillStyleLst>${three(PH)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
}

const box = (x: number, y: number, cx: number, cy: number) =>
  `<p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>`;
const holder = (id: number, type: string, idx: number, props: string, body: string) =>
  `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${type}"/><p:cNvSpPr/><p:nvPr><p:ph type="${type}" idx="${idx}"/></p:nvPr></p:nvSpPr>${props}${body}</p:sp>`;
const said = (s: string) =>
  `<p:txBody><a:bodyPr/><a:lstStyle/>${s
    .split("\n")
    .map((l) => `<a:p>${l && `<a:r><a:rPr lang="en-US"/><a:t>${esc(l)}</a:t></a:r>`}</a:p>`)
    .join("")}</p:txBody>`;

// the file around the slides: one blank layout, a theme with the design's typefaces, and notes
// pages when a slide has any
export function pack(
  slides: Slide[],
  o: { title: string; w: number; h: number; fonts: [string, string] },
) {
  const files: Record<string, string | Uint8Array> = {};
  const types: string[] = [];
  const part = (name: string, type: string, xml: string, links?: Rel[]) => {
    files[name] = xml;
    types.push(`<Override PartName="/${name}" ContentType="application/vnd.${type}+xml"/>`);
    if (links) files[name.replace(/([^/]+)$/, "_rels/$1.rels")] = rels(links);
  };
  const SHOW = "openxmlformats-officedocument.presentationml.";
  const noted = slides.some((s) => s.notes);
  const media = new Map<Picture, string>();
  const list: string[] = [];

  slides.forEach(({ xml, pictures, notes, skipped, transition }, i) => {
    const n = i + 1;
    const links: Rel[] = [["slideLayout", "../slideLayouts/slideLayout1.xml"]];
    for (const p of pictures) {
      const name = media.get(p) ?? `image${media.size + 1}.${p.type}`;
      media.set(p, name);
      files[`ppt/media/${name}`] = p.bytes;
      links.push(["image", `../media/${name}`]);
    }
    if (notes) {
      links.push(["notesSlide", `../notesSlides/notesSlide${n}.xml`]);
      part(
        `ppt/notesSlides/notesSlide${n}.xml`,
        `${SHOW}notesSlide`,
        `${HEAD}<p:notes ${NS}><p:cSld><p:spTree>${EMPTY}${holder(2, "sldImg", 0, "<p:spPr/>", "")}${holder(3, "body", 1, "<p:spPr/>", said(notes))}</p:spTree></p:cSld>${KEEP}</p:notes>`,
        [
          ["notesMaster", "../notesMasters/notesMaster1.xml"],
          ["slide", `../slides/slide${n}.xml`],
        ],
      );
    }
    part(
      `ppt/slides/slide${n}.xml`,
      `${SHOW}slide`,
      `${HEAD}<p:sld ${NS}${skipped ? ' show="0"' : ""}>${xml}${KEEP}${transition ? COMES_ON[transition] : ""}</p:sld>`,
      links,
    );
    list.push(`<p:sldId id="${256 + i}" r:id="rId${n + 2}"/>`);
  });

  part(
    "ppt/slideLayouts/slideLayout1.xml",
    `${SHOW}slideLayout`,
    `${HEAD}<p:sldLayout ${NS} type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>${EMPTY}</p:spTree></p:cSld>${KEEP}</p:sldLayout>`,
    [["slideMaster", "../slideMasters/slideMaster1.xml"]],
  );
  part(
    "ppt/slideMasters/slideMaster1.xml",
    `${SHOW}slideMaster`,
    `${HEAD}<p:sldMaster ${NS}><p:cSld>${WHITE}<p:spTree>${EMPTY}</p:spTree></p:cSld>${MAP}<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>`,
    [
      ["slideLayout", "../slideLayouts/slideLayout1.xml"],
      ["theme", "../theme/theme1.xml"],
    ],
  );
  const THEME = "openxmlformats-officedocument.theme";
  part("ppt/theme/theme1.xml", THEME, theme(o.title, o.fonts));
  if (noted) {
    const half = [685800, 1143000, 5486400, 3086100] as const;
    part(
      "ppt/notesMasters/notesMaster1.xml",
      `${SHOW}notesMaster`,
      `${HEAD}<p:notesMaster ${NS}><p:cSld>${WHITE}<p:spTree>${EMPTY}${holder(2, "sldImg", 2, box(...half), "")}${holder(3, "body", 3, box(685800, 4400550, 5486400, 3600450), said(""))}</p:spTree></p:cSld>${MAP}</p:notesMaster>`,
      [["theme", "../theme/theme2.xml"]],
    );
    part("ppt/theme/theme2.xml", THEME, theme(o.title, o.fonts));
  }
  const after = slides.length + 3;
  part(
    "ppt/presentation.xml",
    `${SHOW}presentation.main`,
    `${HEAD}<p:presentation ${NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>${noted ? `<p:notesMasterIdLst><p:notesMasterId r:id="rId${after}"/></p:notesMasterIdLst>` : ""}<p:sldIdLst>${list.join("")}</p:sldIdLst><p:sldSz cx="${o.w}" cy="${o.h}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
    [
      ["slideMaster", "slideMasters/slideMaster1.xml"],
      ["theme", "theme/theme1.xml"],
      ...slides.map((_, i): Rel => ["slide", `slides/slide${i + 1}.xml`]),
      ...(noted ? [["notesMaster", "notesMasters/notesMaster1.xml"] as Rel] : []),
    ],
  );
  part(
    "docProps/app.xml",
    "openxmlformats-officedocument.extended-properties",
    `${HEAD}<Properties xmlns="${OFFICE}/officeDocument/2006/extended-properties"><Application>Arture</Application><Slides>${slides.length}</Slides></Properties>`,
  );
  part(
    "docProps/core.xml",
    "openxmlformats-package.core-properties",
    `${HEAD}<cp:coreProperties xmlns:cp="${OFFICE}/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(o.title)}</dc:title><dc:creator>Arture</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`,
  );
  files["_rels/.rels"] = rels([
    ["officeDocument", "ppt/presentation.xml"],
    ["metadata/core-properties", "docProps/core.xml"],
    ["extended-properties", "docProps/app.xml"],
  ]);
  const zip: Zippable = {
    "[Content_Types].xml": strToU8(
      `${HEAD}<Types xmlns="${OFFICE}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>${types.join("")}</Types>`,
    ),
  };
  for (const [name, f] of Object.entries(files))
    zip[name] = typeof f === "string" ? strToU8(f) : [f, { level: 0 }];
  return zipSync(zip);
}
