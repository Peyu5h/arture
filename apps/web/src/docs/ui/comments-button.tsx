import { Tooltip } from "@arture/ui";
import { MessageSquare } from "lucide-react";
import { iconBtn } from "@/editor/toolbar";

export const CommentsButton = ({
  count,
  open,
  disabled,
  onClick,
}: {
  count: number;
  open: boolean;
  disabled: boolean;
  onClick: () => void;
}) => (
  <Tooltip label="Comments">
    <button
      type="button"
      aria-label={count ? `Comments, ${count} open` : "Comments"}
      aria-pressed={open}
      disabled={disabled}
      onClick={onClick}
      className={`${iconBtn} doc-comments w-auto min-w-8 grid-flow-col gap-1 px-1.5 aria-pressed:bg-surface-active`}
    >
      <MessageSquare size={16} strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
      {count > 0 && <span className="text-xs tabular-nums">{count}</span>}
    </button>
  </Tooltip>
);
