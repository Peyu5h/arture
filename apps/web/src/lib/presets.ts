export type ArtKind =
  | "square"
  | "portrait"
  | "story"
  | "slides"
  | "a4"
  | "banner"
  | "thumbnail"
  | "poster"
  | "invite"
  | "card"
  | "cover"
  | "custom"
  | "doc"
  | "sheet"
  | "whiteboard"
  | "video"
  | "site";

export type Format = {
  id: ArtKind;
  label: string;
  w?: number;
  h?: number;
  ready: boolean;
  note?: string;
};

// design sizes open the editor now; other kinds are drawn and labelled until their module ships
export const FORMATS: readonly Format[] = [
  { id: "square", label: "Social post", w: 1080, h: 1080, ready: true },
  { id: "slides", label: "Presentation", w: 1920, h: 1080, ready: true },
  { id: "story", label: "Story", w: 1080, h: 1920, ready: true },
  { id: "portrait", label: "Portrait post", w: 1080, h: 1350, ready: true },
  { id: "a4", label: "A4 print", w: 794, h: 1123, ready: true },
  { id: "banner", label: "Web banner", w: 1500, h: 500, ready: true },
  { id: "thumbnail", label: "Video thumbnail", w: 1280, h: 720, ready: true },
  { id: "poster", label: "A3 poster", w: 1123, h: 1587, ready: true },
  { id: "invite", label: "Invitation", w: 1050, h: 1500, ready: true },
  { id: "card", label: "Business card", w: 1050, h: 600, ready: true },
  { id: "cover", label: "Profile cover", w: 1584, h: 396, ready: true },
  { id: "custom", label: "Custom size", ready: true },
  { id: "doc", label: "Document", ready: false, note: "Writing with inline AI" },
  { id: "sheet", label: "Spreadsheet", ready: false, note: "Formulas and charts" },
  { id: "whiteboard", label: "Whiteboard", ready: false, note: "Notes and diagrams" },
  { id: "video", label: "Video", ready: false, note: "Cut and caption reels" },
  { id: "site", label: "Website", ready: false, note: "Pages from your designs" },
];

export const KINDS = ["Design", "Slides", "Doc", "Sheet", "Video", "Site"] as const;
