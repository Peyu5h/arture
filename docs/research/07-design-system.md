# 07 - Design system spec (Tailwind v4 + OKLCH, light/dark, multi-theme)

Goal: sharp, mostly monochrome, dense-but-calm editor chrome (Onlook / Linear / Geist / Figma UI3 register). Hierarchy comes from hairlines, surface steps and type weight, not shadow, gradient or glow.
Status: research output; values are starting points. Re-verify contrast with `apca-w3` / axe once implemented (my APCA numbers were estimated, WCAG ratios computed from OKLCH).

---

## 1. Findings that drive the spec

### 1.1 Internal reference system (principles only; no brand assets, names or font files copied)
Read: `guidelines/{README,design-to-code,conventions,styling,visual-design,icon-sprite}.md`, `app/styles/variables/*.scss`, `components/_buttons.scss`.

| Principle | What they do | What we take |
|---|---|---|
| Neutral-led | 12-step *warm* neutral (0, 50..950), olive/sand tint, plus 6 hue ramps (50..900) used only for status/emphasis | Warm-tinted neutral option ("Citron"/"Paper"); hues only for status |
| Dark = reversed scale | Dark theme is the same ramps mirrored (`ocean-50 <-> 900`) so semantic names stay stable | Roles (`--bg`, `--fg`) map to steps per mode; components never branch on mode |
| One loud action | Primary = near-black fill (neutral-950), hover 800, active 700; secondary = outlined; tertiary = neutral-100 fill; ghost = transparent; destructive/warning = text+border tint. Brand yellow-lime is a *highlight*, not the primary button | Primary button is `--accent` (mono by default); `--highlight` is a separate role |
| Density | Body 14/20, small 12/18, dense 11/16, micro 10/16, h5 16/24, h4 20/28, h3 24/32; "do not invent sizes" | Same rhythm shifted one step down for the editor (13/20 body) |
| Spacing | 4px base, steps 1px, 2, 4, 8, 12, 16, 20, 24, 28, 32 (every 4) | Tailwind 4px grid + 2px half step |
| Radius | One base radius 4px (3/6 rare, 999 for pills) | Controls 4px, containers 6-8px; nothing above 12px except avatars/pills |
| Depth | Borders and surface contrast; shadows only on overlays (`0 5px 20px` low-alpha); inset 1px rings for borders (`inset 0 0 0 1px`); focus = 2px dark border/inset ring, no glow | Same: hairline first, overlay-only shadows, 2px focus ring |
| States | hover = one step darker fill, active = two steps, disabled = neutral-100 fill + neutral-500 text, status never colour-only (icon + text) | Alpha-overlay hover/active, explicit disabled tokens, status needs icon |
| Type | DM Sans UI + DM Mono for numbers (`tabular-nums`) + a licensed display serif for headings (trial font; not reusable) | Citron theme uses DM Sans/DM Mono (OFL); tabular numbers on all data |
| Motion | 150 / 200 / 300ms ease-in-out, one cubic-bezier | See section 8 |
| Other | Dense ops UI, no decorative gradients/glass/hero cards inside product; i18n-resilient (flexible widths, line-height tolerant of diacritics); 40px controls in web app | No gradients; we use 28px default controls because this is an editor, not a form app; never fixed widths on labels |

Divergences (deliberate): editor control heights 24/28/32 instead of 40; neutral scale in OKLCH; AI is *not* given a berry/purple colour (see 10).

### 1.2 External systems (verified this session)
- **Geist colours**: 10 scales x 10 steps (100..1000) + `gray-alpha`; 100 default bg, 200 hover bg, 300 active bg, 400 border, 500 hover border, 600 active border, 700 solid, 800 hover solid, 900 secondary text/icons, 1000 primary text. P3 on capable displays. Geist Sans/Mono: SIL OFL 1.1, 9 weights, Latin+Cyrillic, npm `geist` (`geist/font/sans`, `geist/font/mono`, vars `--font-geist-sans/-mono`), also `next/font/google`.
- **Radix Colors**: 12-step semantic scale: 1 app bg, 2 subtle bg, 3 element bg, 4 hovered element, 5 active/selected element, 6 subtle border/separator, 7 border + focus ring, 8 hovered border, 9 solid, 10 hovered solid, 11 low-contrast text, 12 high-contrast text. Gray pairing: mauve (purple hues), slate (blue), sage (green), olive (lime), sand (yellow/amber/orange); plain `gray` is the safe neutral. Alpha scales exist for overlays on arbitrary surfaces. **We adopt the 12-step contract.**
- **Linear redesign**: theme generated in LCH from 3 inputs (base, accent, contrast) instead of 98 variables; Inter Display for headings, Inter for body; less chrome colour, *higher* text/icon contrast; reduced noise in sidebar/tabs/headers. **We adopt: few inputs per theme (neutral hue/chroma + accent), contrast knob.**
- **shadcn v4**: raw vars in `:root` / `.dark`, mapped with `@theme inline { --color-x: var(--x) }`; OKLCH values; `data-slot` on primitives; `size-*` over `w-* h-*`; `tw-animate-css` replaces `tailwindcss-animate`; `sonner` replaces toast; chart vars used as `var(--chart-1)` (no hsl wrapper).
- **Onlook (current repo, apps/studio theme)**: Inter Variable + JetBrains Mono Variable (self-hosted via fontsource), **base 13px**, sm 12, xs 10; headings all weight 500; radius 2 / 4 (element) / 8 (container) / 12 (page); dark ground `#000`, cards `#1f1f1f`, borders `#494949`; text `#fff` / `#acacac` / disabled `#606060`; shadows low `0 2px 5px /.1`, med `0 4px 10px /.5`, high `0 8px 20px /.5`; durations fast 125ms, medium 300ms, slow 700ms; border width 0.5px option; layer order `reset < base < theme < app`; fonts self-hosted for strict CSP. Takeaways: 13px body, 4px element radius, 500-only headings.
- **tweakcn**: visual editor that emits shadcn-compatible `:root`/`.dark` + `@theme inline` blocks; useful for *authoring* presets, but export is not the source of truth (ours is generated from the 12-step contract).

---

## 2. Token architecture

Three layers, one direction of dependency:

1. **Primitives** (per theme+mode): `--n-1..--n-12` neutral, `--a-1..--a-12` alpha overlay (black in light, white in dark), plus status ramps.
2. **Semantic roles** (written once, mode-agnostic): `--bg`, `--fg`, `--border`, ...
3. **Tailwind mapping** (`@theme inline`): `--color-bg: var(--bg)` so `bg-bg`, `text-fg`, `border-border`, `ring-ring` utilities exist. shadcn names (`--background`, `--foreground`, `--card`, `--popover`, `--primary`, `--muted`, `--accent`, `--destructive`, `--input`, `--ring`, `--sidebar-*`) are aliased to our roles so stock shadcn components keep working.

Switching: **mode** = `.dark` class on `<html>` (next-themes, `attribute="class"`, `defaultTheme="system"`, `disableTransitionOnChange`). **Theme** = `data-theme="paper"` on `<html>`, persisted in a cookie and set server-side in `layout.tsx` to avoid flash. `color-scheme` set per mode so native scrollbars/inputs follow.
`@custom-variant dark (&:is(.dark, .dark *));`

### 2.1 Neutral ramp definition (all themes)
Lightness is shared; only chroma/hue differ per theme (step 9/10 chroma x1.1).

| theme/mode | L for steps 1-12 | C / hue |
|---|---|---|
| graphite light | 0.995 0.980 0.962 0.944 0.926 0.905 0.873 0.815 0.600 0.560 0.490 0.220 | 0.004 / 265 |
| graphite dark | 0.145 0.175 0.212 0.242 0.272 0.308 0.358 0.440 0.560 0.610 0.770 0.965 | 0.004 / 265 |
| paper light | 0.995 0.980 0.962 0.944 0.926 0.905 0.873 0.815 0.600 0.560 0.490 0.220 | 0.011 / 85 |
| paper dark | 0.145 0.175 0.212 0.242 0.272 0.308 0.358 0.440 0.560 0.610 0.770 0.965 | 0.010 / 80 |
| ink light | 0.995 0.980 0.962 0.944 0.926 0.905 0.873 0.815 0.600 0.560 0.490 0.220 | 0.004 / 265 |
| ink dark | 0.000 0.140 0.185 0.220 0.255 0.290 0.340 0.420 0.560 0.610 0.770 0.970 | 0.000 / 0 |
| slate light | 0.995 0.980 0.962 0.944 0.926 0.905 0.873 0.815 0.600 0.560 0.490 0.220 | 0.016 / 250 |
| slate dark | 0.145 0.175 0.212 0.242 0.272 0.308 0.358 0.440 0.560 0.610 0.770 0.965 | 0.018 / 250 |
| cobalt light | 0.995 0.980 0.962 0.944 0.926 0.905 0.873 0.815 0.600 0.560 0.490 0.220 | 0.004 / 265 |
| cobalt dark | 0.145 0.175 0.212 0.242 0.272 0.308 0.358 0.440 0.560 0.610 0.770 0.965 | 0.006 / 265 |
| citron light | 0.995 0.980 0.962 0.944 0.926 0.905 0.873 0.815 0.600 0.560 0.490 0.220 | 0.012 / 95 |
| citron dark | 0.145 0.175 0.212 0.242 0.272 0.308 0.358 0.440 0.560 0.610 0.770 0.965 | 0.011 / 90 |

Measured (WCAG 2): step 11 on step 1 = 6.2 light / 9.5 dark; step 11 on step 3 = 5.6 / 8.5; step 12 on step 2 = 16 / 17; step 9 on step 1 = 3.9 / 4.25 (OK for icons, placeholder, non-text >=3:1; not for body text); step 7 border on step 1 = 1.45 / 1.8 (decorative hairlines, intentionally below 3:1; interactive control edges use step 8-9, see 7).

Step roles (Radix contract): 1 app bg, 2 subtle bg, 3 element, 4 hover, 5 active/selected, 6 hairline, 7 border/strong, 8 hover border, 9 solid/subtle icon, 10 hover solid, 11 muted text, 12 text.

---

## 3. Base CSS (copy-ready): `src/styles/tokens.css`

```css
@import "tailwindcss";
@import "tw-animate-css";

@custom-variant dark (&:is(.dark, .dark *));

/* ---------- 3.1 static tokens (generate real CSS vars) ---------- */
@theme {
  /* fonts (next/font injects --font-geist-sans / --font-geist-mono) */
  --font-sans: var(--font-geist-sans), ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: var(--font-geist-mono), ui-monospace, "SF Mono", Menlo, monospace;
  --font-display: var(--font-sans);

  /* type scale: app-native (overrides Tailwind defaults so stock shadcn goes dense) */
  --text-2xs: 0.6875rem;  --text-2xs--line-height: 1rem;      /* 11/16 captions, kbd, tabs */
  --text-xs:  0.75rem;    --text-xs--line-height: 1rem;       /* 12/16 labels, panel controls */
  --text-sm:  0.8125rem;  --text-sm--line-height: 1.25rem;    /* 13/20 BODY (editor default) */
  --text-base:0.875rem;   --text-base--line-height: 1.25rem;  /* 14/20 dialogs, docs/sheets content */
  --text-lg:  1rem;       --text-lg--line-height: 1.5rem;     /* 16/24 lead */
  --text-xl:  1.25rem;    --text-xl--line-height: 1.75rem;    /* 20/28 panel/page title */
  --text-2xl: 1.5rem;     --text-2xl--line-height: 2rem;      --text-2xl--letter-spacing: -0.015em;
  --text-3xl: 2rem;       --text-3xl--line-height: 2.25rem;   --text-3xl--letter-spacing: -0.02em;
  --text-4xl: 2.5rem;     --text-4xl--line-height: 2.75rem;   --text-4xl--letter-spacing: -0.03em;  /* marketing */
  --text-5xl: 3.5rem;     --text-5xl--line-height: 3.625rem;  --text-5xl--letter-spacing: -0.035em;
  --text-6xl: 4.5rem;     --text-6xl--line-height: 4.5rem;    --text-6xl--letter-spacing: -0.04em;

  --font-weight-normal: 400;
  --font-weight-medium: 500;
  --font-weight-semibold: 600;     /* no 700 inside the app */

  /* spacing: 4px grid; add 2px half-step as spacing-0.5 (default in Tailwind) */
  --spacing: 0.25rem;
  --size-ctl-xs: 1.5rem;   /* 24 */
  --size-ctl-sm: 1.75rem;  /* 28 default in editor */
  --size-ctl-md: 2rem;     /* 32 */
  --size-ctl-lg: 2.5rem;   /* 40 forms/marketing */
  --size-row: 1.75rem;     /* 28 list/tree row */
  --size-row-dense: 1.5rem;/* 24 layers panel */
  --size-rail: 3rem;       /* 48 icon rail */
  --size-bar: 2.5rem;      /* 40 top bar / toolbar */
  --size-status: 1.5rem;   /* 24 status bar */
  --size-panel-left: 15rem;/* 240 */
  --size-panel-right: 17.5rem; /* 280 */

  /* radius */
  --radius-xs: 2px;   /* checkbox, kbd, tiny chips */
  --radius-sm: 4px;   /* controls: buttons, inputs, tabs, menu items */
  --radius-md: 6px;   /* menus, popovers, tooltips, cards in panels */
  --radius-lg: 8px;   /* dialogs, floating toolbars, command palette */
  --radius-xl: 12px;  /* marketing cards only */
  --radius-full: 9999px;

  /* shadows (light values; dark overridden in .dark below) */
  --shadow-xs: 0 1px 0 0 oklch(0 0 0 / 0.04);
  --shadow-sm: 0 1px 2px 0 oklch(0 0 0 / 0.06);
  --shadow-md: 0 0 0 1px oklch(0 0 0 / 0.07), 0 4px 12px -2px oklch(0 0 0 / 0.08), 0 2px 4px -2px oklch(0 0 0 / 0.06);  /* menus, popovers, tooltips */
  --shadow-lg: 0 0 0 1px oklch(0 0 0 / 0.07), 0 12px 32px -6px oklch(0 0 0 / 0.14), 0 4px 8px -4px oklch(0 0 0 / 0.08); /* dialogs, command palette */
  --shadow-float: 0 0 0 1px oklch(0 0 0 / 0.07), 0 2px 8px oklch(0 0 0 / 0.08); /* floating canvas toolbar */

  /* motion */
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in: cubic-bezier(0.4, 0, 1, 1);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
  --duration-instant: 80ms;   /* press, toggle feedback */
  --duration-fast: 120ms;     /* hover, color, popover exit */
  --duration-base: 180ms;     /* popover/tooltip enter, tabs, accordion */
  --duration-slow: 260ms;     /* panel slide, dialog */
  --duration-slower: 400ms;   /* page / marketing */

  /* z */
  --z-canvas: 0; --z-panel: 10; --z-float: 20; --z-menu: 50; --z-dialog: 60; --z-toast: 70; --z-tooltip: 80;
}

/* ---------- 3.2 semantic roles (once; mode-agnostic) ---------- */
:root {
  color-scheme: light;
  --bg: var(--n-1);
  --bg-subtle: var(--n-2);
  --surface: var(--n-1);              /* panels, sidebars */
  --surface-raised: var(--white);     /* menus, popovers, dialogs */
  --surface-hover: var(--a-3);
  --surface-active: var(--a-4);
  --surface-selected: var(--a-5);
  --border: var(--n-6);               /* hairline between panels/rows */
  --border-strong: var(--n-7);        /* card/input edges */
  --border-control: var(--n-8);       /* interactive control edge (>= 1.9:1 light / adequate with fill) */
  --fg: var(--n-12);
  --fg-muted: var(--n-11);
  --fg-subtle: color-mix(in oklch, var(--n-9) 45%, var(--n-11)); /* captions, meta, placeholder, icons; 4.5:1 so small text reads (was n-9, changed 2026-12-13) */
  --fg-disabled: var(--n-8);
  --canvas-bg: var(--n-3);
  --canvas-grid: var(--a-4);
  --canvas-page: var(--white);        /* artboard / slide / doc page */
  --overlay: oklch(0 0 0 / 0.40);
  --focus-ring: var(--ring);

  /* status: light */
  --danger: oklch(0.55 0.21 27);       --danger-fg: oklch(0.99 0 0);
  --danger-subtle: oklch(0.965 0.02 25); --danger-border: oklch(0.86 0.07 25); --danger-text: oklch(0.50 0.19 27);
  --warning: oklch(0.80 0.16 80);      --warning-fg: oklch(0.22 0.04 70);
  --warning-subtle: oklch(0.97 0.04 90); --warning-border: oklch(0.87 0.10 85); --warning-text: oklch(0.50 0.11 70);
  --success: oklch(0.58 0.15 150);     --success-fg: oklch(0.99 0 0);
  --success-subtle: oklch(0.97 0.03 150); --success-border: oklch(0.86 0.08 150); --success-text: oklch(0.46 0.13 150);

  /* alpha overlay ramp, black-based in light */
  --a-1: oklch(0 0 0 / 0.015); --a-2: oklch(0 0 0 / 0.03);  --a-3: oklch(0 0 0 / 0.05);
  --a-4: oklch(0 0 0 / 0.075); --a-5: oklch(0 0 0 / 0.10);  --a-6: oklch(0 0 0 / 0.13);
  --a-7: oklch(0 0 0 / 0.18);  --a-8: oklch(0 0 0 / 0.27);  --a-9: oklch(0 0 0 / 0.45);
  --a-10: oklch(0 0 0 / 0.52); --a-11: oklch(0 0 0 / 0.62); --a-12: oklch(0 0 0 / 0.88);
}

.dark {
  color-scheme: dark;
  --surface: var(--n-2);
  --surface-raised: var(--n-3);
  --canvas-bg: var(--n-1);
  --canvas-page: oklch(0.99 0 0);     /* pages stay light unless the document is dark */
  --overlay: oklch(0 0 0 / 0.60);
  --white: oklch(1 0 0);

  --danger: oklch(0.64 0.21 25);       --danger-fg: oklch(0.99 0 0);
  --danger-subtle: oklch(0.25 0.06 25); --danger-border: oklch(0.40 0.10 25); --danger-text: oklch(0.78 0.13 25);
  --warning: oklch(0.82 0.15 85);      --warning-fg: oklch(0.22 0.04 70);
  --warning-subtle: oklch(0.26 0.05 80); --warning-border: oklch(0.42 0.08 80); --warning-text: oklch(0.84 0.13 85);
  --success: oklch(0.70 0.17 150);     --success-fg: oklch(0.18 0.04 150);
  --success-subtle: oklch(0.25 0.05 150); --success-border: oklch(0.40 0.09 150); --success-text: oklch(0.80 0.15 150);

  --a-1: oklch(1 0 0 / 0.02);  --a-2: oklch(1 0 0 / 0.035); --a-3: oklch(1 0 0 / 0.06);
  --a-4: oklch(1 0 0 / 0.09);  --a-5: oklch(1 0 0 / 0.12);  --a-6: oklch(1 0 0 / 0.16);
  --a-7: oklch(1 0 0 / 0.22);  --a-8: oklch(1 0 0 / 0.32);  --a-9: oklch(1 0 0 / 0.50);
  --a-10: oklch(1 0 0 / 0.58); --a-11: oklch(1 0 0 / 0.72); --a-12: oklch(1 0 0 / 0.93);

  /* dark: depth from hairline + 1px top highlight, shadows are deeper but quieter */
  --shadow-md: 0 0 0 1px oklch(1 0 0 / 0.08), 0 8px 20px -4px oklch(0 0 0 / 0.55);
  --shadow-lg: 0 0 0 1px oklch(1 0 0 / 0.09), 0 16px 40px -8px oklch(0 0 0 / 0.65), inset 0 1px 0 oklch(1 0 0 / 0.04);
  --shadow-float: 0 0 0 1px oklch(1 0 0 / 0.08), 0 4px 12px oklch(0 0 0 / 0.5);
}

/* --border-control in dark needs a lighter step: */
.dark { --border-control: var(--n-8); --border: var(--n-6); --border-strong: var(--n-7); }

/* ---------- 3.3 Tailwind mapping ---------- */
@theme inline {
  --color-bg: var(--bg);
  --color-bg-subtle: var(--bg-subtle);
  --color-surface: var(--surface);
  --color-surface-raised: var(--surface-raised);
  --color-surface-hover: var(--surface-hover);
  --color-surface-active: var(--surface-active);
  --color-surface-selected: var(--surface-selected);
  --color-border: var(--border);
  --color-border-strong: var(--border-strong);
  --color-border-control: var(--border-control);
  --color-fg: var(--fg);
  --color-fg-muted: var(--fg-muted);
  --color-fg-subtle: var(--fg-subtle);
  --color-fg-disabled: var(--fg-disabled);
  --color-accent: var(--accent);
  --color-accent-hover: var(--accent-hover);
  --color-accent-fg: var(--accent-fg);
  --color-highlight: var(--highlight);
  --color-highlight-fg: var(--highlight-fg);
  --color-ring: var(--ring);
  --color-selection: var(--selection);
  --color-link: var(--link);
  --color-canvas: var(--canvas-bg);
  --color-canvas-grid: var(--canvas-grid);
  --color-canvas-page: var(--canvas-page);
  --color-overlay: var(--overlay);
  --color-danger: var(--danger);   --color-danger-fg: var(--danger-fg);
  --color-danger-subtle: var(--danger-subtle); --color-danger-border: var(--danger-border); --color-danger-text: var(--danger-text);
  --color-warning: var(--warning); --color-warning-fg: var(--warning-fg);
  --color-warning-subtle: var(--warning-subtle); --color-warning-border: var(--warning-border); --color-warning-text: var(--warning-text);
  --color-success: var(--success); --color-success-fg: var(--success-fg);
  --color-success-subtle: var(--success-subtle); --color-success-border: var(--success-border); --color-success-text: var(--success-text);
  /* raw ramps for rare direct use: bg-n-3, bg-a-4 */
  --color-n-1: var(--n-1); --color-n-2: var(--n-2); --color-n-3: var(--n-3); --color-n-4: var(--n-4);
  --color-n-5: var(--n-5); --color-n-6: var(--n-6); --color-n-7: var(--n-7); --color-n-8: var(--n-8);
  --color-n-9: var(--n-9); --color-n-10: var(--n-10); --color-n-11: var(--n-11); --color-n-12: var(--n-12);
  --color-a-3: var(--a-3); --color-a-4: var(--a-4); --color-a-5: var(--a-5);

  /* shadcn aliases (stock components work unchanged) */
  --color-background: var(--bg);        --color-foreground: var(--fg);
  --color-card: var(--surface);         --color-card-foreground: var(--fg);
  --color-popover: var(--surface-raised); --color-popover-foreground: var(--fg);
  --color-primary: var(--accent);       --color-primary-foreground: var(--accent-fg);
  --color-secondary: var(--surface-hover); --color-secondary-foreground: var(--fg);
  --color-muted: var(--bg-subtle);      --color-muted-foreground: var(--fg-muted);
  --color-destructive: var(--danger);   --color-destructive-foreground: var(--danger-fg);
  --color-input: var(--border-strong);
  --color-sidebar: var(--surface);      --color-sidebar-foreground: var(--fg);
  --color-sidebar-accent: var(--surface-selected); --color-sidebar-accent-foreground: var(--fg);
  --color-sidebar-border: var(--border); --color-sidebar-ring: var(--ring);
  --radius-ctl: var(--radius-sm);
}

/* ---------- 3.4 base layer ---------- */
@layer base {
  * { border-color: var(--border); outline-color: var(--ring); }
  html { font-family: var(--font-sans); font-size: 16px; -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }
  body { background: var(--bg); color: var(--fg); font-size: var(--text-sm); line-height: 1.25rem; font-feature-settings: "calt", "kern"; }
  ::selection { background: color-mix(in oklch, var(--selection) 28%, transparent); }
  :focus-visible { outline: 2px solid var(--ring); outline-offset: 1px; }
  :focus:not(:focus-visible) { outline: none; }
  .tabular, [data-tabular] { font-variant-numeric: tabular-nums; }
  code, kbd, pre, samp { font-family: var(--font-mono); font-feature-settings: "calt" 0; }
  button { cursor: default; }                         /* app chrome: default cursor; links/pointer only for hyperlinks */
}
@media (prefers-reduced-motion: reduce) {
  *, ::before, ::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}
@media (prefers-contrast: more) {
  :root { --border: var(--n-8); --border-strong: var(--n-10); --fg-muted: var(--n-12); --fg-subtle: var(--n-11); }
}
@media (forced-colors: active) { :focus-visible { outline: 2px solid Highlight; } }
```

---

## 4. Theme presets (`src/styles/themes.css`)

Each preset overrides only: `--n-1..12`, `--accent*`, `--highlight*`, `--ring`, `--selection`, `--link` (Citron additionally swaps fonts and radius). Default (no attribute) = Graphite. Light roles above are defined in `:root`, dark in `.dark`; theme blocks win by specificity (`:root[data-theme]` 0,2,0 vs `:root` 0,1,0). Place after tokens.css. `--white` is defined in light blocks and in `.dark`; Ink dark inherits it.

Summary:
| Theme | Intent | Neutral tint (C/h) | Accent | Notes |
|---|---|---|---|---|
| graphite | default, Vercel/Linear-like | 0.004 / 265 | none (accent = n-12 near-black/white) | focus ring is the only blue |
| paper | warm editorial light, soft dark | 0.011 / 85 | mono | highlight = warm cream |
| ink | OLED-black dark | 0 / 0 (dark) | mono | `n-1` = true black; panels step up 0.14 / 0.185 |
| slate | cool technical | 0.016-0.018 / 250 | mono slate | highlight = pale slate |
| cobalt | accent-tinted | 0.004-0.006 / 265 | oklch 0.55-0.60 0.20 259 (blue, not violet) | only theme with chromatic primary buttons |
| citron | derived from the internal system principles | 0.011-0.012 / 90-95 (warm olive-sand) | near-black primary, lime `--highlight` (oklch 0.95 0.16 112 light / 0.93 0.19 112 dark) | DM Sans + DM Mono, 4px radius, lime used for selected state, tags, "new"; primary becomes lime in dark |

```css
/* ---- Graphite (default, monochrome) ---- */

:root,
:root[data-theme="graphite"] {
  --n-1: oklch(0.995 0.004 265);
  --n-2: oklch(0.980 0.004 265);
  --n-3: oklch(0.962 0.004 265);
  --n-4: oklch(0.944 0.004 265);
  --n-5: oklch(0.926 0.004 265);
  --n-6: oklch(0.905 0.004 265);
  --n-7: oklch(0.873 0.004 265);
  --n-8: oklch(0.815 0.004 265);
  --n-9: oklch(0.600 0.004 265);
  --n-10: oklch(0.560 0.004 265);
  --n-11: oklch(0.490 0.004 265);
  --n-12: oklch(0.220 0.004 265);
  --white: oklch(1 0 0);
  --accent: var(--n-12);
  --accent-hover: var(--n-11);
  --accent-fg: var(--n-1);
  --highlight: var(--a-4);
  --highlight-fg: var(--n-12);
  --ring: oklch(0.60 0.17 255);
  --selection: oklch(0.62 0.17 255);
  --link: oklch(0.52 0.19 255);
}

.dark,
:root[data-theme="graphite"].dark {
  --n-1: oklch(0.145 0.004 265);
  --n-2: oklch(0.175 0.004 265);
  --n-3: oklch(0.212 0.004 265);
  --n-4: oklch(0.242 0.004 265);
  --n-5: oklch(0.272 0.004 265);
  --n-6: oklch(0.308 0.004 265);
  --n-7: oklch(0.358 0.004 265);
  --n-8: oklch(0.440 0.004 265);
  --n-9: oklch(0.560 0.004 265);
  --n-10: oklch(0.610 0.004 265);
  --n-11: oklch(0.770 0.004 265);
  --n-12: oklch(0.965 0.004 265);
  --accent: var(--n-12);
  --accent-hover: var(--n-11);
  --accent-fg: var(--n-1);
  --highlight: var(--a-4);
  --highlight-fg: var(--n-12);
  --ring: oklch(0.70 0.15 255);
  --selection: oklch(0.68 0.16 255);
  --link: oklch(0.76 0.13 255);
}

/* ---- Paper (warm light) ---- */

:root[data-theme="paper"] {
  --n-1: oklch(0.995 0.011 85);
  --n-2: oklch(0.980 0.011 85);
  --n-3: oklch(0.962 0.011 85);
  --n-4: oklch(0.944 0.011 85);
  --n-5: oklch(0.926 0.011 85);
  --n-6: oklch(0.905 0.011 85);
  --n-7: oklch(0.873 0.011 85);
  --n-8: oklch(0.815 0.011 85);
  --n-9: oklch(0.600 0.012 85);
  --n-10: oklch(0.560 0.012 85);
  --n-11: oklch(0.490 0.011 85);
  --n-12: oklch(0.220 0.011 85);
  --white: oklch(1 0 0);
  --accent: var(--n-12);
  --accent-hover: var(--n-11);
  --accent-fg: var(--n-1);
  --highlight: oklch(0.93 0.05 85);
  --highlight-fg: var(--n-12);
  --ring: oklch(0.58 0.15 255);
  --selection: oklch(0.60 0.16 255);
  --link: oklch(0.50 0.17 255);
}

:root[data-theme="paper"].dark {
  --n-1: oklch(0.145 0.010 80);
  --n-2: oklch(0.175 0.010 80);
  --n-3: oklch(0.212 0.010 80);
  --n-4: oklch(0.242 0.010 80);
  --n-5: oklch(0.272 0.010 80);
  --n-6: oklch(0.308 0.010 80);
  --n-7: oklch(0.358 0.010 80);
  --n-8: oklch(0.440 0.010 80);
  --n-9: oklch(0.560 0.011 80);
  --n-10: oklch(0.610 0.011 80);
  --n-11: oklch(0.770 0.010 80);
  --n-12: oklch(0.965 0.010 80);
  --accent: var(--n-12);
  --accent-hover: var(--n-11);
  --accent-fg: var(--n-1);
  --highlight: oklch(0.30 0.04 85);
  --highlight-fg: var(--n-12);
  --ring: oklch(0.72 0.13 255);
  --selection: oklch(0.68 0.15 255);
  --link: oklch(0.78 0.12 255);
}

/* ---- Ink (pure black dark; light mode falls back to Graphite) ---- */

:root[data-theme="ink"].dark {
  --n-1: oklch(0.000 0 0);
  --n-2: oklch(0.140 0 0);
  --n-3: oklch(0.185 0 0);
  --n-4: oklch(0.220 0 0);
  --n-5: oklch(0.255 0 0);
  --n-6: oklch(0.290 0 0);
  --n-7: oklch(0.340 0 0);
  --n-8: oklch(0.420 0 0);
  --n-9: oklch(0.560 0 0);
  --n-10: oklch(0.610 0 0);
  --n-11: oklch(0.770 0 0);
  --n-12: oklch(0.970 0 0);
  --accent: var(--n-12);
  --accent-hover: var(--n-11);
  --accent-fg: var(--n-1);
  --highlight: var(--a-4);
  --highlight-fg: var(--n-12);
  --ring: oklch(0.74 0.14 255);
  --selection: oklch(0.70 0.16 255);
  --link: oklch(0.78 0.12 255);
}

/* ink + light: no override, inherits Graphite light */

/* ---- Slate (cool) ---- */

:root[data-theme="slate"] {
  --n-1: oklch(0.995 0.016 250);
  --n-2: oklch(0.980 0.016 250);
  --n-3: oklch(0.962 0.016 250);
  --n-4: oklch(0.944 0.016 250);
  --n-5: oklch(0.926 0.016 250);
  --n-6: oklch(0.905 0.016 250);
  --n-7: oklch(0.873 0.016 250);
  --n-8: oklch(0.815 0.016 250);
  --n-9: oklch(0.600 0.018 250);
  --n-10: oklch(0.560 0.018 250);
  --n-11: oklch(0.490 0.016 250);
  --n-12: oklch(0.220 0.016 250);
  --white: oklch(1 0 0);
  --accent: var(--n-12);
  --accent-hover: var(--n-11);
  --accent-fg: var(--n-1);
  --highlight: oklch(0.93 0.03 250);
  --highlight-fg: var(--n-12);
  --ring: oklch(0.58 0.16 250);
  --selection: oklch(0.60 0.16 250);
  --link: oklch(0.50 0.17 250);
}

:root[data-theme="slate"].dark {
  --n-1: oklch(0.145 0.018 250);
  --n-2: oklch(0.175 0.018 250);
  --n-3: oklch(0.212 0.018 250);
  --n-4: oklch(0.242 0.018 250);
  --n-5: oklch(0.272 0.018 250);
  --n-6: oklch(0.308 0.018 250);
  --n-7: oklch(0.358 0.018 250);
  --n-8: oklch(0.440 0.018 250);
  --n-9: oklch(0.560 0.020 250);
  --n-10: oklch(0.610 0.020 250);
  --n-11: oklch(0.770 0.018 250);
  --n-12: oklch(0.965 0.018 250);
  --accent: var(--n-12);
  --accent-hover: var(--n-11);
  --accent-fg: var(--n-1);
  --highlight: oklch(0.30 0.04 250);
  --highlight-fg: var(--n-12);
  --ring: oklch(0.72 0.13 250);
  --selection: oklch(0.68 0.15 250);
  --link: oklch(0.78 0.11 250);
}

/* ---- Cobalt (accent-tinted) ---- */

:root[data-theme="cobalt"] {
  --n-1: oklch(0.995 0.004 265);
  --n-2: oklch(0.980 0.004 265);
  --n-3: oklch(0.962 0.004 265);
  --n-4: oklch(0.944 0.004 265);
  --n-5: oklch(0.926 0.004 265);
  --n-6: oklch(0.905 0.004 265);
  --n-7: oklch(0.873 0.004 265);
  --n-8: oklch(0.815 0.004 265);
  --n-9: oklch(0.600 0.004 265);
  --n-10: oklch(0.560 0.004 265);
  --n-11: oklch(0.490 0.004 265);
  --n-12: oklch(0.220 0.004 265);
  --white: oklch(1 0 0);
  --accent: oklch(0.55 0.20 259);
  --accent-hover: oklch(0.50 0.20 259);
  --accent-fg: oklch(0.99 0 0);
  --highlight: oklch(0.95 0.03 259);
  --highlight-fg: oklch(0.40 0.16 259);
  --ring: oklch(0.55 0.20 259);
  --selection: oklch(0.58 0.19 259);
  --link: oklch(0.50 0.20 259);
}

:root[data-theme="cobalt"].dark {
  --n-1: oklch(0.145 0.006 265);
  --n-2: oklch(0.175 0.006 265);
  --n-3: oklch(0.212 0.006 265);
  --n-4: oklch(0.242 0.006 265);
  --n-5: oklch(0.272 0.006 265);
  --n-6: oklch(0.308 0.006 265);
  --n-7: oklch(0.358 0.006 265);
  --n-8: oklch(0.440 0.006 265);
  --n-9: oklch(0.560 0.007 265);
  --n-10: oklch(0.610 0.007 265);
  --n-11: oklch(0.770 0.006 265);
  --n-12: oklch(0.965 0.006 265);
  --accent: oklch(0.60 0.20 259);
  --accent-hover: oklch(0.66 0.19 259);
  --accent-fg: oklch(0.99 0 0);
  --highlight: oklch(0.28 0.07 259);
  --highlight-fg: oklch(0.82 0.10 259);
  --ring: oklch(0.68 0.17 259);
  --selection: oklch(0.66 0.18 259);
  --link: oklch(0.76 0.13 259);
}

/* ---- Citron (derived from the internal style-guide principles) ---- */

:root[data-theme="citron"] {
  --n-1: oklch(0.995 0.012 95);
  --n-2: oklch(0.980 0.012 95);
  --n-3: oklch(0.962 0.012 95);
  --n-4: oklch(0.944 0.012 95);
  --n-5: oklch(0.926 0.012 95);
  --n-6: oklch(0.905 0.012 95);
  --n-7: oklch(0.873 0.012 95);
  --n-8: oklch(0.815 0.012 95);
  --n-9: oklch(0.600 0.013 95);
  --n-10: oklch(0.560 0.013 95);
  --n-11: oklch(0.490 0.012 95);
  --n-12: oklch(0.220 0.012 95);
  --white: oklch(1 0 0);
  --accent: var(--n-12);
  --accent-hover: var(--n-11);
  --accent-fg: var(--n-1);
  --highlight: oklch(0.95 0.16 112);
  --highlight-fg: var(--n-12);
  --ring: oklch(0.42 0.10 112);
  --selection: oklch(0.62 0.17 255);
  --link: oklch(0.45 0.11 112);
}

:root[data-theme="citron"].dark {
  --n-1: oklch(0.145 0.011 90);
  --n-2: oklch(0.175 0.011 90);
  --n-3: oklch(0.212 0.011 90);
  --n-4: oklch(0.242 0.011 90);
  --n-5: oklch(0.272 0.011 90);
  --n-6: oklch(0.308 0.011 90);
  --n-7: oklch(0.358 0.011 90);
  --n-8: oklch(0.440 0.011 90);
  --n-9: oklch(0.560 0.012 90);
  --n-10: oklch(0.610 0.012 90);
  --n-11: oklch(0.770 0.011 90);
  --n-12: oklch(0.965 0.011 90);
  --accent: oklch(0.93 0.19 112);
  --accent-hover: oklch(0.88 0.18 112);
  --accent-fg: oklch(0.22 0.04 112);
  --highlight: oklch(0.30 0.06 112);
  --highlight-fg: oklch(0.93 0.19 112);
  --ring: oklch(0.93 0.19 112);
  --selection: oklch(0.68 0.16 255);
  --link: oklch(0.90 0.15 112);
}

:root[data-theme="citron"] {
  --font-sans: var(--font-dm-sans), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-dm-mono), ui-monospace, monospace;
  --radius-ctl: 4px; /* reference base radius 4px: keep it, never exceed 8px */
}
```

Usage notes:
- Lime is never a text colour on light (contrast ~1.2:1). In Citron light, selected rows use `bg-highlight text-highlight-fg`; links use olive `--link`. In dark, lime text on `n-1` is 14:1.
- Ink light mode: show Graphite light (the picker should show Ink as dark-only, or force `.dark` when selected).
- All themes should be generated by a script from (hue, chroma, accent) + the shared L ramp, then committed; do not hand-edit. Add a Vitest that asserts contrast thresholds in section 9 for every theme x mode.

---

## 5. Typography

| Role | Pick | Why / licence |
|---|---|---|
| UI sans | **Geist Sans** (variable, 100-900) | OFL 1.1, free for commercial/self-host, great at 11-14px, tabular figures, `next/font` ready, matches Vercel register |
| Display | Geist Sans too, with tighter tracking (no second family) | One family = fewer bytes, no rendering mismatch; optional upgrade: **Inter** (v4 variable has `opsz` axis so display sizes auto-switch; Linear uses Inter Display) |
| Mono | **Geist Mono** | OFL; pairs; ligatures off for code in UI |
| Optional theme font | DM Sans / DM Mono (Citron), IBM Plex Sans/Mono (OFL), JetBrains Mono (OFL) | all OFL via `next/font/google` |
| Avoid | Satoshi, General Sans (Fontshare/ITF Free licence: free commercial use but no redistribution/modification; self-host only, check terms), Söhne (paid, Klim), Ergon/any trial font | licence risk; for a Söhne-like feel use Inter or Geist |

next/font:
```tsx
// app/layout.tsx
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { DM_Sans, DM_Mono } from "next/font/google"; // only if Citron ships
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap", preload: false });
const dmMono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-dm-mono", display: "swap", preload: false });
<html lang="en" suppressHydrationWarning data-theme={cookieTheme}
  className={`${GeistSans.variable} ${GeistMono.variable} ${dmSans.variable} ${dmMono.variable}`}>
```
Fonts are self-hosted by next/font (no Google request at runtime, CSP-friendly).

Scale (px / line-height / weight / tracking):
| Token | Size/LH | Weight | Tracking | Use |
|---|---|---|---|---|
| `text-2xs` | 11/16 | 500 | +0.01em (uppercase labels +0.04em) | kbd, tab counts, badges, section labels |
| `text-xs` | 12/16 | 400/500 | 0 | panel labels, inputs in inspector, secondary text |
| `text-sm` | 13/20 | 400/500 | 0 | **default UI body**, menus, buttons |
| `text-base` | 14/20 | 400/500 | 0 | dialogs, docs/sheet cells, forms |
| `text-lg` | 16/24 | 500 | -0.005em | lead, empty states |
| `text-xl` | 20/28 | 600 | -0.01em | page/panel titles |
| `text-2xl` | 24/32 | 600 | -0.015em | h3 |
| `text-3xl` | 32/36 | 600 | -0.02em | marketing h2 |
| `text-4xl` | 40/44 | 600 | -0.03em | marketing h1 |
| `text-5xl` | 56/58 | 600 | -0.035em | hero display |
| `text-6xl` | 72/72 | 600 | -0.04em | hero display (>= lg screens) |

Rules: max 2 weights per surface (400 + 500; 600 only for titles); no 700+ in app; sentence case; negative tracking only >= 20px; numbers in tables, timelines, inspector fields, rulers, zoom % always `tabular-nums` (+ `font-mono` for code/IDs/hex); line-height never below 16px (diacritics, i18n); `text-wrap: balance` on headings, `pretty` on paragraphs; truncate with ellipsis + tooltip, never fixed label widths. Optical adjustments: 11px text in dark mode gets +0.01em; set `font-synthesis: none`.

---

## 6. Spacing & layout (editor chrome)

- Grid 4px; 2px half-step allowed inside controls only. Paddings: control x 8px (sm) / 12px (md); panel section 12px; gap between controls 4-8px; between sections 16px with hairline.
- Panel widths: left 240 (min 200, max 360), right inspector 280 (min 240, max 400), icon rail 48, top bar 40, toolbar 40, tab strip 32, status bar 24, bottom timeline/sheet drawer 240 (min 120, max 60vh), command palette 560 x max 420, dialog sm 400 / md 520 / lg 720, popover 240-320, menu min 180, tooltip max 240.
- Rows: layers/tree 24 (dense) or 28; menu item 28 (comfortable 32); table row 32 (sheets cell 24 x 100 default col).
- Resizable panels: `react-resizable-panels` (shadcn `Resizable`), 4px hit area drawn as 1px hairline; hairline turns `--ring` on hover/drag after 150ms; double-click resets; collapse snaps at < 160px; persist sizes via `autoSaveId`; `[` / `]` toggles side panels.
- Chrome is flat: panels separated by 1px `--border`, no shadows, no card-in-card. Floating things (canvas toolbar, zoom pill, context toolbar) use `--shadow-float` + 1px border + `--radius-lg`.

---

## 7. Component styling guide (exact)

Common: `font-size 13px/20`, weight 500 for actionable labels, `transition: background-color, border-color, color, box-shadow var(--duration-fast) var(--ease-standard)`, `cursor: default`, `focus-visible: outline 2px var(--ring) offset 1px` (inside tight toolbars use `outline-offset: -2px`), disabled = `opacity` NOT used; use `--fg-disabled` text + `--bg-subtle` fill + no border change. Icon size 14 in 24/28 controls, 16 in 32/40 controls, 20 in rail/nav; stroke 1.5. Min hit area 24x24 (WCAG 2.5.8); icon-only buttons are square at control size.

**Button** (height xs 24 / sm 28 default / md 32 / lg 40; px 8/10/12/16; gap 6; radius 4; icon-only = square)
| Variant | Rest | Hover | Active | Border |
|---|---|---|---|---|
| primary | `bg-accent text-accent-fg` | `bg-accent-hover` | `bg-accent-hover` (+ `--shadow-xs` removed; no transform) | none |
| secondary | `bg-surface text-fg` | `bg-surface-hover` | `bg-surface-active` | 1px `--border-strong`, + `--shadow-xs` |
| ghost | transparent `text-fg-muted` | `bg-surface-hover text-fg` | `bg-surface-active` | none |
| subtle | `bg-surface-hover text-fg` | `bg-surface-active` | `bg-surface-selected` | none |
| destructive | `bg-danger text-danger-fg` | 92% mix with black | same | none |
| destructive-ghost | `text-danger-text` | `bg-danger-subtle` | `bg-danger-subtle` | none |
| link | `text-link`, underline offset 2px on hover | | | |
Toggle / pressed (`aria-pressed`): `bg-surface-selected text-fg`; tool in toolbar selected = `bg-accent text-accent-fg` only for the *active canvas tool*.

**Input / textarea / select** (height 28 default, 32 md; px 8; radius 4; `bg-surface`, border 1px `--border-strong`; hover border `--border-control`; focus border `--ring` + `outline 2px ring/30%` ring via `box-shadow: 0 0 0 3px color-mix(in oklch, var(--ring) 25%, transparent)`; placeholder `--fg-subtle`; invalid border `--danger`). **Inspector number field**: 28h, label glyph inside left (11px muted), `tabular-nums`, scrub-drag on label, no border until hover (`bg-surface-hover`), border on focus. Label above field: `text-xs fg-muted`, 4px gap. Checkbox/radio 14px; switch 28x16 thumb 12; slider track 2px (hit 16).

**Panel**: `bg-surface`, border-left/right 1px `--border`; header 36 high (`text-xs font-medium` uppercase NOT used; sentence case), px 12, bottom hairline; section header 32 with chevron 12px; section padding 12; collapse animation 180ms `--ease-out`.

**Tabs** (two kinds): *panel tabs* 28h, text-xs 500, `fg-muted` -> active `fg`, underline 1.5px `--fg` offset to bottom hairline, no pill bg; *segmented control* container `bg-bg-subtle` radius 6 p-2px, item 24h radius 4, active `bg-surface-raised shadow-sm text-fg`. *Document tab strip* 32h, tab 28h min 96 max 200, close button 16px appears on hover, active tab `bg-surface` + no bottom border, inactive transparent on `bg-bg-subtle`.

**Menus / dropdown / context menu / select popover**: `bg-surface-raised`, radius 6, 1px border via `--shadow-md`, padding 4, item 28h (px 8, radius 4, gap 8, text-sm), icon 14 `fg-muted`, shortcut right-aligned `text-2xs font-mono fg-subtle` (use `kbd`), highlighted `bg-surface-hover` (not accent fill), destructive item `text-danger-text`, separator 1px `--border` with 4px y margin, label `text-2xs fg-subtle` px 8 h 24. Submenu offset -4px. Enter: opacity 0->1 + scale .98->1, 120ms `--ease-out`, origin from trigger; exit 80ms.

**Tooltip**: `bg-n-12 text-n-1` (inverted), radius 4, px 8 py 4, `text-xs`, max 240, delay 400ms, skip-delay 300ms, no arrow, offset 6; shortcut hint as `kbd` chip at right: `text-2xs font-mono`, `bg-n-1/15`, radius 2, px 4. Never put essential info only in a tooltip.

**Command palette (cmdk via shadcn `Command`)**: open with Mod+K (also `/` in non-text focus); dialog 560w, radius 8, `--shadow-lg`, input row 44h with 16px search icon, no border-bottom colour change, results grouped with `text-2xs fg-subtle` headings, item 32h, selected `bg-surface-hover` (bg only, no side bar), right side shows shortcut/ scope. Support: nested pages (Backspace to pop), `>` commands vs files, recent first, AI prompt row at bottom when query has no match ("Ask AI: ..."). All commands registered in one registry that also feeds menus, tooltips and the shortcuts dialog (single source of truth for keys).

**Dialog / sheet**: overlay `--overlay`, no blur; dialog radius 8, `--shadow-lg`, padding 16, title `text-base 600`, footer buttons right-aligned sm; max-width per 6. Sheets slide 260ms `--ease-out`.

**Toast (sonner)**: bottom-right (editor) 360w, `bg-surface-raised`, 1px border, radius 6, `--shadow-md`, `text-sm`, icon 16 status colour only on the icon + title, action as ghost button, duration 4s (errors 8s, persist for progress), max 3 visible, `expand=false`, `richColors` off, style via `toastOptions.classNames` + `--normal-bg/--normal-text/--normal-border` mapped to tokens. Keyboard: `Alt+T` focus region (sonner default hotkey) kept.

**Badge / tag**: 18h (xs) / 20h, px 6, radius 4 (not pill), `text-2xs` 500; neutral = `bg-surface-active text-fg-muted`; status = `*-subtle` bg + `*-text` + 1px `*-border` + leading icon/dot; "new/selected" = `bg-highlight text-highlight-fg`.

**Kbd**: 18h min-w 18, px 4, radius 2, `bg-surface-hover`, border 1px `--border`, `text-2xs font-mono`.

**Scrollbars**: 10px, thumb `--a-6` radius full, track transparent, hover `--a-8`; overlay-style on panels (`scrollbar-width: thin; scrollbar-color: var(--a-6) transparent`).

**Canvas**: `bg-canvas` with dot grid `radial-gradient(var(--canvas-grid) 1px, transparent 1px)` at 16px (shows only >= 100% zoom, fades under 50%); selection outline 1px `--selection`, handles 8x8 `--canvas-page` fill with 1px `--selection`; hover outline 1px `--selection`/50%; multi-select marquee `--selection` 8% fill + 1px; guides/snap lines `oklch(0.65 0.22 25)` (red-ish, universal convention) 1px; rulers 20px `bg-surface` `text-2xs tabular-nums`.

**Empty / loading**: skeleton = `bg-surface-hover` radius 4, shimmer 1.4s linear using `--a-3` -> `--a-5` (disabled on reduced motion); spinner 14/16px, 1.5 stroke, 700ms linear; empty states: 1 line `text-sm fg`, 1 line `fg-muted`, one button; no illustrations in product chrome.

---

## 8. Motion

| Token | Value | Use |
|---|---|---|
| instant | 80ms | press feedback, toggle, popover exit |
| fast | 120ms | hover/colour, tooltip/popover/menu enter, focus ring |
| base | 180ms | accordion, tab indicator, section collapse |
| slow | 260ms | sheet/panel slide, dialog enter |
| slower | 400ms | marketing / page reveal only |
| ease-standard | `cubic-bezier(0.2,0,0,1)` | colour/size changes |
| ease-out | `cubic-bezier(0.16,1,0.3,1)` | anything entering |
| ease-in | `cubic-bezier(0.4,0,1,1)` | anything leaving |
| ease-in-out | `cubic-bezier(0.65,0,0.35,1)` | on-screen moves |

Rules: animate only `opacity`, `transform`, colour; scale 0.98 -> 1 + 4px translate on overlays; no animation on canvas pan/zoom/drag (direct manipulation is instant, 0ms); tooltips after first one open instantly; list reorders 180ms; AI streaming uses text reveal + a quiet shimmer on the "thinking" label, never bouncing dots/glows; every animation respects `prefers-reduced-motion` (section 3.4 sets durations to ~0 and keep only opacity cross-fades if needed). Framer Motion/`motion` consumers read tokens via `getComputedStyle` or constants mirrored in `motion.ts`.

---

## 9. Accessibility checklist

- WCAG 2.2 AA minimum: text 4.5:1 (3:1 >= 24px/18.66px bold), UI components and focus indicators 3:1, focus not obscured (2.4.11), target size >= 24px (2.5.8), no colour-only status (always icon/text).
- APCA guidance (advisory, WCAG 2 stays the legal bar): body 13-14px text >= Lc 75 (use `--fg`, `--fg-muted` ~ Lc 65-75 acceptable for secondary), >= 16px 500 weight Lc 60, placeholder/disabled/icons Lc 45 (`--fg-subtle`), hairline decoration exempt. Validate generated themes with `apca-w3` + `culori` in a test that loops theme x mode and fails below: `fg/bg` 7:1, `fg-muted/surface` 4.5:1, `fg-subtle/bg` 4.5:1, `accent-fg/accent` 4.5:1, `*-text/*-subtle` 4.5:1, `ring/bg` 3:1, `ring/surface-raised` 3:1.
- Focus ring: 2px, offset 1px, `--ring` >= 3:1 vs both adjacent colours (Graphite blue passes on n-1 and n-12 fills; on a primary button add `outline-offset: 2px`).
- `prefers-reduced-motion`, `prefers-contrast: more` (border/muted steps bump), `forced-colors` handled in base layer; `color-scheme` set; `:focus-visible` only.
- Keyboard-first: every action in the command registry, visible shortcut in tooltip/menu, roving tabindex in toolbars/trees (`role=toolbar`, `treegrid`), Esc closes top layer only, `?` opens shortcuts dialog, no keyboard traps in canvas (Tab leaves; arrows nudge only when canvas focused).
- Wide gamut: OKLCH values with chroma <= 0.21 stay in sRGB for the neutral/status set; blue 259 at c 0.20 is within sRGB near L 0.55-0.60 (clip occurs automatically; test with `culori` `inGamut`).

---

## 10. Icons

Pick: **Lucide** (`lucide-react`, ISC). Reasons: shadcn default (zero friction), 1.5k+ icons incl. editor tooling (frame, layers, align-*, type, pen-tool, square-dashed, sparkles), 24 grid with adjustable `strokeWidth`, tree-shakable, consistent geometry. Settings: `size` 14 (dense controls) / 16 (default) / 20 (rail); `strokeWidth={1.5}`; set `absoluteStrokeWidth` so 14px icons keep a 1.5px stroke feel; colour `currentColor` only.
- Gaps (alignment distribute, boolean ops, text-style, constraint, auto-layout, sheet/slide/doc/video entity glyphs): draw custom icons on the same 24 grid / 1.5 stroke / round caps, kept in `components/icons/` and exported with the same `{size, strokeWidth}` interface; store as SVG components (SVGR) not a sprite.
- Rejected: Phosphor (MIT, 6 weights, large set, but a second visual voice and heavier bundles; fine fallback if Lucide gaps get large; use `weight="regular"` only), Hugeicons (large, polished, but free tier limited and Pro paid; style churn), Radix Icons (15px grid, ~300 icons, too small a set for creative tools).
- No emoji in UI chrome; AI affordances use Lucide `sparkles` or a custom 4-point spark in `fg`, never gradient fill. Avoid purple/violet "AI" colour: AI state = shimmer text + spark icon + `--highlight` tag.

---

## 11. Libraries (shadcn-compatible)

`tailwindcss@4`, `tw-animate-css`, `class-variance-authority`, `tailwind-merge`, `clsx`; Radix primitives via shadcn; `cmdk` (shadcn Command), `sonner`, `react-resizable-panels`, `next-themes`, `vaul` (drawers on mobile only), `geist`, `lucide-react`, `culori` + `apca-w3` (token tests). Customise shadcn after `init`: set `--radius`-based classes to the tokens above, replace `rounded-md` with `rounded-sm` on controls, `h-9` -> `h-7`, `text-sm` stays (now 13px), `shadow-xs` removed from inputs in dark.

## 12. Implementation order

1. Add `tokens.css` + `themes.css`, fonts in layout, theme provider + cookie.
2. Re-skin shadcn primitives (button, input, select, tabs, dropdown, tooltip, dialog, sonner, command, resizable) against section 7 in a `/design` Storybook-like route showing every theme x mode.
3. Contrast test script across presets; fix by editing the generator inputs, not individual values.
4. Build chrome (rail, panels, inspector fields) from primitives; ban raw hex/`rounded-xl`/`shadow-lg` in app chrome via lint (`eslint-plugin-tailwindcss` / `no-restricted-syntax` on arbitrary values).

Sources: vercel.com/geist/colors, vercel.com/font, radix-ui.com/colors/docs (understanding-the-scale, composing-a-palette), linear.app/now/how-we-redesigned-the-linear-ui, ui.shadcn.com/docs/tailwind-v4, github.com/onlook-dev/onlook (apps/studio theme, cloned read-only to /tmp/arture-refs/onlook), internal app styles read locally (principles only).
