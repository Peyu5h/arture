"use client";
import { cn, toast } from "@arture/ui";
import { useEffect, useSyncExternalStore } from "react";
import { saving } from "@/lib/local-store";

const SAID = {
  opening: "Opening",
  unread: "Not open",
  saved: "Saved on this device",
  saving: "Saving",
  failed: "Not saved",
};

// whether what is on the page is also on the disk
export function Saved({ id }: { id: string }) {
  const get = () => saving.of(id);
  const state = useSyncExternalStore(saving.subscribe, get, () => "opening" as const);
  const failed = state === "failed";
  useEffect(() => {
    if (!failed) return;
    const why = saving.full(id)
      ? "The browser is out of room. Delete files you no longer need, or free some space on this device."
      : "The browser did not take your last changes. Keep this tab open: it tries again by itself.";
    const told = toast.error("Not saved", { description: why, duration: Number.POSITIVE_INFINITY });
    return () => void toast.dismiss(told);
  }, [failed, id]);
  const look = "flex h-7 shrink-0 items-center gap-1.5 text-fg-subtle text-xs";
  const dot = {
    opening: "bg-fg-subtle",
    unread: "bg-fg-subtle",
    saved: "bg-success",
    saving: "bg-warning",
    failed: "bg-danger",
  };
  const text = (
    <>
      <span aria-hidden className={cn("size-1.5 rounded-full", dot[state])} />
      <span className={cn(!failed && "max-xl:sr-only")}>{SAID[state]}</span>
    </>
  );
  if (!failed)
    return (
      <span title={SAID[state]} className={look}>
        {text}
      </span>
    );
  return (
    <button
      type="button"
      title="Try again now"
      onClick={() => saving.retry(id)}
      className={cn(look, "rounded-sm px-1.5 text-fg hover:bg-surface-hover")}
    >
      {text}
    </button>
  );
}
