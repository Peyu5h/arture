import { Film } from "lucide-react";
import { MessageBox, type MessageBoxProps } from "@/editor/ask/message-box";
import type { Session } from "../session";
import { nameOf } from "../timeline/clip";
import { useSession } from "../use-session";

// the message box; its chip names the clips the next request is about
export function Box({
  session,
  ...box
}: { session: Session } & Omit<MessageBoxProps, "placeholder" | "chip">) {
  useSession(session);
  const { tl } = session;
  const [id, ...more] = tl.selected;
  const clip = id ? tl.store.clip(id) : undefined;
  const asset = clip && "asset" in clip ? tl.store.asset(clip.asset) : undefined;
  const scope = clip && `${nameOf(clip, asset)}${more.length ? ` +${more.length}` : ""}`;
  return (
    <MessageBox
      {...box}
      placeholder={scope ? "Ask for a change to the selection" : "Describe a video or an edit"}
      chip={{
        icon: <Film size={13} strokeWidth={1.5} className="shrink-0" />,
        label: scope ?? "Whole video",
        title: scope ? `Arture edits ${scope}` : "Arture edits the whole video",
        onClear: scope ? () => tl.select([]) : undefined,
      }}
    />
  );
}
