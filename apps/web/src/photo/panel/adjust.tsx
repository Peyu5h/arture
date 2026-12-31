import { isNode } from "../node/make";
import { FillPanel, NodePanel } from "../node/panel";
import { canRetouch } from "../retouch";
import type { Session } from "../session";
import { DevelopPanel } from "./develop";
import { RetouchPanel } from "./retouch";

// what the chosen layer is made of, and its light and colours
export function AdjustPanel({ s }: { s: Session }) {
  const { layer } = s;
  if (!layer)
    return (
      <p className="p-3 text-fg-subtle text-xs">
        {s.photo.empty
          ? "Light and colours appear here once there is a picture."
          : "Choose a layer to change its light and colours."}
      </p>
    );
  return (
    <>
      {isNode(layer) && <NodePanel key={layer.id} s={s} layer={layer} />}
      {layer.type === "fill" && <FillPanel s={s} layer={layer} />}
      {canRetouch(layer) && <RetouchPanel key={`${layer.id} retouch`} s={s} layer={layer} />}
      <DevelopPanel key={`${layer.id} light`} s={s} layer={layer} />
    </>
  );
}
