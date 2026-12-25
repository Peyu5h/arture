import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  const google = !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  const github = !!(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
  return (
    <main className="grid min-h-dvh place-items-center bg-bg px-6 text-fg">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          aria-label="Arture home"
          className="inline-flex rounded-sm text-base focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Logo />
        </Link>
        <h1 className="mt-8 font-semibold text-2xl">Sign in</h1>
        <p className="mt-1 text-fg-muted text-sm">
          You can start right away. Your work is kept in this browser.
        </p>
        <SignInForm google={google} github={github} />
      </div>
    </main>
  );
}
