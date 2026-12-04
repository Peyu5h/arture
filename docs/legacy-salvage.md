# Legacy salvage data (from old Next.js app on `main`)

Read with `git show main:<path>`. Data and knowledge only; no old code is needed. No keys or env values are recorded here.

## 1. Size presets

Sources: `src/components/logged-in-home.tsx:19-69` (home presets), `src/components/editor/sidebar/templates/templates-sidebar.tsx:33-63` (editor presets), `src/lib/constants.ts` (default canvas 1080x1080), `src/components/editor/types.ts` (editor fallback workspace 1200x900), `src/lib/ai/demos/*` (demo canvas 800x1100).

Home page presets (id, name, w x h px, category):

| id | Name | W | H | Category |
|---|---|---|---|---|
| poster | Poster (Portrait A2) | 1191 | 1684 | Print |
| resume | Resume (A4 Portrait) | 2480 | 3508 | Documents |
| invitation | Invitation (Portrait) | 1080 | 1350 | Events |
| card | Card (Landscape) | 1050 | 600 | Cards |
| instagram-post | Instagram Post (4:5) | 1080 | 1350 | Social |
| youtube | YouTube Thumbnail | 1280 | 720 | Social |
| facebook | Facebook Post | 1200 | 630 | Social |

Editor sidebar presets:

| Name | W | H | Group |
|---|---|---|---|
| Instagram Post (square) | 1080 | 1080 | Social Media |
| Instagram Story | 1080 | 1920 | Social Media |
| Facebook Post | 1200 | 630 | Social Media |
| Facebook Cover | 820 | 312 | Social Media |
| Twitter Post | 1200 | 675 | Social Media |
| LinkedIn Post | 1200 | 627 | Social Media |
| YouTube Thumbnail | 1280 | 720 | Social Media |
| A4 Portrait (300dpi) | 2480 | 3508 | Print |
| A4 Landscape (300dpi) | 3508 | 2480 | Print |
| Letter (300dpi) | 2550 | 3300 | Print |
| Business Card | 1050 | 600 | Print |
| 16:9 Widescreen | 1920 | 1080 | Presentation |
| 4:3 Standard | 1024 | 768 | Presentation |
| Mobile | 1080 | 1920 | Presentation |

Other sizes seen: default canvas 1080x1080; demo invitation/poster canvas 800x1100; default shape sizes 400x400 / 600x600 (not presets).

Gaps to add in the new build (India market): WhatsApp status 1080x1920, A5 flyer, A3 poster, Instagram Reel cover, banner/flex sizes.

## 2. Asset taxonomy

Sources: `prisma/schema.prisma:173-216`, `src/lib/ai/asset-analyzer.ts`, `src/app/admin/page.tsx:219-240`, `src/lib/repositories/asset.repository.ts`, `assets.controller.ts`.

Model `Asset` fields: name, type, category (free string), tags String[], theme String[], color? (dominant hex), size Json {width,height,aspectRatio}, url, thumbnail, metadata Json (Fabric props), usageCount, isPublic, uploadedBy?. `ProjectAsset` links project to asset with usageData Json (unique projectId+assetId). Filters: category exact, tags/theme `hasSome`, text search over name/category/tags/theme.

Asset types (enum `AssetType`): SHAPE, ICON, FRAME, PLACEHOLDER, BACKGROUND, TEXT_STYLE, DECORATION.

Categories (admin filter list): geometric-shapes, business-icons, social-icons, arrows, borders, backgrounds, text-placeholders, decorations. Analyzer fallback categories: general, geometric-shapes (SHAPE), general-icons (ICON), content-placeholders (PLACEHOLDER).

Theme vocabulary (AI analyzer prompt): corporate, creative, minimal, vintage, modern, playful, elegant. Analyzer fallback theme: minimal, modern.

Tag examples: business, minimal, modern, arrow, geometric, shape, design, basic, icon, symbol, small, placeholder, content, layout, general, default. Rule: 3-7 tags, 2-4 themes per asset.

AI analyzer output contract: `{name, type, category, tags[], theme[], color(hex), description, fabricMetadata{type, properties{fill,stroke,strokeWidth,fontFamily,fontSize,fontWeight}}}`. Upload pipeline: Cloudinary upload (folder `arture-assets`, tags `arture`, `design-asset`, 200x200 fill thumbnail), AI analysis, Postgres row, Pinecone embedding. Pinecone filters mirrored category/tags/theme.

## 3. Template categories and metadata

Sources: `src/app/api/[[...route]]/schemas/templates.schema.ts`, `prisma/schema.prisma` (Template model), `src/app/templates/page.tsx:32-75`, `src/lib/design/design-rules.ts` (getDesignSuggestionForIntent), system prompt.

| Item | Values |
|---|---|
| Server enum (create/update) | resume, poster, events, cards, invitations |
| Gallery page tabs | all, presentation, poster, resume, invitations, events, cards |
| System prompt search categories | invitations, posters, cards, social |
| Design-rule template categories | invitations, events, business, resume, poster |
| Prompt query examples | birthday, wedding, gym, restaurant |

Template metadata: name, category, tags[] (semantic, for search), json (Fabric canvas), thumbnailUrl?, width, height, isTrending (bool), displayOrder (int), createdBy (admin id). Search params: `q`, `category`. Planned indexes: category, displayOrder.

Suggested new taxonomy: merge to a single category list (invitations, events, poster, resume, cards, social, presentation, business) and store occasion/festival and language as tags.

## 4. Design helpers (`src/lib/design/*`)

Sources: `color-theory.ts`, `typography.ts`, `design-rules.ts` (pure TS, Fabric independent).

### 4.1 Color theory rules

| Rule | Detail |
|---|---|
| Harmony types | complementary, analogous, triadic, split-complementary, tetradic, monochromatic |
| HSL offsets (hue deg) | complementary 0,180; analogous -30,0,+30; triadic 0,120,240; split-comp 0,150,210; tetradic 0,90,180,270 |
| Monochromatic | same h,s; lightness l-30 (min 15), l-15 (min 25), l, l+15 (max 85), l+30 (max 95) |
| Expand to 5 colors | repeat last with s-15 (min 20), l+10 (max 90) |
| Auto harmony pick | s<20 mono; l>70 or l<30 analogous; s>60 triadic; else complementary |
| WCAG contrast | ratio=(L1+0.05)/(L2+0.05); AA 4.5, AA large 3.0, AAA 7.0; decorative min 1.5 |
| Luminance | sRGB linearise (c<=0.03928 ? c/12.92 : ((c+0.055)/1.055)^2.4), weights 0.2126/0.7152/0.0722 |
| Text colour pick | luminance>0.5 is light bg: use `#1A1A2E`, else `#FFFFFF` |
| Other | 60-30-10 rule; keep palette 3-5 colors |

Mood seeds (base hex, harmony): warm `#E94560` analogous; cool `#4ECDC4` analogous; neutral `#6B7280` mono; vibrant `#FF6B6B` triadic; muted `#9CA3AF` analogous; dark `#1F2937` mono; light `#F3F4F6` mono.

Preset palettes (verbatim):

```ts
[
  { name: "Modern Dark", colors: ["#1A1A2E", "#16213E", "#0F3460", "#E94560", "#FFFFFF"], mood: "professional" },
  { name: "Clean Minimal", colors: ["#FFFFFF", "#F8F9FA", "#E9ECEF", "#212529", "#495057"], mood: "minimal" },
  { name: "Vibrant Energy", colors: ["#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7"], mood: "playful" },
  { name: "Elegant Gold", colors: ["#1A1A2E", "#2D2D44", "#D4AF37", "#F5E6C8", "#FFFFFF"], mood: "luxury" },
  { name: "Nature Green", colors: ["#2D5016", "#4A7C23", "#6B8E23", "#9ACD32", "#F0FFF0"], mood: "organic" },
  { name: "Ocean Blue", colors: ["#003366", "#006699", "#0099CC", "#66CCFF", "#E6F3FF"], mood: "calm" },
  { name: "Sunset Warm", colors: ["#FF4500", "#FF6347", "#FF7F50", "#FFA07A", "#FFDAB9"], mood: "warm" },
  { name: "Royal Purple", colors: ["#2E1A47", "#4B2D73", "#6B3FA0", "#9B59B6", "#E8DAEF"], mood: "regal" },
]
```

### 4.2 Typography

Rules: max 3 fonts per design; pair serif heading with sans body or vice versa; never pair two display fonts; body 14px min (16-18 preferred), headings 24-72px; line height 1.4-1.7 body (1.5-1.7 in TYPOGRAPHY_RULES), 1.1-1.3 headings; hierarchy ratios h1:h2:h3 about 2x:1.5x:1.25x of body; use size, weight and spacing for hierarchy; keep fonts consistent across similar elements.

Moods: formal, playful, modern, classic, elegant, casual, bold, minimal, creative, professional. Default fallback mood is modern.

Font pairings (heading weight / body weight, tags):

| id | Heading | Body | Mood | Tags |
|---|---|---|---|---|
| formal-classic | Playfair Display 700 | Source Sans Pro 400 | formal | wedding, invitation, certificate, legal |
| formal-modern | Cormorant Garamond 600 | Nunito Sans 400 | formal | business, corporate, report, professional |
| playful-fun | Fredoka One 400 | Quicksand 400 | playful | party, kids, celebration, birthday |
| playful-creative | Pacifico 400 | Poppins 400 | playful | creative, art, summer, beach |
| modern-tech | Inter 700 | Inter 400 | modern | tech, startup, app, digital |
| modern-minimal | Montserrat 600 | Open Sans 400 | modern | minimal, clean, portfolio, resume |
| classic-traditional | Merriweather 700 | Merriweather 400 | classic | traditional, newspaper, editorial, book |
| classic-academic | Libre Baskerville 700 | Lora 400 | classic | academic, scholarly, literary, journal |
| elegant-luxury | Cinzel 500 | Raleway 400 | elegant | luxury, fashion, jewelry, high-end |
| elegant-wedding | Great Vibes 400 | Lato 300 | elegant | wedding, romance, invitation, love |
| casual-friendly | Nunito 700 | Nunito 400 | casual | casual, friendly, blog, social |
| bold-impact | Bebas Neue 400 | Roboto 400 | bold | poster, sports, event, announcement |
| bold-dynamic | Oswald 600 | Source Sans Pro 400 | bold | fitness, action, dynamic, sports |
| minimal-clean | Helvetica Neue 500 | Helvetica Neue 300 | minimal | minimal, clean, swiss, design |
| creative-artistic | Abril Fatface 400 | Work Sans 400 | creative | art, gallery, creative, design |
| professional-corporate | Roboto Slab 600 | Roboto 400 | professional | corporate, business, report, presentation |

Keyword to mood map (verbatim intent): wedding/invitation/luxury elegant; party/birthday/fun playful; business/corporate professional; resume/portfolio/tech/startup modern; poster/flyer bold; formal formal; minimal/clean minimal; creative/art creative. Google Fonts URL pattern: `https://fonts.googleapis.com/css2?family=<Name+With+Plus>:wght@<w>&family=...&display=swap`.

Indic gap: old code has no Devanagari pairing except "Noto Serif Devanagari" used in the puja demo. Add Noto Sans/Serif Devanagari, Tiro Devanagari, Hind, Mukta, Yatra One, Kalam.

### 4.3 Design rules (id, category, priority, autoApply)

| id | Rule | Priority | Auto |
|---|---|---|---|
| color-contrast-text | contrast 4.5:1 normal, 3:1 large | critical | yes |
| color-dark-bg-light-text | light text (#FFFFFF) on dark bg | critical | yes |
| color-light-bg-dark-text | dark text (#1A1A2E) on light bg | critical | yes |
| color-complementary-accent | contrasting accent colors | important | no |
| color-limit-palette | 3-5 colors | important | no |
| color-60-30-10 | 60% dominant, 30% secondary, 10% accent | suggestion | no |
| typo-max-fonts | 2-3 families | important | no |
| typo-heading-body-contrast | serif/sans pairing | suggestion | no |
| typo-min-body-size | body min 14px, 16-18 preferred | important | yes |
| typo-heading-hierarchy | h1>h2>h3>body ~2x,1.5x,1.25x | important | no |
| typo-line-height | 1.4-1.6 body, 1.1-1.3 headings | suggestion | yes |
| layout-alignment | consistent grid/axis | important | no |
| layout-whitespace | negative space for focus | important | no |
| layout-proximity | group related, separate unrelated | important | no |
| layout-balance | symmetry or asymmetric tension | suggestion | no |
| hierarchy-focal-point | one clear focal point | important | no |
| hierarchy-size-importance | larger = more important | important | no |
| hierarchy-color-emphasis | saturation draws attention | suggestion | no |
| spacing-consistent | 8px grid | important | yes |
| spacing-breathing-room | adequate padding/margin | suggestion | no |
| a11y-color-only | do not convey info by color alone | important | no |
| a11y-text-size | min 12px, 14px recommended | critical | yes |

Other knowledge: reading flow top-left to bottom-right; repetition creates rhythm; align left/center/right consistently.

Audit scoring (start 100): contrast fail with ratio>=3 costs 5 (warning), <3 costs 15 (error); text under 12px costs 5 (fix to 14px); more than 3 fonts costs 10. `passed` = no errors. Auto-fixes: set fill to the recommended text color; set fontSize 14.

Intent to suggestion map:

| Intent keywords | Palette | Font mood | Template category |
|---|---|---|---|
| wedding, marriage, engagement | elegant-gold | elegant | invitations |
| party, birthday, celebration | vibrant-energy | playful | events |
| business, corporate, professional, meeting | modern-dark | professional | business |
| resume, portfolio, cv | clean-minimal | modern | resume |
| poster, flyer, banner | vibrant-energy | bold | poster |
| puja, religious, ceremony, ritual | elegant-gold | formal | invitations |

Mood mapping by occasion: wedding [elegant, formal]; party/birthday [playful, casual]; corporate [professional, modern]; resume [modern, minimal]; poster [bold, creative]; invitation [elegant, formal].

## 5. Image filter catalogue

Sources: `wasm/src/filters.rs:138-290` (metadata), `src/lib/wasm/types.ts`, `src/lib/wasm/fallback.ts` (JS maths), `src/components/editor/image-tools/filter-panel.tsx` (UI defaults).

All filters take one `intensity` float, range 0.0 to 1.0 (min 0, max 1). The WASM default and the filter-panel UI default differ for some filters (UI default shown too).

| Filter id | Label | Category | WASM default | UI default | Description / maths notes |
|---|---|---|---|---|---|
| grayscale | Grayscale | color | 1.0 | 1.0 | lerp(pixel, gray, i) |
| sepia | Sepia | color | 1.0 | 1.0 | matrix R .393 .769 .189; G .349 .686 .168; B .272 .534 .131; lerp by i |
| invert | Invert | color | 1.0 | 1.0 | lerp(v, 255-v, i) |
| warm | Warm | color | 0.5 | 0.5 | R + 25i, B - 25i |
| cool | Cool | color | 0.5 | 0.5 | R - 25i, B + 25i |
| brightness | Brightness | adjustment | 0.5 | 0.6 | offset (i-0.5)*2*255; 0.5 is neutral |
| contrast | Contrast | adjustment | 0.5 | 0.6 | factor i*2; 0.5 is neutral |
| saturation | Saturation | adjustment | 0.5 | 0.6 | factor i*2 in HSL; 0.5 is neutral |
| blur | Blur | effect | 0.3 | 0.3 | gaussian blur |
| sharpen | Sharpen | effect | 0.5 | 0.5 | enhance edges |
| vignette | Vignette | effect | 0.5 | 0.5 | darken edges |
| noise | Noise | effect | 0.3 | 0.3 | film grain, amplitude i*50 |
| chromatic_aberration | Chromatic Aberration | effect | 0.3 | n/a | colour fringing |
| vintage | Vintage | preset | 1.0 | 1.0 | retro film look |
| posterize | Posterize | artistic | 0.5 | 0.5 | levels = max(2, floor(i*10)+2) |
| emboss | Emboss | artistic | 0.5 | 0.5 | raised surface |
| edge_detect | Edge Detect | artistic | 0.5 | 0.5 | highlight edges |
| pixelate | Pixelate | artistic | 0.3 | 0.3 | pixel art effect |

Categories: color, adjustment, effect, artistic, preset. Non-filter ops in the wrapper: crop(x,y,w,h), resize(src to dst), rotate(degrees, returns new bounds via |cos|,|sin|), flip(horizontal bool), adjust_hue(hueShift degrees, HSL), histogram (256-bin red/green/blue/luminance; luminance weights .2126/.7152/.0722). Verdict from audit: scalar CPU loops only; reimplement with WebGL/Canvas/OffscreenCanvas worker.

## 6. Stock image providers

Sources: `src/app/api/[[...route]]/routes/{pexels,pixabay}.route.ts`, `src/lib/unsplash.ts`, `src/hooks/use{Pexels,Pixabay,Unsplash}.ts`, `src/lib/cloudinary*.ts`.

| Provider | Endpoint | Auth style | Params used | Response fields used |
|---|---|---|---|---|
| Pexels | `GET https://api.pexels.com/v1/search` | `Authorization` header (key) | query (default "background"), page, per_page (cap 80), orientation (optional) | photos[].src.large2x/original/medium/small, width, height, photographer, avg_color, alt; total_results |
| Pexels | `GET https://api.pexels.com/v1/curated` | same | page, per_page (cap 80) | same |
| Pixabay | `GET https://pixabay.com/api/` (search) | `key` query param | q (required), page, per_page (clamped 3..200), safesearch=true, image_type (all/photo/illustration/vector; omit when all) | hits[].largeImageURL/webformatURL/previewURL, tags (comma string), type, imageWidth/Height, user; totalHits |
| Pixabay | popular | same | order=popular, per_page 30, safesearch, optional category | same |
| Pixabay | illustrations | same | q default "design", image_type=vector, per_page 30, safesearch | same |
| Unsplash | `GET https://api.unsplash.com/photos` and `/search/photos` | `client_id` query param (was exposed client-side; keep server-only) | per_page (default 20 random, 18 search), page, query | urls.raw/full/regular/small/thumb, alt_description, user.name/username; total, total_pages |

Old internal routes: `/api/pexels/{search,curated,status}`, `/api/pixabay/{search,popular,illustrations,status}`. Normalised image shape: `{id, url, thumbnail, preview, width, height, source, photographer|user, avgColor?, alt?, tags?}`.

Rate-limit and behaviour notes:
- Pexels: reads `X-Ratelimit-Remaining`; on 429 or remaining 0 uses `X-Ratelimit-Reset` (epoch seconds) else 60s backoff. Public tier is about 200 req/hour, 20,000/month. Attribution (photographer and link back to Pexels) is requested by Pexels terms.
- Pixabay: on 429 reads `Retry-After` else 60s backoff. Public tier is about 100 req/min. Pixabay requires caching results for 24h and no hotlinking at scale (download and host); attribution appreciated, not required.
- Unsplash: free demo tier 50 req/hour; requires attribution (photographer name and link) and a download-trigger ping when an image is used. Old code did neither.
- Old limiter was an in-process global flag (not safe on serverless). Return `{images:[], rateLimited:true}` with HTTP 200 instead of an error; also `noApiKey:true` when unconfigured.
- Client caching: React Query staleTime 5 min (Pexels, Unsplash), 30 min (Pixabay), 30 s for status. Unsplash search only when query length >= 2.
- Old server key lookup accepted several env var names including `NEXT_PUBLIC_*` variants; new build must use server-only vars (names: PEXELS_API_KEY, PIXABAY_API_KEY, UNSPLASH access key).
- Cloudinary: folder `arture-assets`, `quality: auto`, 200x200 fill thumbnails.

## 7. Demo content and Indian-market knowledge

Sources: `src/lib/ai/demos/{satyanarayan,gym-poster,index,types}.ts`, `src/lib/ai/prompts/system-prompt.ts`, `src/lib/design/design-rules.ts`.

Briefs defined: (1) Satyanarayan Puja invitation (home / society / temple / hall; language english, marathi, hindi, mixed) on 800x1100; (2) Gym / fitness membership poster with pricing and schedule on 800x1100.

Venue types: Home, Society / Community Hall, Temple, Function Hall.

Occasion examples in copy: Griha Pravesh (house warming), Satyanarayan Puja, wedding/marriage/engagement, birthday, puja/ritual/ceremony.

Puja form fields: language, host name (e.g. "Sharma Family"), occasion note, venue type, venue/address (e.g. "Flat 301, Sunshine Apt, Pune"), puja date, puja time (default 11:00), prasad/mahaprasad time (e.g. 1:00 PM), theme, include Om/Swastik toggle.

Gym form fields: gym name (e.g. "Iron Temple Fitness"), tagline ("Transform Your Body, Transform Your Life"), offer headline ("NEW YEAR SPECIAL"), monthly price ("Rs 999/mo", old used the rupee sign), annual price ("Rs 8,999/yr"), discount note ("First month FREE, 20% off for students"), hours ("5 AM - 11 PM, Mon - Sat"), phone (+91 98765 43210), address ("2nd Floor, MG Road, Pune"), facilities (Weight Training, Cardio Zone, CrossFit, Yoga Studio, Zumba / Dance, Personal Training), theme, include person image. Fixed CTA text: "JOIN NOW".

Themes (verbatim data):

```ts
PUJA_THEMES = {
  traditional: { bg: ["#FFF8E7","#FDEBD0"], primary: "#8B0000", secondary: "#B8860B", accent: "#DAA520", text: "#5C3317" }, // Traditional Gold & Red
  elegant:     { bg: ["#FFF5F5","#F5E6D3"], primary: "#6B0F1A", secondary: "#8B6914", accent: "#C9A959", text: "#4A2C2A" }, // Elegant Maroon & Cream
  modern:      { bg: ["#FFFDF7","#FFF3E0"], primary: "#E65100", secondary: "#BF360C", accent: "#FF8F00", text: "#3E2723" }, // Modern Saffron & White
  royal:       { bg: ["#F8F0FF","#EDE0F5"], primary: "#4A0072", secondary: "#B8860B", accent: "#FFD700", text: "#311B54" }, // Royal Purple & Gold
}
GYM_THEMES = {
  dark_energy: { bg: ["#0D0D0D","#1A1A2E"], primary: "#FFFFFF", accent: "#F6E05E", cta: "#F6E05E", text: "#CBD5E0", muted: "#A0AEC0" },
  neon:        { bg: ["#0A0A0A","#1A0A2E"], primary: "#FFFFFF", accent: "#00FF87", cta: "#00FF87", text: "#C4F1D9", muted: "#76E4A7" },
  clean_bold:  { bg: ["#F7FAFC","#EDF2F7"], primary: "#1A202C", accent: "#E53E3E", cta: "#E53E3E", text: "#4A5568", muted: "#A0AEC0" },
  urban:       { bg: ["#1A1A1A","#2D2D2D"], primary: "#FFFFFF", accent: "#ED8936", cta: "#ED8936", text: "#E2E8F0", muted: "#A0AEC0" },
}
```

Devanagari copy (verbatim; Marathi and Hindi differ only in subtitle, footer, time and venue labels):

| Key | Marathi | Hindi |
|---|---|---|
| header | \|\| श्री गणेशाय नमः \|\| | \|\| श्री गणेशाय नमः \|\| |
| title | श्री सत्यनारायण पूजा | श्री सत्यनारायण पूजा |
| subtitle | आपणास सादर आमंत्रित | आप सादर आमंत्रित हैं |
| footer | कृपया उपस्थित राहून आशीर्वाद द्यावे | कृपया उपस्थित होकर आशीर्वाद दें |
| prasad | महाप्रसाद | महाप्रसाद |
| puja | पूजा | पूजा |
| date_label | दिनांक | दिनांक |
| time_label | वेळ | समय |
| venue_label | स्थळ | स्थान |

English copy: "|| Shri Ganeshaya Namah ||", "Satyanarayan Puja", "You are cordially invited", footer "Your presence and blessings will be appreciated" style (kindly attend and bless). Placeholder syntax `{{field_id}}`; unfilled placeholders are stripped.

Puja layout (800x1100, centered at x=400): header 20px Noto Serif Devanagari 600 gold `#B8860B` at top; title 52px Playfair Display 700 `#8B0000` y=200; subtitle 22px Lora `#5C3317` y=280; host 36px Playfair 600 gold y=380; occasion 18px Lora y=440; date 28px Playfair 600 `#8B0000` y=540. Gym layout: name 56px Oswald 800 white, charSpacing 80, y=100; tagline 18px Inter `#A0AEC0` y=165; offer headline Oswald `#F6E05E`; monthly price Oswald `#48BB78`; annual `#68D391`; discount `#FC8181`; timings `#CBD5E0`; phone white; address `#A0AEC0`; CTA "JOIN NOW" Oswald on `#0D0D0D`.

Stock-image queries used: "golden kalash hindu puja", "indian traditional floral border gold", "diya lamp hindu", "fitness gym person workout dark", "gym dumbbell icon flat", "fitness kettlebell icon".

Copy tone: warm, respectful and traditional for religious/family events (honorifics, blessings, "cordially invited"); high-energy, short, imperative, uppercase headlines for gym/promo; brief CTA and price-led layout; AI assistant message style is 1-2 sentences, and the model must generate subtitles like "You're Invited!", "Join the Celebration!", "Celebrating Another Year!" when empty.

Business types seen in prompts: gym/fitness, restaurant, wedding, birthday, corporate/business, resume. Predefined prompts: "Create a Satyanarayan Puja invitation for my home"; "Create a gym membership poster with pricing and schedule". Prompt gradient hints: puja `#B8860B` to `#8B0000`; gym `#1A1A2E` to `#F6E05E`.

Seed list for eval briefs and template themes (not in old code, derived from its niche; extend freely):
- Festivals: Diwali, Ganesh Chaturthi, Navratri, Dussehra, Holi, Raksha Bandhan, Eid, Christmas, Gudi Padwa, Makar Sankranti, Pongal, Onam, Independence Day, Republic Day.
- Life events: wedding, engagement, Haldi, Mehendi, Griha Pravesh, baby shower, naming ceremony, birthday, anniversary, Satyanarayan Puja, Jagran, shraddha/condolence.
- Business types: gym, restaurant/cafe, tiffin service, salon/parlour, tuition classes, kirana store, jewellery, real estate, clinic, boutique, travel agency, coaching institute, sweet shop.
- Languages: English, Hindi, Marathi, mixed English + Marathi/Hindi.
- Currency and contact formats: rupee sign, +91 98765 43210, Indian grouping (8,999).

## 8. Fonts used by the old editor

Sources: `src/lib/types.ts:271-290` (editor font picker list), `src/app/layout.tsx` (UI font), `src/lib/ai/demos`, `typography.ts`, `src/lib/ai/tools/schemas.ts:663` (agent examples).

Editor font picker (system fonts, no webfont loading): Arial, Arial Black, Verdana, Helvetica, Tahoma, Trebuchet MS, Times New Roman, Georgia, Garamond, Courier New, Brush Script MT, Palatino, Bookman, Comic Sans MS, Impact, Lucida Sans Unicode, Geneva, Lucida Console. Default text font Arial, size 32, weight 400. App UI font: Inter via `next/font/google`.

Web fonts referenced by design helpers and demos but never loaded in the editor (loading was a gap): Playfair Display, Lora, Oswald, Inter, Noto Serif Devanagari, plus all families in the pairing table in 4.2. The new build should ship a curated Google Fonts set (these plus Devanagari fonts) with real loading.
