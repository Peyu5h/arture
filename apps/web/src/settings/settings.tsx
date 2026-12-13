"use client";

import { Button, SegmentedControl } from "@arture/ui";
import { Check, ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { type ReactNode, useEffect, useState, useSyncExternalStore } from "react";
import { authClient } from "@/lib/auth-client";
import { localDocs } from "@/lib/local-docs";
import { SWATCH, setTheme, THEMES, type Theme, themeName } from "@/lib/theme";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };

export function Settings() {
  return (
    <div className="min-h-dvh bg-bg text-fg">
      <header className="sticky top-0 z-(--z-panel) flex h-12 items-center gap-2 border-border border-b bg-bg px-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/app">
            <ChevronLeft {...icon} /> Home
          </Link>
        </Button>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="font-semibold text-2xl tracking-tight">Settings</h1>
        <Section title="Appearance" note="Applies to this browser.">
          <Appearance />
        </Section>
        <Section title="Account">
          <Account />
        </Section>
        <Section title="Storage">
          <Storage />
        </Section>
      </main>
    </div>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={title} className="mt-10 border-border border-t pt-6">
      <h2 id={title} className="font-medium text-sm">
        {title}
      </h2>
      {note && <p className="mt-0.5 text-fg-subtle text-xs">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Appearance() {
  const { theme: mode, setTheme: setMode } = useTheme();
  const [palette, setPalette] = useState<Theme>();
  useEffect(() => setPalette((document.documentElement.dataset.theme as Theme) ?? "graphite"), []);
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-fg-muted text-xs">Theme</p>
        <fieldset className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <legend className="sr-only">Theme</legend>
          {THEMES.map((t) => {
            const [page, mark] = SWATCH[t];
            return (
              <label
                key={t}
                className="group cursor-pointer rounded-md border border-border p-2 transition-colors duration-(--duration-fast) hover:border-border-strong active:bg-surface-hover has-checked:border-fg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
              >
                <input
                  type="radio"
                  name="theme"
                  value={t}
                  checked={palette === t}
                  onChange={() => {
                    setTheme(t);
                    setPalette(t);
                  }}
                  className="sr-only"
                />
                <span
                  aria-hidden
                  className="flex h-14 items-end gap-1 rounded-sm p-2 ring-1 ring-a-5"
                  style={{ background: page }}
                >
                  <span className="h-1.5 w-8 rounded-full bg-black/20" />
                  <span className="ml-auto size-4 rounded-sm" style={{ background: mark }} />
                </span>
                <span className="mt-2 flex items-center justify-between font-medium text-xs">
                  {themeName(t)}
                  <Check
                    aria-hidden
                    strokeWidth={2}
                    className="hidden size-3.5 text-fg group-has-checked:block"
                  />
                </span>
              </label>
            );
          })}
        </fieldset>
      </div>
      <div>
        <p className="mb-2 text-fg-muted text-xs">Mode</p>
        <SegmentedControl
          label="Mode"
          // palette is set after mount; before that the stored mode is unknown
          value={palette ? (mode as "light" | "dark" | "system") : undefined}
          onChange={setMode}
          items={[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
            { value: "system", label: "System" },
          ]}
        />
      </div>
    </div>
  );
}

function Account() {
  const router = useRouter();
  const { data, isPending } = authClient.useSession();
  if (isPending)
    return <div aria-busy className="h-9 w-64 animate-pulse rounded-sm bg-surface-hover" />;
  const user = data?.user;
  const real = user && !user.isAnonymous;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate text-sm">
          {real ? user.name || user.email : user ? "Guest" : "Not signed in"}
        </p>
        <p className="truncate text-fg-subtle text-xs">
          {real ? user.email : "Designs stay in this browser until you sign in."}
        </p>
      </div>
      {real ? (
        <Button
          variant="secondary"
          onClick={async () => {
            await authClient.signOut();
            router.refresh();
          }}
        >
          Sign out
        </Button>
      ) : (
        <Button variant="secondary" onClick={() => router.push("/sign-in")}>
          Sign in
        </Button>
      )}
    </div>
  );
}

function Storage() {
  const docs = useSyncExternalStore(localDocs.subscribe, localDocs.list, localDocs.serverList);
  const [mb, setMb] = useState<number>();
  useEffect(() => {
    navigator.storage?.estimate().then((e) => setMb((e.usage ?? 0) / 1e6));
  }, []);
  return (
    <dl className="grid grid-cols-2 gap-y-2 text-sm sm:w-80">
      <dt className="text-fg-muted">Designs on this device</dt>
      <dd className="text-right tabular-nums">{docs.length}</dd>
      <dt className="text-fg-muted">Space used</dt>
      <dd className="text-right tabular-nums">{mb === undefined ? "…" : `${mb.toFixed(1)} MB`}</dd>
    </dl>
  );
}
