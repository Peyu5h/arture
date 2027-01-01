import type { Gone, Job, Spec } from "@arture/pdf/write";

// a page to be read again without the strings that were taken out of it
export type Cut = { page: number; gone: readonly Gone[]; strings: number };

export type Tasks = {
  // the file without protection; null when it needs another password
  unlock: { give: { bytes: Uint8Array; password?: string }; get: Uint8Array | null };
  cut: { give: Cut & { file: string; bytes?: Uint8Array }; get: Uint8Array | "bytes" };
  // a file to begin from
  make: { give: Spec; get: Uint8Array };
  write: { give: Job & { light?: boolean }; get: Uint8Array };
};
export type TaskName = keyof Tasks;

export type ToWorker = {
  [K in TaskName]: { id: number; name: K; give: Tasks[K]["give"] };
}[TaskName];
export type FromWorker =
  | { id: number; value: Tasks[TaskName]["get"] }
  | { id: number; error: string };
