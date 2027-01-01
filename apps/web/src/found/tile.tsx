import Link from "next/link";
import type { Found } from "./pages";

export const pictureOf = ({ s }: Found) => `/starters/${s.kind}/${s.id}.webp`;

export function Tiles({ of }: { of: readonly Found[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {of.map((f) => (
        <li key={f.href}>
          <Link
            href={f.href}
            prefetch={false}
            className="group block rounded-sm focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4"
          >
            {/* biome-ignore lint/performance/noImgElement: small picture made by scripts/starters */}
            <img
              src={pictureOf(f)}
              alt=""
              loading="lazy"
              className="aspect-3/4 w-full rounded-xs bg-white object-cover object-top ring-1 ring-border transition-shadow duration-(--duration-fast) group-hover:ring-2 group-hover:ring-fg"
            />
            <span className="mt-3 block font-medium">{f.s.title}</span>
            <span className="block text-fg-muted text-sm">{f.s.note}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
