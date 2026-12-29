import { Button, Tooltip } from "@arture/ui";
import { Shimmer } from "@arture/ui/agent";
import { ArrowUp, Check, RotateCcw, X } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { keyLabel } from "@/editor/key-label";
import { chip, ic } from "../ui/use-editor";

export type Stage =
  | { is: "writing" }
  | { is: "ready" }
  | { is: "stale" }
  | { is: "said"; text: string; again: boolean };

// stands under a suggestion until it is accepted or rejected
export function Bar({
  stage,
  onAccept,
  onReject,
  onAgain,
  onFollow,
}: {
  stage: Stage;
  onAccept: () => void;
  onReject: () => void;
  onAgain: () => void;
  onFollow: (say: string) => void;
}) {
  const [say, setSay] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const { is } = stage;
  // the keys go on working here, but nobody who went on typing in the page is called back
  useEffect(() => {
    const at = document.activeElement;
    const mine = !at || at === document.body || !!box.current?.contains(at);
    if (is === "writing") box.current?.focus({ preventScroll: true });
    else if (mine) (input.current ?? box.current)?.focus({ preventScroll: true });
  }, [is]);

  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!say.trim()) return;
    onFollow(say.trim());
    setSay("");
  };
  const again = (
    <Tooltip label="Try again" side="top">
      <button type="button" aria-label="Try again" onClick={onAgain} className={chip}>
        <RotateCcw {...ic} />
      </button>
    </Tooltip>
  );
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only hands two keys to its buttons
    <div
      ref={box}
      tabIndex={-1}
      className="outline-none"
      onKeyDown={(e) => {
        if (e.key === "Escape") onReject();
        else if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && is === "ready") onAccept();
        else return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <p role="status" className="sr-only">
        {is === "writing" && "Arture is writing"}
        {is === "ready" && "The suggestion is ready"}
        {is === "stale" && "The text has changed, so the suggestion is out of date"}
      </p>
      {is === "writing" ? (
        <div className="flex h-10 items-center gap-2 pr-1.5 pl-3 text-sm">
          <Shimmer className="flex-1">Arture is writing</Shimmer>
          <Button size="xs" onClick={onReject}>
            Stop
          </Button>
        </div>
      ) : is === "said" ? (
        <div className="flex min-h-10 items-center gap-1.5 py-1.5 pr-1.5 pl-3 text-sm">
          <p role="alert" className="flex-1">
            {stage.text}
          </p>
          {stage.again && again}
          <Button size="xs" onClick={onReject}>
            Close
          </Button>
        </div>
      ) : (
        <>
          {is === "stale" && (
            <p className="border-border border-b px-3 py-2 text-fg-muted text-sm">
              The text has changed since, so this is out of date.
            </p>
          )}
          <div className="flex h-10 items-center gap-1 pr-1.5 pl-1">
            <form onSubmit={send} className="flex min-w-0 flex-1 items-center">
              <input
                ref={input}
                aria-label="Ask for a change to the suggestion"
                autoComplete="off"
                maxLength={2000}
                value={say}
                onChange={(e) => setSay(e.target.value)}
                placeholder={is === "stale" ? "Ask again" : "Ask for a change"}
                className="h-8 min-w-0 flex-1 bg-transparent px-2 text-sm outline-none placeholder:text-fg-subtle max-md:text-base"
              />
              {say.trim() && (
                <button type="submit" aria-label="Send" className={chip}>
                  <ArrowUp {...ic} />
                </button>
              )}
            </form>
            {again}
            <Tooltip label="Reject" keys="Esc" side="top">
              <Button size="xs" variant="ghost" onClick={onReject}>
                <X aria-hidden /> {is === "stale" ? "Discard" : "Reject"}
              </Button>
            </Tooltip>
            {is === "ready" && (
              <Tooltip label="Accept" keys={keyLabel("Mod Enter")!} side="top">
                <Button size="xs" variant="primary" onClick={onAccept}>
                  <Check aria-hidden /> Accept
                </Button>
              </Tooltip>
            )}
          </div>
        </>
      )}
    </div>
  );
}
