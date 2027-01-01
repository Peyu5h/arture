import type { Metadata } from "next";
import { crumbs, Facts } from "@/found/facts";
import { FOUND, SHELVES } from "@/found/pages";
import { Tiles } from "@/found/tile";

export const metadata: Metadata = {
  title: "Free templates for resumes and documents",
  description:
    "Resumes, letters, plans, reports and notes that are already filled in. Open one in the browser, change the words, and take it as Word or PDF.",
};

export default function Templates() {
  return (
    <>
      <Facts of={crumbs(["Arture", "/"], ["Templates", "/templates"])} />
      <h1 className="max-w-2xl font-display text-5xl leading-none md:text-6xl">
        Templates that are already written
      </h1>
      <p className="mt-5 max-w-xl text-fg-muted text-lg">
        Each one is a finished page for a real situation. Open it, change what is not yours, and it
        is done. No account needed.
      </p>
      {SHELVES.map((shelf) => (
        <section key={shelf.kind} id={shelf.path} className="mt-16">
          <h2 className="font-display text-3xl">{shelf.title}</h2>
          <p className="mt-1 mb-7 text-fg-muted">{shelf.note}</p>
          <Tiles of={FOUND.filter((f) => f.shelf === shelf)} />
        </section>
      ))}
    </>
  );
}
