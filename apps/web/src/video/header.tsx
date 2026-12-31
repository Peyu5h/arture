import { type ReactNode, useMemo } from "react";
import { EditorHeader } from "@/components/editor-header";
import type { Session } from "./session";

export function Header({
  id,
  session,
  onSearch,
  children,
}: {
  id: string;
  session: Session | null;
  onSearch: () => void;
  children: ReactNode;
}) {
  const steps = useMemo(() => {
    if (!session) return null;
    const { subscribe, getVersion, tl } = session;
    return {
      subscribe,
      getVersion,
      canUndo: () => tl.history.canUndo,
      canRedo: () => tl.history.canRedo,
      undo: () => tl.history.undo(),
      redo: () => tl.history.redo(),
    };
  }, [session]);
  return (
    <EditorHeader id={id} what="video" steps={steps} onSearch={onSearch}>
      {children}
    </EditorHeader>
  );
}
