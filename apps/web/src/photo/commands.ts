import type { Command } from "./commands/command";
import { commands } from "./commands/command";
import { EDIT } from "./commands/edit";
import { LAYERS } from "./commands/layers";
import { PICTURE, VIEW } from "./commands/picture";
import { SELECTION } from "./commands/selection";
import { TOOLS } from "./tools";

const tools = commands(
  "Tools",
  TOOLS.map(({ id, label, key, Icon }) => [
    `tool-${id}`,
    label,
    (s) => s.use(id),
    { asks: true, keys: key, icon: Icon },
  ]),
);
// some share their keys: the first that can be done now has them, so a selection comes before a
// layer
export const COMMANDS: Command[] = [
  ...tools,
  ...SELECTION,
  ...EDIT,
  ...LAYERS,
  ...PICTURE,
  ...VIEW,
];

const byId = new Map(COMMANDS.map((c) => [c.id, c]));
export const command = (id: string) => byId.get(id)!;
