import { Tooltip } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { Check, Unlink } from "lucide-react";
import { type FormEvent, useState } from "react";
import { chip, ic } from "./use-editor";

// "example.com" and "name@example.com" are what people type
const address = (s: string) =>
  /^([a-z][\w+.-]*:|[#/])/i.test(s) ? s : /^\S+@\S+\.\S+$/.test(s) ? `mailto:${s}` : `https://${s}`;

export function LinkField({ editor, onDone }: { editor: Editor; onDone: () => void }) {
  const [href, setHref] = useState(() => String(editor.getAttributes("link").href ?? ""));
  const had = editor.isActive("link");
  const save = (e: FormEvent) => {
    e.preventDefault();
    const to = href.trim();
    const c = editor.chain().focus().extendMarkRange("link");
    if (!to) c.unsetLink().run();
    else if (editor.state.selection.empty && !had)
      c.insertContent({
        type: "text",
        text: to,
        marks: [{ type: "link", attrs: { href: address(to) } }],
      }).run();
    else c.setLink({ href: address(to) }).run();
    onDone();
  };
  return (
    <form onSubmit={save} className="flex items-center gap-0.5">
      <input
        // biome-ignore lint/a11y/noAutofocus: opened by a key or a button to be typed in at once
        autoFocus
        aria-label="Link address"
        value={href}
        onChange={(e) => setHref(e.target.value)}
        onFocus={(e) => e.target.select()}
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          e.preventDefault();
          e.stopPropagation();
          onDone();
          editor.view.focus();
        }}
        placeholder="Paste or type an address"
        className="h-7 w-60 bg-transparent px-2 text-sm outline-none placeholder:text-fg-subtle max-sm:w-44"
      />
      <Tooltip label="Save link" side="top">
        <button type="submit" aria-label="Save link" className={chip}>
          <Check {...ic} />
        </button>
      </Tooltip>
      {had && (
        <Tooltip label="Remove link" side="top">
          <button
            type="button"
            aria-label="Remove link"
            onClick={() => {
              editor.chain().focus().extendMarkRange("link").unsetLink().run();
              onDone();
            }}
            className={chip}
          >
            <Unlink {...ic} />
          </button>
        </Tooltip>
      )}
    </form>
  );
}
