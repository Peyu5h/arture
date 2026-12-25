import { CardAction } from "@arture/ui/agent";
import { TriangleAlert } from "lucide-react";
import { Notice } from "./dock-chrome";
import { explain } from "./explain";

// why nothing can be asked right now
export function Offline({
  host,
  down,
  what,
  onRetry,
}: {
  host: string | null | undefined;
  down: boolean;
  what: "design" | "video";
  onRetry: () => void;
}) {
  if (host === null)
    return (
      <Notice title="Arture is not connected on this server">
        The agent runs as its own service. Locally, start it with{" "}
        <code className="font-mono text-fg">pnpm --filter @arture/agent dev</code> and set{" "}
        <code className="font-mono text-fg">AGENT_HOST</code>.
      </Notice>
    );
  if (!down) return null;
  return (
    <Notice title="Cannot reach Arture">
      Your {what} is safe. This reconnects on its own, or{" "}
      <button
        type="button"
        onClick={onRetry}
        className="underline underline-offset-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
      >
        try now
      </button>
      .
    </Notice>
  );
}

export function Failure({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const { text, retry } = explain(error);
  return (
    <div
      role="alert"
      title={error.message}
      className="flex min-h-9 items-center gap-2.5 rounded-[12px] border border-danger-border py-1 pr-1.5 pl-3 text-sm"
    >
      <TriangleAlert size={14} strokeWidth={1.5} className="shrink-0 text-danger-text" />
      <span className="flex-1">{text}</span>
      {retry && <CardAction onClick={onRetry}>Try again</CardAction>}
    </div>
  );
}
