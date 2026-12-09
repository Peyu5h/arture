"use client";

import { Button, Input } from "@arture/ui";
import { ArrowRight, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

type State =
  | { kind: "idle" }
  | { kind: "busy"; what: string }
  | { kind: "sent"; email: string }
  | { kind: "error"; message: string };

export function SignInForm({ google, github }: { google: boolean; github: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "idle" });
  const busy = state.kind === "busy";

  const run = async (
    what: string,
    fn: () => Promise<{ error: { message?: string } | null }>,
    after?: () => void,
  ) => {
    setState({ kind: "busy", what });
    const { error } = await fn();
    if (error)
      return setState({
        kind: "error",
        message: error.message ?? "Something went wrong. Try again.",
      });
    after?.();
  };

  if (state.kind === "sent") {
    return (
      <div role="status" className="mt-8 rounded-md border border-border bg-surface p-4">
        <p className="font-medium text-sm">Check your inbox</p>
        <p className="mt-1 text-fg-muted text-xs">
          We sent a sign-in link to {state.email}. It expires in 5 minutes.
        </p>
        <Button
          variant="link"
          size="xs"
          className="mt-2"
          onClick={() => setState({ kind: "idle" })}
        >
          Use another method
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-3">
      {(google || github) && (
        <div className="grid gap-2">
          {google && (
            <Button
              size="md"
              disabled={busy}
              onClick={() =>
                run("google", () =>
                  authClient.signIn.social({ provider: "google", callbackURL: "/app" }),
                )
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
                run("github", () =>
                  authClient.signIn.social({ provider: "github", callbackURL: "/app" }),
                )
              }
            >
              Continue with GitHub
            </Button>
          )}
          <Divider />
        </div>
      )}
      <form
        className="grid gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
          void run(
            "email",
            () => authClient.signIn.magicLink({ email, callbackURL: "/app" }),
            () => setState({ kind: "sent", email }),
          );
        }}
      >
        <label htmlFor="email" className="text-fg-muted text-xs">
          Email
        </label>
        <Input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@studio.com"
        />
        <Button type="submit" variant="primary" size="md" disabled={busy}>
          <Mail />
          {state.kind === "busy" && state.what === "email"
            ? "Sending link"
            : "Email me a sign-in link"}
        </Button>
      </form>
      <Divider />
      <Button
        variant="ghost"
        size="md"
        className="w-full"
        disabled={busy}
        onClick={() =>
          run(
            "guest",
            () => authClient.signIn.anonymous(),
            () => router.push("/app"),
          )
        }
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
