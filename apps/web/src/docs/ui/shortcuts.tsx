import { DialogContent, Kbd } from "@arture/ui";
import { keyLabel } from "@/editor/key-label";

const KEYS: Record<string, [string, string][]> = {
  Blocks: [
    ["Add a block", "/"],
    ["Text", "Mod Alt 0"],
    ["Heading 1, 2, 3", "Mod Alt 1"],
    ["Task list", "Mod Alt 4"],
    ["Bulleted list", "Mod Alt 5"],
    ["Numbered list", "Mod Alt 6"],
    ["Callout", "Mod Alt 7"],
    ["Code", "Mod Alt 8"],
    ["Select the block", "Esc"],
    ["Block menu", "Mod /"],
    ["Move up or down", "Mod Shift ↑"],
    ["Duplicate", "Mod D"],
    ["Tick a task", "Mod Enter"],
  ],
  Text: [
    ["Bold", "Mod B"],
    ["Italic", "Mod I"],
    ["Underline", "Mod U"],
    ["Strikethrough", "Mod Shift X"],
    ["Code", "Mod E"],
    ["Highlight", "Mod Shift H"],
    ["Centre the line", "Mod Shift E"],
    ["Link", "Mod K"],
  ],
  "While typing": [
    ["Heading", "# ## ###"],
    ["Bulleted list", "-"],
    ["Numbered list", "1."],
    ["Task", "[]"],
    ["Quote", ">"],
    ["Toggle", ">>"],
    ["Link to a page", "@"],
    ["Code", "```"],
    ["Divider", "---"],
  ],
  Page: [
    ["Write with Arture", "Mod J"],
    ["Comment", "Mod Alt M"],
    ["Find", "Mod F"],
    ["Replace", "Mod Alt F"],
    ["Undo", "Mod Z"],
    ["Redo", "Mod Shift Z"],
  ],
};

export default function Shortcuts() {
  return (
    <DialogContent title="Keyboard shortcuts" size="lg" className="doc-keys overflow-y-auto">
      <div className="columns-2 gap-8 max-sm:columns-1">
        {Object.entries(KEYS).map(([name, rows]) => (
          <section key={name} className="mb-4 break-inside-avoid">
            <h3 className="mb-1 text-fg-muted text-xs">{name}</h3>
            <dl>
              {rows.map(([label, keys]) => (
                <div key={label} className="flex h-7 items-center justify-between gap-4">
                  <dt>{label}</dt>
                  <dd>
                    <Kbd>{name === "While typing" ? keys : keyLabel(keys)}</Kbd>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </DialogContent>
  );
}
