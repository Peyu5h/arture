import type { Result } from "@arture/sheet";
import type { Opened } from "@arture/sheet/xlsx";

// what formulas came to, by sheet
export type Kept = [sheet: string, results: [key: string, v: Result][]][];

export type ToFile =
  | { kind: "open"; name: string; bytes: ArrayBuffer }
  // the document as it stands, with what its formulas come to and reach over
  | {
      kind: "save";
      as: "xlsx" | "csv";
      doc: Uint8Array;
      results: Kept;
      spills: Kept;
      sheet: string;
    };

export type FromFile =
  | { kind: "opened"; doc: Uint8Array; results: Kept; told: Opened }
  | { kind: "saved"; bytes: Uint8Array }
  | { kind: "failed"; error: string };
