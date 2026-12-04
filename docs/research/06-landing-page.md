# 06 - Landing page research and spec

Sources: cloned reactive-resume (v6.1.2, HEAD 2026-12-03, MIT, read-only) at /tmp/arture-refs/reactive-resume; live rxresu.me viewed with Playwright (shots in /tmp/arture-refs/shots/: rx-hero.png, rx-s2.png, rx-s3.png, rx-mobile.png, rx-desktop-full.png 1425x25208). Section 3 (competitor survey) is from prior knowledge, NOT re-verified live this session; treat as pattern guidance, not quotes. Package versions verified via `npm view` on 2026-12-05.

## 0. Key finding: the owner's reference is NOT monochrome

rxresu.me ("Calm" design system, apps/web/DESIGN.md v7) is: warm paper (#F8F7F3), moss-green accent (#337344), Instrument Serif display type, hand-drawn watercolor doodles, paper grain, a pull-cord bulb for theme toggle. What is transferable is its STRUCTURE and CRAFT, not its skin:
- one scroll-driven story, pinned scenes, huge single-word section titles ("Write." "Design." "Tailor."), tiny "01 / Write" captions, a numbered scene nav in the header with active dot;
- real product UI as the illustration (a live resume page, not stock art);
- strict motion discipline: CSS-driven, one variable, no animation library on the landing page.
Recommendation: keep that skeleton, swap the skin to sharp monochrome (see section 5.0). Ask the owner if "look like RR" means skeleton (recommended) or skin (warm/serif/green).

## 1. Reactive Resume: how it is built

### Stack
- Vite + TanStack Router/Start-style SPA, React (catalog), Tailwind v4 (`@theme`, `@utility`, `@custom-variant` in CSS), @base-ui/react ^1.9, @phosphor-icons/react ^2.1.10, zustand, Lingui i18n, @tanstack/react-query. Monorepo apps/{web,server,mobile}.
- `motion ^14.14.0` is in apps/web but the LANDING PAGE DOES NOT USE IT (it lazy-loads `domMax` for the builder only; `libs/motion-features.ts`). All landing motion = scroll position -> CSS custom property `--p` -> `calc()`/`clamp()` in CSS. No GSAP, no Lenis (native scroll).
- Prerendered per locale at build (`prerender.tsx`), JS hydrated only after first contentful paint; hero text/CTA must not depend on JS and must not fade in on load (protects LCP).

### Files (apps/web/src/features/homepage/)
page.tsx (section order), scroll.ts (engine + zustand `useLanding`), landing.css (@property, keyframes, utilities), hero.tsx, write.tsx, design.tsx, check.tsx, tailor.tsx, share.tsx, prepare.tsx, remember.tsx, sections.tsx (Numbers, Languages, Support, Closing), faq.tsx, footer.tsx, header.tsx (incl. ThemeCord), background.tsx, ui.tsx (CtaLink, SceneCaption, Doodle, TypedText, Stamp), sheet.tsx (mock resume page). Also components/ui/rolling-number.tsx.

### Section order (page.tsx)
Header (fixed, h-16, scene nav + language + GitHub star count + Sign in + CTA) -> ThemeCord -> Hero (pinned 170vh/220vh) -> Write (280/330vh) -> Design (280/320) -> Check (245/295) -> Tailor (260/300) -> Share (240/300; night-sky scene) -> Prepare (310/330) -> Remember -> Numbers (live community totals) -> Languages (word rotation in 16 languages) -> Support -> FAQ (9 Qs + JSON-LD) -> Closing CTA -> Footer (logo + repeated headline + link columns + illustrated desk that paints in on scroll). No logo wall, no testimonial carousel; proof = star count + live totals. Same CTA text ("Build your resume") in header, hero, closing.

### Scroll engine (core pattern)
Pinned scene = tall section with `sticky top-0 h-svh` child. One rAF-throttled scroll listener writes `--p` (0..1) per `[data-scene]`:
```ts
// scroll.ts
if (pinned) return clamp01(-top / Math.max(1, height - viewportHeight));
return clamp01((viewportHeight - top) / Math.max(1, Math.min(height, viewportHeight)));
```
Only changed values are written (WeakMap cache); geometry reads batched before writes; React hears only coarse steps via zustand (`writeStep`, `designStep`, `checkProgress`...). Scenes derive everything in CSS, e.g. hero fragments:
```css
@utility hero-fragment {
  opacity: calc(1 - clamp(0, (var(--e) - 0.7) * 3.4, 1));
  transform: translate(-50%,-50%)
    translate(calc(var(--x)*(1 - var(--e)) + var(--tx)*var(--e) + var(--mx,0)*var(--z)*28px), ...)
    rotate(calc(var(--r)*(1 - var(--e)))) scale(calc(var(--s) + (0.3 - var(--s))*var(--e)));
  transition: transform .7s var(--ease);   /* smooths scroll steps */
}
```
`--e: clamp(0,(var(--p)-.03)/.5,1)` is set per-element as a sub-range of the scene. `--mx/--my` = mouse parallax (written by the same engine), `--z` per-item depth.
Perf rules they learned (copy these): offscreen scenes use `content-visibility:auto`, engine adds `data-warm` and `img.decode()` when within ~2 screens; wipes slide clipped layers instead of animating clip-path; shadow softness drawn in gradients, never `filter: blur()` on scroll; `backdrop-filter` only under custom variant `blur-ok` (fine pointer, non-Gecko); fast-changing counters subscribe to the store individually; reduced motion => `--p=1` everywhere, pinned sections collapse to 100svh.

### Other motion techniques
- Typed text without JS timers: `TypedText` renders per-grapheme spans with `--f` (index/length) and the parent `--typed` = scene progress; CSS fades each char in by `clamp()`. Full string kept in an `sr-only` span.
- Odometer counter `RollingNumber`: per-digit column of 0-9 translated by `--offset*1.15em` with CSS transition; delay `index*stagger`, `starting:translate-y-0` for enter; locale digits; gated by `numbersInView`.
- Hero guide lines draw with `transform: scaleY(var(--ld,0))` transitions 1.6-1.8s, staggered .2s/.35s/.5s/.65s; `--ld` set to 1 at 120ms after load. SVG `feTurbulence`+`feDisplacementMap` makes lines look pencil-drawn.
- Doodles reveal via 110deg mask-position wipe + parallax; Stamp component: scale 1.7->1 and rotate -15->-5deg as `--s` goes 0->1.
- Tailor: SVG bezier "threads" from posting keywords to resume keywords, recomputed in the engine (`M x1 y1 C mid y1 mid y2 x2 y2`).
- Design: headline word changes typeface as 5 template wipes pass, then zooms to a 7x3 contact sheet of all templates.
- Scene nav jump: smooth scroll for <=1 scene away, otherwise View Transition (`startViewTransition`, type `page`) cut; interrupt on wheel/touch/key.
- Theme toggle: 30px pull-cord bulb, 450ms spring `cubic-bezier(0.3,1.7,0.5,1)`, sways every 7s until first use.
- Ambient: 16s "breathe" opacity, 90s drifting mullion shadow, 18 seeded dust motes (Park-Miller seeded so SSR == client), dark-mode cursor glow `radial-gradient(circle 620px at var(--lx) var(--ly), oklch(.92 0 0/.06), transparent 70%)`.
- Grain: fixed inset overlay, z-80, opacity .07 (light) / .05 dark+invert, SVG feTurbulence data-URI 220px tile (`baseFrequency .9, numOctaves 3`). No image file.

### Tokens
Easing `cubic-bezier(0.2,0.8,0.2,1)` standard; durations 120/200/320ms; movement `cubic-bezier(0.77,0,0.175,1)`; exit = 70% of enter. Radius 6/8/10/12/16/20, buttons 12px, paper 2px. Spacing 4,8,12,16,20,24,32,40,48,64. Marketing container `max-w-[1440px]`, gutter `clamp(18px,3vw,44px)`; app content-max 1040. Section padding e.g. `pt-[20vh] pb-[14vh]`. Breakpoints used: 900, 1000, 1240/1280 (scene nav), short viewport `<720px height` custom variant.
Light: bg #F8F7F3 surface #FEFDFC raised #FFF sunken #F0EFEB line #DFDEDA line-2 #C5C4BE ink #1C1B15 ink-2 #4F4D47 ink-3 #6D6C65 accent #337344 accent-hover #206133 accent-soft #DCF2DF accent-text #195C2E.
Dark: bg #100F0C surface #171613 raised #1F1E1A sunken #0B0A08 line #2C2B27 line-2 #494843 ink #EFEEEB ink-2 #BCBAB5 ink-3 #979590 accent #6FC082 accent-text #8FD89E. Paper stays #FFF in both. Paper shadow: `0 1px 2px oklch(.2 .01 95/.12), 0 40px 80px -30px oklch(.2 .01 95/.5), 0 0 0 1px oklch(.2 .01 95/.04)`.
Fonts: Instrument Serif (display/body marketing, light 300 for numerals at `clamp(56px,7.5vw,136px)`, hero write-title `clamp(72px,9vw,160px)` lh .9, `font-stretch` axis tricks via an alias font), Figtree (UI/buttons), Geist Mono (mono), IBM Plex Mono (receipt, self-hosted woff2). Sentence case, no all-caps, no emoji.

### Visual rhythm (live, 1440px)
Hero: full-bleed paper, drawn construction lines, ~18 floating career fragments drifting inward, headline split left/right of a page in the center, descriptive para bottom-left, big green CTA bottom-right. Each scene after: giant serif word top-left with a green period, 1-sentence caption bottom-left (or top-right), one huge product artifact (resume page tilted in perspective flattening on scroll), a single watercolor doodle in the margin. Lots of empty space; one accent color; hairline dividers. Mobile (390): stacked headline (8vw lines), doodles hidden except pencil/plane, scene nav hidden, pinned heights shorter.

## 2. What we take / do not take
Take: pinned-scene engine with `--p`, CSS-derived motion, SSR-first hero with no load fade, content-visibility warming, per-scene captions "01 / Design", single CTA repeated 3x, live product artifact as hero, odometer counters, typed text via CSS, seeded SSR-safe ambience, reduced-motion = end state, real FAQ with JSON-LD.
Skip: watercolor doodles, warm paper/green, i18n in 16 locales for v1, 700-line per-scene hand-tuned CSS (we need maintainability: use a small `<Scene>` component + `useSceneProgress` hook).

## 3. Reference survey (prior knowledge; verify live before copying)
Patterns that read as premium across Linear, Vercel, Cursor, Raycast, Resend, Clerk, Lovable, Framer, Mintlify, Supabase, Attio, Polar, Onlook, Dia:
1. Hero = one claim (<=8 words), one subline, two CTAs (primary filled, secondary ghost), immediately a REAL product surface below, cropped at the bottom edge, often with a subtle top-down radial or grid fading to bg. (Linear, Cursor, Resend, Raycast, Lovable prompt box.)
2. Hero input as demo: Lovable/Onlook/v0 put the prompt box in the hero; typing enters the product. Highest conversion pattern for AI-native tools.
3. Typography: tight negative tracking (-0.03 to -0.05em) on 48-96px display, 14-16px body in ink-2, tiny mono labels (11-12px, uppercase mono is fine here since it is a "spec" accent, but RR prefers sentence case). One family + one mono (Geist/Inter + Geist Mono/Berkeley-style).
4. Monochrome with ONE signal color or none; depth from 1px hairlines (`rgba(255,255,255,.08)`), inner highlights (`inset 0 1px 0 rgba(255,255,255,.06)`), not gradients or glass.
5. Bento done well (Linear, Vercel, Raycast): asymmetric 12-col grid, each cell contains a live/looping mini-UI that demonstrates one verb, hover reveals state change, no icons-in-circles, cell copy is 1 headline + 1 line.
6. Logo walls: grayscale, 5-8 logos, slow marquee or static; add only if real customers exist. Else use proof such as GitHub stars, "N designs created" live counter (RR does this).
7. Motion restraint: 200-400ms, ease-out-expo-ish `cubic-bezier(.16,1,.3,1)`, translateY 8-16px + opacity, once per element, no parallax on text. Big motion is reserved for ONE hero moment and the pinned showcase.
8. Interactive demos: Cursor/Raycast-style keyboard-driven mock (type a command, results animate), Resend code-tab-to-output, Supabase/Clerk live component toggles. Demos run off scripted state machines, not video, so they stay crisp and tiny.
9. Footer/closing: giant wordmark or one-line CTA, dense link columns, status + theme toggle (Vercel/Linear).
10. Performance: static HTML first, fonts self-hosted + `font-display: swap` + `size-adjust` fallback, hero visual as SVG/CSS or AVIF with reserved aspect-ratio, JS for demos lazy via IntersectionObserver, video as `<video muted playsinline preload="none" poster>` with webm+mp4, LCP element is the headline text (not an image). Targets: LCP < 1.5s, CLS 0, INP < 200ms, <120KB first-load JS for the marketing route.

## 4. Libraries and assets (verified 2026-12-05)
| Item | Version | License | Verdict |
|---|---|---|---|
| motion (motion/react) | 15.0.1 | MIT | Use for hero entrance, layout transitions, AnimatePresence in demos, `useScroll/useTransform` where CSS is awkward. Import `m` + `LazyMotion domAnimation` to keep ~5KB. (RR itself is on ^14.14.) |
| gsap | 3.15.1 | "Standard no charge" license (free incl. plugins like ScrollTrigger/SplitText since Webflow acquisition; not OSI, restricts competing no-code visual animation builders) | CAUTION: we are a design/creative suite and the clause forbidding tools that compete with Webflow-style visual animation builders may apply to a website builder module. Read https://gsap.com/standard-license before use; default to motion + CSS. |
| lenis | 1.3.30 | MIT | Optional. RR ships without it. Smooth-scroll hijack hurts pinned-scene feel and a11y; if used, `lerp .1`, disable on touch and reduced-motion, and feed `scroll` to the same `--p` engine. Recommend skip for v1. |
| @number-flow/react | 0.6.2 | MIT | Good digit roller if we do not hand-roll RR's RollingNumber (~60 lines CSS). |
| shiki | 4.6.0 | MIT | Static code/prompt snippets at build (RSC). |
| Icons | lucide-react 1.87 (ISC), @phosphor-icons/react 2.1.10 (MIT), @hugeicons/react 1.1.10 (MIT, free tier limited) | | Phosphor (thin/light weight) or Lucide; use at 16px in UI, never in colored circles. |
| Fonts | Geist + Geist Mono (OFL, `geist` 1.9.2), Inter / Instrument Sans / Instrument Serif / JetBrains Mono (OFL via @fontsource) | free commercial | Recommended: Geist (display+body) + Geist Mono; optional Instrument Serif italic as a single-word accent to echo RR. Satoshi / General Sans (Fontshare, ITF free license, commercial OK but self-host and check terms); IBM Plex (OFL). Use `next/font` for self-host + size-adjust. |
| magicui / aceternity / shadcn blocks | copy-paste, MIT | Tasteful: border-beam (subtle), number-ticker, marquee, dot-pattern, grid-pattern, animated-beam, text-reveal, blur-fade. Slop: meteors, sparkles, "spotlight" cards on every tile, aurora/gradient text, 3D globe, lamp effect, glowing buttons, particles. Rule: max 3 effects site-wide; each must demonstrate product behavior. |
| Backgrounds | CSS only | | Dot grid: `radial-gradient(rgb(0 0 0/.12) 1px, transparent 1px) 0 0/16px 16px` + radial mask fade. Line grid via `linear-gradient` 1px at 64px, mask to top. Grain: RR's SVG feTurbulence data-URI (zero bytes of image), opacity .04-.07, `mix-blend-mode` optional. No webgl noise. |
| Screenshots | | | Capture product from our own app at 2x, AVIF/WebP, device-less (no mockup frames), 1px hairline border + soft shadow, crop at an edge. Real editor, real content. |

## 5. Spec for OUR landing page

### 5.0 Foundation
- Stack: Next.js App Router, RSC by default; only `<Scene>`, demos, header scroll-spy, theme toggle are client islands. Tailwind v4 with `@theme` tokens. Scroll engine = port RR's `useScrollScenes` (single rAF listener, `--p` per `[data-scene]`, WeakMap write cache, `data-warm`, `content-visibility:auto`), ~150 lines; store only coarse steps in zustand.
- Tokens (monochrome, oklch): light bg `oklch(.985 0 0)` surface `oklch(1 0 0)` sunken `oklch(.96 0 0)` line `oklch(.9 0 0)` ink `oklch(.16 0 0)` ink-2 `oklch(.38 0 0)` ink-3 `oklch(.55 0 0)`; dark bg `oklch(.145 0 0)` surface `oklch(.18 0 0)` line `oklch(1 0 0/.09)` ink `oklch(.97 0 0)` ink-2 `oklch(.75 0 0)` ink-3 `oklch(.6 0 0)`. One signal accent used only for AI streaming edits and the active scene dot: a single hue (e.g. electric lime `oklch(.88 .2 130)` or a pure blue `oklch(.62 .2 255)`) - pick one, no gradients. Radius 8/12 (buttons 10), cards 16, 1px hairlines.
- Type: Geist 600/-0.04em display clamp(48px, 7vw, 112px) lh .95; section word (RR "Write.") `clamp(72px,10vw,176px)` weight 500 tracking -.05em with a signal-color period; body 16/1.55 ink-2; captions Geist Mono 12px `01 / Design`. Optional single italic Instrument Serif word per headline.
- Layout: max-w 1280 content, 1440 for pinned stages, gutter `clamp(18px,3vw,44px)`, vertical rhythm 12vh/16vh between non-pinned sections.
- Background: fixed dot-grid masked radial at top, grain overlay (RR snippet, `.05`), dark-mode cursor glow at 6% (RR's, desktop only). All aria-hidden, pointer-events none.
- Theme: system default + toggle in header corner (small, 2-state, 200ms crossfade; optional easter-egg spring like RR's cord, not required). `color-scheme` + `prefers-color-scheme` server-side via cookie to avoid flash.
- Reduced motion: `--p` forced to 1, pinned heights -> 100svh, no marquee, no ambient, demos show final frame.

### 5.1 Header (client, fixed, h-14)
Wordmark left; scene nav (Design, Slides, Docs, Sheets, Video, Sites, AI) from 1240px with 6px active dot, scroll-spy by `activeScene`; right: GitHub/Docs link, Sign in (text), primary CTA "Start for free". Bg transparent -> `bg/80` + hairline after 8px scroll (no backdrop blur on Firefox/touch, RR `blur-ok` pattern). Skip link first.

### 5.2 Hero (pinned 170vh mobile / 220vh desktop) - "AI edits, live, on your canvas"
Layout: left-aligned 2-line headline (<=8 words, one accent word), 1-line sub, CTA pair (filled "Start creating", ghost "Watch 90s demo"), under it a prompt input ("Describe what to make") that deep-links into the app with the prompt. Below/behind: the product preview cropped at viewport bottom.
Product-preview hero (the signature): `<MiniCanvas>` - a real DOM/SVG (not video) mock editor: left tool rail, center artboard with a poster layout (headline, image block, button), right properties panel, bottom AI bar. Scripted state machine driven by scene progress:
- p 0-.15: static, cursor idle (SSR HTML present: LCP = headline text, mock paints with it, no fade-in on load).
- p .15-.5: prompt types into AI bar via CSS `TypedText` (per-char `--f`); AI "cursor" (named label chip, Figma-style multiplayer cursor) glides to elements; layers appear in the panel one by one, artboard elements are edited with streaming visual diff (text swaps char-by-char, image block cross-fades, a selection box with 8 handles snaps around each edited node, signal-colored 1px outline for 600ms).
- p .5-.8: artboard morphs to Slides (same content reflows into 3 thumbnails in a filmstrip) - sets up the module story.
- p .8-1: UI slides out, headline of next scene arrives.
User interaction: artboard is draggable after first paint (pointer events on 2-3 nodes only, `touch-action: none`, `will-change: transform` on those nodes); a "Replay" mono button resets. Lazy hydrate the interactive layer on `requestIdleCallback`/first pointer.
Fallback video option: 8s loop recorded from the real editor, AV1/H.264, 1280x800, `<video muted loop playsinline preload="none" poster>` loaded when scene within 2 screens - use only if the mock proves costly. Prefer the DOM mock (crisp, themeable, a11y text exists).
Motion: headline lines enter once, translateY 12px + opacity 0->1, 500ms `cubic-bezier(.16,1,.3,1)`, stagger 70ms - but CSS `@starting-style` only for non-LCP parts (sub, CTAs, mock); the h1 itself is already painted. Preview rises 24px/600ms.
Perf: mock is ~25 DOM nodes + inline SVG, images `fetchpriority=low`. Reserve `aspect-ratio: 16/10`.

### 5.3 Proof strip (RSC)
Live counters in odometer style (designs created, AI edits applied, templates) with RR `RollingNumber` (digit columns, delay `i*150ms`, stagger 80ms, 2s, `cubic-bezier(.2,.8,.2,1)`, trigger when 40% visible, once). Show a metric only if >= threshold; else show a monochrome logo row (6 max, grayscale, static) or GitHub stars. No fake logos/testimonials. Hairline top/bottom, mono caption "Live, refreshed hourly".

### 5.4 Module showcase (pinned, ~330vh) - "One canvas. Six surfaces."
Layout: sticky 100svh stage; left column giant word that changes per module (Design. Slides. Docs. Sheets. Video. Sites.) with signal-color period, mono caption `02 / Slides`, one-sentence line; right the product artifact cropped; bottom a tab rail (RR's scene tabs) that smooth-scrolls to each module's `p` range (`TEMPLATE_AT`-style array). Segments of ~1/6 progress each; transitions by sliding clipped layers (not animating clip-path), 600ms `cubic-bezier(.77,0,.175,1)`.
Per-module artifact (all live mini-UIs, each shows ONE AI verb):
- Design: artboard, "make it brand-consistent" -> colors/fonts swap across 6 frames.
- Slides: topic typed -> 6 slide thumbnails stream in; one slide re-layouts when "shorter" is applied.
- Docs: paragraph rewrite with inline strikethrough/insert diff and Accept / Keep mine chips (direct echo of RR's Write scene).
- Sheets: cells fill, formula `=SUM()` types in, a bar chart grows via scaleY from baseline.
- Video: timeline with clips; playhead scrubs with p; AI "remove silences" snaps clips together (translateX), waveform SVG.
- Sites: split prompt/preview; section blocks assemble top-down; viewport toggle desktop->mobile resizes frame width with spring.
Mobile: no pin; stack as 6 sections with the same artifact, play once on enter (IntersectionObserver, threshold .4).
Perf: each module component `next/dynamic`, mounted only when `data-warm`; SVG/CSS only; max one animating module at a time.

### 5.5 AI section - "Agents that edit, you approve" (non-pinned, 1 viewport)
Two-column: left copy + 3 numbered statements (no cards); right a streaming-edit log: a list of numbered proposals (RR: "AI proposes, you decide") each with Accept/Reject, appearing at 400ms intervals with 8px rise as it enters view; hover on a proposal highlights its target in an adjacent mini-canvas (shared `data-target` ids, CSS `:has()`). Sentence case, mono timestamps.

### 5.6 Bento: "Everything around the canvas" (asymmetric 12-col, 5-6 cells, NOT 3 equal cards)
Cells (each with a live micro-demo, 1 headline + 1 line): Real-time collab (two named cursors drifting, CSS keyframes 8s), Brand kit (swatches that reflow a layout on hover), Templates (a horizontal sheet marquee, pause on hover, 60s linear, mask-edge fade), Export anywhere (format chips PDF/PPTX/MP4/PNG with a file-size odometer), Shortcuts (kbd grid, press-key highlights), Open API / self-host (code tab via shiki). Hover: border lightens `line -> line-2`, inner demo advances state; 200ms. Cell reveal: once, opacity+translateY 10px, 450ms, stagger 60ms by grid order. No icons in circles; small 16px Phosphor-thin only inline with labels.

### 5.7 Templates gallery
Full-bleed two-row marquee of real template thumbnails (webp 596x843 + 300w `-small` variants as RR does, generated at build with sharp; `sizes` attribute; `loading=lazy` below fold). Rows move opposite directions, 80s/100s linear, `animation-play-state` paused when offscreen (IntersectionObserver toggles a class) and on hover. Click opens the editor with that template. Heading in the big-word style "Start from something good."

### 5.8 Testimonials (only if real)
Single large quote at a time (serif/Geist 32-40px), name + role mono, crossfade 400ms every 8s, pause on hover/focus, arrows + dots keyboard accessible. If none exist, replace by "Built in the open" changelog strip (last 4 releases, mono dates) - truthful and on-brand.

### 5.9 Pricing teaser (optional) - single row of 3 plans as flat rows split by hairlines (RR's "flat lists, not boxes"), one filled CTA. Link to /pricing.

### 5.10 FAQ
8-9 questions in `<details>`/accordion, answers plain text identical to FAQPage JSON-LD (RR does this), height animate via `grid-template-rows: 0fr->1fr` 250ms, +/- as rotating CSS lines. Include: free tier, AI data handling/models, export formats, privacy/ownership, collaboration, self-host, mobile.

### 5.11 Closing CTA + Footer
Closing: repeat the hero promise at 8vw, same primary CTA text as header/hero (consistency), secondary "Talk to us". Footer: wordmark (oversized, `clamp(80px,18vw,300px)`, ink-3 at 40%, cropped at the page bottom, slow reveal translateY 20%->0 tied to `--dp` like RR's desk paint), 4 link columns, status dot, theme toggle, legal. Last line mono: version + license.

### 5.12 Motion cheat sheet
- Entrance (non-pinned): `opacity 0->1`, `translateY 12px->0`, 450-600ms, `cubic-bezier(.16,1,.3,1)`, once, IO threshold .2, stagger 60-80ms capped at 6 items.
- Hover: 120-200ms, color/border/translate-1px only. Buttons: pressed `scale(.98)`.
- Scrub: CSS `calc()` on `--p`; add a 0.7s transform transition (`var(--ease)`) on scrubbed layers to soften wheel steps (RR hero-fragment).
- Marquee: pure CSS translateX(-50%), duplicated children `aria-hidden`.
- Counters: odometer once, 2s.
- Theme change: 200ms color transition, none on `prefers-reduced-motion`.
- Never: scroll-jacking, cursor trails, parallax on body text, autoplaying audio, motion on LCP element.

### 5.13 Performance and a11y checklist
RSC for everything static; client islands < 40KB gz each, total first-load JS < 120KB gz; fonts via next/font (Geist variable woff2, 2 weights used, `adjustFontFallback`); hero h1 + sub in initial HTML, no load fade on it; every image has width/height or aspect-ratio (CLS 0); AVIF/WebP via next/image, `priority` only for the LCP-eligible asset (none if text); videos `preload="none"` + poster + IO; `content-visibility:auto` + `contain-intrinsic-size` on offscreen sections; no `filter:blur` or big `backdrop-filter` in scroll paths; passive scroll listener + rAF; pause all CSS animations offscreen; `prefers-reduced-motion` and `prefers-reduced-data` honored; one h1, landmarks, skip link, visible focus rings, full keyboard operability of tab rail/FAQ/carousels, sr-only full text for typed/animated text (RR `TypedText`), contrast >= 4.5:1 for ink-3 on bg (check `oklch(.55)` on `.985`: ~4.6:1 ok; dark `.6` on `.145` ok). Test: Lighthouse mobile >= 95, WebPageTest LCP < 1.5s on 4G Moto G, CLS 0.

### 5.14 Build order (suggested)
1) tokens + layout + header/footer + theme; 2) scroll engine + `<Scene>`; 3) hero + MiniCanvas; 4) module showcase (Docs and Design first, they reuse the diff UI); 5) proof/bento/templates/FAQ/closing; 6) polish pass: reduced motion, mobile, Lighthouse.

## 6. Open questions for owner
- "Look like RR": keep serif/warm/green skin or only the structure (this spec assumes structure, monochrome skin)?
- GSAP: the Standard License may conflict with a website-builder product; counsel check before adopting; spec avoids it.
- Real customer logos/testimonials/metrics available at launch?
- Pick the single signal color.
