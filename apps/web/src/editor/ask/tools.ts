import { runTool as run } from "@arture/ai-client";
import type { Engine } from "@arture/engine";
import { measureContext } from "../design-check";

// tools measure text with the same canvas layout the editor draws
export function runTool(engine: Engine, pageId: string, name: string, input: unknown) {
  return run(engine, pageId, name, input, measureContext());
}
