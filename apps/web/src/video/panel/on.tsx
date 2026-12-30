import type { Clip } from "@arture/video";
import type { Session } from "../session";
import { nameOf } from "../timeline/clip";

// says what a panel's things go on, or what to do when that is nothing
export function On({
  session,
  clips,
  none,
}: {
  session: Session;
  clips: readonly Clip[];
  none: string;
}) {
  const c = clips[0];
  if (!c) return none;
  const asset = "asset" in c ? session.tl.store.asset(c.asset) : undefined;
  return (
    <>
      On{" "}
      <span className="text-fg">
        {clips.length > 1 ? `${clips.length} clips` : nameOf(c, asset)}
      </span>
    </>
  );
}
