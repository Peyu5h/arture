import type { Editor } from "@tiptap/core";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { docHref, type LocalDoc, localDocs } from "@/lib/local-docs";
import { type Block, READY } from "../edit/block-list";
import { insertBlock, newLine, turnInto } from "../edit/blocks";
import { openPages } from "../edit/slash";
import { linkTo } from "../nodes/page-link";
import type { Mode } from "../write/choices";

// puts a block on the page, or opens what it takes to make it
export function useBlocks(
  id: string,
  editor: Editor | null,
  open: { picture: () => void; write: (mode: Mode) => void },
) {
  const router = useRouter();
  const [designs, setDesigns] = useState(false);
  const pick = (b: Block) => {
    if (!editor) return;
    const ready = READY[b.id];
    if (b.text) turnInto(editor, b.id);
    else if (ready) insertBlock(editor, ready());
    else if (b.id === "picture") open.picture();
    else if (b.id === "write") open.write("new");
    else if (b.id === "pageLink") openPages(editor);
    else if (b.id === "page") {
      const made = localDocs.createDoc({ parent: id });
      editor.commands.insertContent(linkTo(made));
      router.push(docHref(made));
    } else setDesigns(true);
  };
  return {
    pick,
    // from the panel it goes in on a line of its own
    add(b: Block) {
      if (editor && b.text) newLine(editor);
      pick(b);
    },
    designs: {
      open: designs,
      onOpenChange: setDesigns,
      onPick(d: LocalDoc) {
        setDesigns(false);
        const width = d.h > d.w ? 60 : 100;
        const attrs = { id: d.id, title: d.title, w: d.w, h: d.h, width };
        if (editor) insertBlock(editor, { type: "design", attrs });
      },
    },
  };
}
