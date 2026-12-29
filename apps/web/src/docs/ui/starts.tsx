import type { Editor } from "@tiptap/core";
import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type List from "./start-list";
import { useEditorValue } from "./use-editor";

const StartList = dynamic(() => import("./start-list"), { ssr: false });

const blank = (e: Editor) => {
  const { doc } = e.state;
  return doc.childCount === 1 && doc.firstChild!.type.name === "paragraph" && !doc.textContent;
};

// shown on an empty page until somebody writes on it
export function Starts(props: ComponentProps<typeof List>) {
  const empty = useEditorValue(props.editor, blank);
  const writing = useEditorValue(props.editor, (e) => e.isFocused);
  return empty && !writing ? <StartList {...props} /> : null;
}
