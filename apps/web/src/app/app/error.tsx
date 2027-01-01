"use client";
import { Button } from "@arture/ui";
import Link from "next/link";
import { useEffect } from "react";

// a part of the app broke while it was drawn. a file is written as it changes, so it is still there
export default function Broken({ error }: { error: unknown }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div role="alert" className="grid h-dvh place-items-center bg-bg p-6 text-fg">
      <div className="max-w-sm text-center">
        <h1 className="font-medium text-base">This page stopped working</h1>
        <p className="mt-1.5 text-fg-muted text-sm">
          Changes are saved as you make them, so loading the page again brings you back to where you
          were.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Button variant="primary" onClick={() => location.reload()}>
            Load again
          </Button>
          <Button asChild>
            <Link href="/app">All files</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
