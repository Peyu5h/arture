"use client";

import { Button } from "@arture/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function Account() {
  const router = useRouter();
  const { data, isPending } = authClient.useSession();
  if (isPending) return <div aria-busy className="h-7 animate-pulse rounded-sm bg-surface-hover" />;
  if (!data) {
    return (
      <Button asChild variant="secondary" className="w-full">
        <Link href="/sign-in">Sign in to sync</Link>
      </Button>
    );
  }
  const guest = data.user.isAnonymous;
  return (
    <div className="flex items-center gap-2">
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-active font-medium text-2xs text-fg-muted">
        {guest ? "G" : (data.user.name || data.user.email)[0]!.toUpperCase()}
      </span>
      <span className="min-w-0 flex-1 truncate text-xs">{guest ? "Guest" : data.user.email}</span>
      <Button
        variant="ghost"
        size="xs"
        onClick={async () => {
          await authClient.signOut();
          router.refresh();
        }}
      >
        Sign out
      </Button>
    </div>
  );
}
