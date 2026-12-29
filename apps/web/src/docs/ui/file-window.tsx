import { toast } from "@arture/ui";
import type { Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { useCallback, useRef } from "react";
import { UPLOAD_MIME } from "@/server/uploads-schema";
import { openFile } from "../convert/files";
import { addPictures } from "../edit/files";
import { backUp, storePicture } from "../pictures";
import type { Page } from "../session";

// what the file window was opened for
type Want = "picture" | "replace" | "cover" | "file";

export function useFileWindow(id: string, editor: Editor | null, page: Page | null) {
  const picker = useRef<HTMLInputElement>(null);
  const want = useRef<Want>("picture");
  const ask = useCallback((what: Want) => {
    want.current = what;
    const el = picker.current;
    if (!el) return;
    el.accept = what === "file" ? ".docx,.md,.markdown,.txt" : UPLOAD_MIME.join(",");
    el.multiple = what === "picture";
    el.click();
  }, []);

  const given = async (files: File[]) => {
    const [file] = files;
    if (!editor || !page || !file) return;
    if (want.current === "picture") return void addPictures(editor, files);
    if (want.current === "file") {
      const r = await openFile(id, editor, file);
      return void (r.ok || toast.error(r.error));
    }
    const made = await storePicture(file);
    if (typeof made === "string") return void toast("Could not add picture", { description: made });
    if (want.current === "cover") {
      const cover = { src: made.src, url: made.url, y: 0.5 };
      page.setCover(cover);
      const url = await backUp(made.src);
      if (url && page.cover()?.src === made.src) page.setCover({ ...page.cover()!, url });
      return;
    }
    const { selection, tr } = editor.state;
    if (!(selection instanceof NodeSelection)) return;
    const { width, alt } = selection.node.attrs;
    const next = tr.setNodeMarkup(selection.from, null, { ...made, width, alt: made.alt || alt });
    editor.view.dispatch(next.setSelection(NodeSelection.create(next.doc, selection.from)));
  };

  const input = (
    <input
      ref={picker}
      type="file"
      className="hidden"
      aria-label="Choose a file"
      onChange={(e) => {
        void given([...(e.target.files ?? [])]);
        e.target.value = "";
      }}
    />
  );
  return { ask, input };
}
