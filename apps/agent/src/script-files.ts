import type { LanguageModelV4StreamPart } from "@ai-sdk/provider";
import { FILES, type FileWork } from "./files";
import { docStep } from "./script-doc";
import { call, type results } from "./script-parts";
import { resumeStep } from "./script-resume";

type Result = ReturnType<typeof results>[number];
export type Script = (ask: string, last: Result | undefined) => LanguageModelV4StreamPart[];
// what the scripted model does with each kind of file
const SCRIPTS: Record<keyof typeof FILES, Script> = { doc: docStep, resume: resumeStep };

// "do bold on 2" presses a button of the editor, "template use offer" begins from a ready file
const pressed =
  (script: Script): Script =>
  (ask, last) => {
    const [, id, on] = ask.match(/^do (\S+)(?: on (\S+))?$/) ?? [];
    const [, way, what] = ask.match(/^template (find|use) (.+)$/) ?? [];
    if (last) return script(ask, last);
    if (way) return call("template", { [way]: what });
    return id ? call("do_action", { id, on }) : script(ask, last);
  };

export const scriptFor = (system: string) =>
  Object.entries<FileWork>(FILES).flatMap(([kind, work]) =>
    system.startsWith(work.system) ? [pressed((SCRIPTS as Record<string, Script>)[kind]!)] : [],
  )[0];
