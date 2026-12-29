import { toast } from "@arture/ui";
import { type Editor, Extension } from "@tiptap/core";
import { DOMParser } from "@tiptap/pm/model";
import { Plugin } from "@tiptap/pm/state";
import { isImageFile } from "@/lib/store-file";
import { linkTo, pageAt } from "../nodes/page-link";
import { backUp, storeInline, storePicture } from "../pictures";
import { insertBlock } from "./blocks";
import { replaceRange } from "./replace";

// the cloud address arrives later and is not an edit anybody made
async function addUrl(editor: Editor, src: string) {
  const url = await backUp(src);
  if (!url || editor.isDestroyed) return;
  const { tr, doc } = editor.state;
  doc.descendants((n, pos) => {
    if (n.type.name === "picture" && n.attrs.src === src && !n.attrs.url)
      tr.setNodeAttribute(pos, "url", url);
  });
  if (tr.docChanged) editor.view.dispatch(tr.setMeta("addToHistory", false));
}

export async function addPictures(editor: Editor, files: File[], at?: number) {
  let pos = at;
  for (const file of files) {
    const attrs = await storePicture(file);
    if (typeof attrs === "string") {
      toast("Could not add picture", { description: attrs });
      continue;
    }
    if (editor.isDestroyed) return;
    const node = { type: "picture", attrs };
    if (pos === undefined) insertBlock(editor, node);
    else {
      const $at = editor.state.doc.resolve(pos);
      const gap = $at.depth ? $at.after(1) : pos;
      editor.view.dispatch(editor.state.tr.insert(gap, editor.schema.nodeFromJSON(node)));
      pos = gap + editor.state.doc.nodeAt(gap)!.nodeSize;
    }
    void addUrl(editor, attrs.src);
  }
}

const MARKDOWN = /^(#{1,3} |[-*+] |\d+[.)] |> |```|\|.+\|\s*$)|\*\*\S.*?\*\*|\[[^\]]+\]\(\S+\)/m;

function paste(editor: Editor, data: DataTransfer) {
  const files = [...data.files].filter(isImageFile);
  const html = data.getData("text/html");
  if (files.length && !html.includes("<p")) {
    void addPictures(editor, files);
    return true;
  }
  if (html.includes("data:image")) {
    const body = new globalThis.DOMParser().parseFromString(html, "text/html").body;
    void storeInline(body).then(() => {
      const slice = DOMParser.fromSchema(editor.schema).parseSlice(body);
      editor.view.dispatch(editor.state.tr.replaceSelection(slice).scrollIntoView());
    });
    return true;
  }
  const text = data.getData("text/plain");
  const page = editor.isActive("codeBlock") ? undefined : pageAt(text);
  if (page) return editor.commands.insertContent(linkTo(page));
  if (html || !MARKDOWN.test(text) || editor.isActive("codeBlock")) return false;
  const { from, to } = editor.state.selection;
  void import("../convert/markdown").then(({ fromMarkdown }) => {
    const at = replaceRange(editor, { from, to }, fromMarkdown(text));
    editor.commands.setTextSelection(at.to - 1);
  });
  return true;
}

// pictures and marked up text arriving from outside, by paste or by drop
export const Files = Extension.create({
  name: "files",
  addProseMirrorPlugins() {
    const { editor } = this;
    return [
      new Plugin({
        props: {
          handlePaste: (_view, e) => !!e.clipboardData && paste(editor, e.clipboardData),
          handleDrop(view, e) {
            const files = [...(e.dataTransfer?.files ?? [])].filter(isImageFile);
            if (!files.length) return false;
            const at = view.posAtCoords({ left: e.clientX, top: e.clientY });
            void addPictures(editor, files, at?.pos ?? view.state.doc.content.size);
            return true;
          },
        },
      }),
    ];
  },
});
