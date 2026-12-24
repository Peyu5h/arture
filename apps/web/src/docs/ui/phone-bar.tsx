import { cn, Menu, MenuTrigger } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { Ellipsis, Keyboard, Link as LinkIcon, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { typeSlash } from "../edit/slash";
import { BlockActions } from "./block-actions";
import { MarkButtons, TurnMenu } from "./marks";
import { chip, ic, useEditorValue } from "./use-editor";

const tap = `${chip} size-10`;

// on a phone the tools sit on top of the keyboard, where a hovering bar and handles cannot
export function PhoneBar({ editor, onLink }: { editor: Editor; onLink: () => void }) {
  const [menu, setMenu] = useState(false);
  const focused = useEditorValue(editor, (e) => e.isFocused);
  const [lift, setLift] = useState(0);
  useEffect(() => {
    const v = window.visualViewport;
    if (!v) return;
    const place = () => setLift(Math.max(0, window.innerHeight - v.height - v.offsetTop));
    place();
    v.addEventListener("resize", place);
    v.addEventListener("scroll", place);
    return () => {
      v.removeEventListener("resize", place);
      v.removeEventListener("scroll", place);
    };
  }, []);
  if (!focused && !menu) return null;
  return (
    <div
      role="toolbar"
      aria-label="Writing tools"
      data-chrome
      onMouseDown={(e) => e.preventDefault()}
      style={{ bottom: lift }}
      className="fixed inset-x-0 z-(--z-float) flex h-11 items-center gap-0.5 overflow-x-auto border-border border-t bg-surface px-1.5 md:hidden [&_button]:h-10 [&_button]:min-w-10"
    >
      <button
        type="button"
        aria-label="Add a block"
        onClick={() => {
          const { from, $from } = editor.state.selection;
          const tight =
            $from.parentOffset && !/\s$/.test($from.parent.textBetween(0, $from.parentOffset));
          if (tight) editor.view.dispatch(editor.state.tr.insertText(" ", from));
          const at = editor.state.selection.from;
          editor.view.dispatch(typeSlash(editor.state, at, at));
        }}
        className={tap}
      >
        <Plus {...ic} />
      </button>
      <TurnMenu editor={editor} />
      <MarkButtons editor={editor} />
      <button type="button" aria-label="Link" onClick={onLink} className={tap}>
        <LinkIcon {...ic} />
      </button>
      <Menu open={menu} onOpenChange={setMenu} modal={false}>
        <MenuTrigger aria-label="This block" className={tap}>
          <Ellipsis {...ic} />
        </MenuTrigger>
        {menu && <BlockActions editor={editor} align="end" side="top" />}
      </Menu>
      <button
        type="button"
        aria-label="Hide the keyboard"
        onClick={() => editor.commands.blur()}
        className={cn(tap, "ml-auto")}
      >
        <Keyboard {...ic} />
      </button>
    </div>
  );
}
