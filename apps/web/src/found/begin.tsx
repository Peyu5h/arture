"use client";

import type { Kind } from "@arture/templates/starters";
import { Button } from "@arture/ui";
import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

// opens a new file in its editor. without scripts, or if that fails, it leads to the app
export function BeginLink({
  kind,
  start,
  children,
}: {
  kind?: Kind;
  start?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const open = async () => {
    try {
      const [{ maker }, { docHref }] = await Promise.all([
        import("@/dashboard/start/make"),
        import("@/lib/local-docs"),
      ]);
      const make = maker((doc) => router.push(docHref(doc)));
      if (kind === "resume") make.resume({ start });
      else make.doc({ start });
    } catch {
      location.assign("/app");
    }
  };
  return (
    <Button asChild variant="primary" size="lg">
      <a
        href="/app"
        onClick={(e) => {
          if (!kind || e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          void open();
        }}
      >
        {children} <ArrowRight size={14} strokeWidth={1.5} absoluteStrokeWidth />
      </a>
    </Button>
  );
}
