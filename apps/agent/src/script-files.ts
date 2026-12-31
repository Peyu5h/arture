import type { LanguageModelV4StreamPart } from "@ai-sdk/provider";
import { FILES, type FileWork } from "./files";
import type { results } from "./script-parts";
import { photoStep } from "./script-photo";

type Result = ReturnType<typeof results>[number];
export type Script = (ask: string, last: Result | undefined) => LanguageModelV4StreamPart[];
// what the scripted model does with each kind of file
const SCRIPTS: Record<keyof typeof FILES, Script> = { photo: photoStep };

export const scriptFor = (system: string) =>
  Object.entries<FileWork>(FILES).flatMap(([kind, work]) =>
    system.startsWith(work.system) ? [(SCRIPTS as Record<string, Script>)[kind]!] : [],
  )[0];
