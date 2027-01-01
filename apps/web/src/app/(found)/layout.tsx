import { Button } from "@arture/ui";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { TOOLS } from "@/found/tools";
import { display } from "../(marketing)/fonts";

// pages people find by searching: plain, quick, and the same for every template and tool
export default function FoundLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${display.variable} min-h-dvh bg-bg text-fg`}>
      <header className="border-border border-b">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-5 px-5 md:px-8">
          <Link href="/" aria-label="Arture home" className="rounded-sm">
            <Logo serif className="[&_svg]:h-5" />
          </Link>
          <Link href="/templates" className="ml-auto text-fg-muted text-sm hover:text-fg">
            Templates
          </Link>
          <Button asChild size="md">
            <Link href="/app">Open the app</Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 pt-10 pb-24 md:px-8 md:pt-16">{children}</main>
      <footer className="border-border border-t">
        <nav
          aria-label="More"
          className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-3 px-5 py-8 text-fg-muted text-sm md:px-8"
        >
          <Link href="/templates" className="hover:text-fg">
            All templates
          </Link>
          {TOOLS.map((t) => (
            <Link key={t.slug} href={`/tools/${t.slug}`} className="hover:text-fg">
              {t.name}
            </Link>
          ))}
        </nav>
      </footer>
    </div>
  );
}
