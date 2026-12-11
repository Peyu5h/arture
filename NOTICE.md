# Notice

Arture is MIT licensed (see `LICENSE`). It ships or depends on the third-party work below. No GPL or AGPL code is used.

## Bundled assets

| Asset | Licence | Where |
|---|---|---|
| Geist and Geist Mono (Vercel) | SIL Open Font License 1.1 | `apps/web/public/fonts`, `geist` package |
| Instrument Serif (Instrument) | SIL Open Font License 1.1 | marketing pages, via `next/font/google` |
| Catalogue fonts (`cat-*.woff2`: Inter, Manrope, Lora and the rest of `lib/font-catalogue.ts`), from Fontsource | SIL Open Font License 1.1 (Inter and others), one Apache 2.0 | `apps/web/public/fonts` |
| Baloo 2 family (Ek Type), Anek family (Ek Type), Rozha One, Yatra One, Kalam, Tiro Devanagari Hindi, Tiro Tamil, Tiro Telugu, Tiro Kannada, Kavivanar, Ramaraja, Manjari, Galada, Rasa, Indian scripts, from Fontsource | SIL Open Font License 1.1 | `apps/web/public/fonts/ind-*.woff2` |
| Lucide icons | ISC | `lucide-react` |

## Runtime libraries

| Licence | Packages |
|---|---|
| MIT | next, react, react-dom, next-themes, radix-ui, tailwindcss, tw-animate-css, clsx, tailwind-merge, yjs, y-indexeddb, hono, better-auth, @better-auth/passkey, @neondatabase/serverless, agents, @cloudflare/ai-chat, zod |
| ISC | lucide-react, partyserver, y-partyserver |
| Apache-2.0 | ai, @ai-sdk/gateway, drizzle-orm, @electric-sql/pglite, class-variance-authority |

## Tooling (not shipped)

MIT or Apache-2.0: typescript, turbo, @biomejs/biome, vitest, @playwright/test, wrangler, drizzle-kit.

Full licence texts are in each package under `node_modules/<name>/LICENSE`.
