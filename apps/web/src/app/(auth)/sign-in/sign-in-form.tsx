"use client";

import { Button } from "@arture/ui";
import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

// using arture makes a guest by itself, and the server refuses to make one twice
async function guest() {
  const { data } = await authClient.getSession();
  return data ? { error: null } : authClient.signIn.anonymous();
}

type State = { kind: "idle" } | { kind: "busy" } | { kind: "error"; message: string };

export function SignInForm({ google, github }: { google: boolean; github: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "idle" });
  const busy = state.kind === "busy";

  const run = async (
    fn: () => Promise<{ error: { message?: string } | null }>,
    after?: () => void,
  ) => {
    setState({ kind: "busy" });
    const { error } = await fn();
    if (error)
      return setState({
        kind: "error",
        message: error.message ?? "Something went wrong. Try again.",
      });
    after?.();
  };

  return (
    <div className="mt-8 space-y-3">
      {(google || github) && (
        <div className="grid gap-2">
          {google && (
            <Button
              size="md"
              disabled={busy}
              onClick={() =>
                run(() => authClient.signIn.social({ provider: "google", callbackURL: "/app" }))
              }
            >
              Continue with Google
            </Button>
          )}
          {github && (
            <Button
              size="md"
              disabled={busy}
              onClick={() =>
                run(() => authClient.signIn.social({ provider: "github", callbackURL: "/app" }))
              }
            >
              Continue with GitHub
            </Button>
          )}
          <Divider />
        </div>
      )}
      <Button
        variant={google || github ? "ghost" : "primary"}
        size="md"
        className="w-full"
        disabled={busy}
        onClick={() => run(guest, () => router.push("/app"))}
      >
        Continue as guest
        <ArrowRight />
      </Button>
      {state.kind === "error" && (
        <p
          role="alert"
          className="rounded-sm border border-danger-border bg-danger-subtle px-3 py-2 text-danger-text text-xs"
        >
          {state.message}
        </p>
      )}
    </div>
  );
}

function Divider() {
  return (
    <div className="flex items-center gap-3 py-1 text-fg-subtle text-xs">
      <span className="h-px flex-1 bg-border" />
      or
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}
