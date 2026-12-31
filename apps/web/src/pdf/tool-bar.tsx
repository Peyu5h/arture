import { cn, Tooltip } from "@arture/ui";
import { ImagePlus, Signature } from "lucide-react";
import { Tools } from "@/components/frame/tools";
import { iconBtn } from "@/editor/toolbar";
import type { PdfSession } from "./session";
import { PLACES, type ToolId } from "./tools";
import { useSession } from "./use-session";

const ic = { size: 17, strokeWidth: 1.25, absoluteStrokeWidth: true, "aria-hidden": true } as const;

export function ToolBar({ s }: { s: PdfSession }) {
  useSession(s);
  const button = (label: string, Icon: typeof Signature, run: () => void, keys?: string) => (
    <Tooltip label={label} {...(keys && { keys })}>
      <button type="button" aria-label={label} onClick={run} className={cn(iconBtn, "shrink-0")}>
        <Icon {...ic} />
      </button>
    </Tooltip>
  );
  return (
    <Tools<ToolId> places={PLACES} tool={s.tool} onUse={(id) => s.use(id)}>
      <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-border" />
      {button("Sign", Signature, () => s.set("signing", "here"), "S")}
      {button("Add a picture", ImagePlus, () => s.set("picturing", true))}
    </Tools>
  );
}
