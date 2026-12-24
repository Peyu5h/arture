import { FACES } from "./faces";

// loaded on demand by load_skill, so only the index line is paid on every call
export const SKILLS = {
  poster: {
    when: "a new poster, flyer, social post, story, menu, invite, cover or banner",
    body: `IDEA FIRST. Before any layer, answer: what is this about, who stops for it, and what single picture, word, number or shape could only belong to this piece? That is the hero. Everything else serves it. If your idea would fit any other event by swapping the text, find a better one. The first idea is the one everybody has (a sax for jazz, a pulse line for techno, a glass for coffee): use it only if you can show it in a way nobody expects. Decide the layout from the idea, not before it.

SHAPE. An empty square page is only the default. Before drawing, give it the shape the piece has in the world by updating the page's w and h: poster 1080 by 1350, story 1080 by 1920, cover or banner 1920 by 1080, menu, flyer or invite 1240 by 1754. Keep square for a square post, or when they asked for it. Never reshape a page that has layers.

HERO. It owns at least half the page and is far bigger than feels safe. The biggest thing should be 8 to 15 times the smallest. Crop it, bleed it off an edge, let type and image cross. Quiet space beats filler.

COMPOSITION. Choose what the idea asks for, push it to an extreme, and mix freely. Some directions, not a menu:
- Type is the image: words set edge to edge, one per line, each fit to the full width so sizes differ; or one giant letter or numeral cropped by the page.
- Full bleed photo with the type locked into its quiet area, or huge type running across the subject.
- Swiss grid: 4 to 6 columns, everything hung from two or three lines, small flush-left text against one massive element.
- Shape as subject: draw it with paths and ellipses (a record, a sun, a bottle, waves, a face reduced to six shapes) and build the whole scene from it.
- Collage: photos in masks, paper blocks, tape-like bars, rotated pieces, overlaps with multiply.
- Repetition: one mark in a grid, a fan or concentric rings, with one that breaks the pattern.
- Split fields of colour with the type straddling the seam; diagonal axes; type turned 90 degrees up the side.
- Almost nothing: one small precise thing in a vast field.
If the design already has other pages, do not repeat their structure.

COLOUR. One colour owns the page (often not white, often deep or saturated), one supports, one shocks in a small dose. Take them from the photo when there is one. A sky, a gradient or a flat colour is only the ground: the idea still has to stand on it. Flat is fine when bold; give depth with a gradient between near neighbours, a tinted scrim or blend.

TYPE. One characterful face for the hero, one plain face for the facts; at most one more. Big type: tight lineHeight (0.85 to 0.95). Letters may come close but never touch: spacing 0 for heavy faces, at most minus 1% of the size for lighter ones. Use a caps label (spacing 2 to 6) only when a value is unclear without it. Body is never justified and rarely centred. Small text at least 2.2% of the short side.
Faces: ${FACES.map((f) => `${f.family} (${f.feel}${"one" in f ? ", one weight" : ""})`).join("; ")}.

FACTS. Put date, place, price and contact where this composition leaves room for them, in a form that belongs to the idea: one long line across the page, a column hung off a letter of the headline, a huge date, words along an edge or turned up the side, a ticket, a label on the object. Say each fact once. The stock layout (small caps label at top left, hairline, headline, picture, hairline, facts in columns along the foot) is on every machine-made poster; do not use it, or any part of it by habit. Hairline tables are for real lists only: menus, timetables, programmes. A print poster has no buttons.

PHOTOS. Use one when a real thing or person sells it: a lamp, a shoe, a plant or a dish as the hero is a photo, cut out, never something you drew from a few shapes. Make it yours:
- Duotone: photo with adjust {gray: 1, contrast: 1.2}, a rect of the deep colour with blend lighten or screen, a rect of the light colour with blend multiply.
- Scrim: rect with fill {colors: ["#10141800", "#101418e6"], angle: 180} so type reads; tint it with the photo's own dark.
- Mask: crop into an arch, a circle, a blob or your own path, and let type or shapes overlap its edge.
- Cut-out: place the photo, edit_photo cutout, then set the subject large in front of big type or a flat colour field, crossing a letter or an edge. Stronger than any boxed photo when one object or person is the hero.
Point crop at the subject and keep faces clear of type. No other company's logo in view. A product shot on studio white never sits in its white box: cut it out, put it on a white field that is part of the design, or choose another photo.

MARGINS. Pick one (4 to 7% of the short side) and hang everything on it, or bleed fully off. Nothing floats near an edge by accident.

Things that make it look machine-made: a centred headline, line and button on a flat colour; random circles or badges in corners; four-point stars, sparkles, small wave or stripe icons and corner marks used as filler; everything the same size; evenly stacked rows; rounded cards; decoration that means nothing; a grey box around the text.

BUILD background, hero, supporting shapes, then type. Name layers. Use fit for every big line. After look, be harsh: is the hero obvious at thumbnail size, does anything collide, touch or look accidental, is there a dead area or a clutter, are edges truly aligned, would you sign it? Change what fails, boldly, and look again.`,
  },
  thumbnail: {
    when: "a video thumbnail or a cover that is seen small",
    body: `1. It is read at 160px wide: 3 to 5 words, display size 0.18 of the short side, heaviest weight of the pairing.
2. One subject (photo or big shape) on one side, words on the other; never centre both.
3. Highest contrast pair of the palette; a solid band behind the words if the photo is busy.
4. No captions, no small print, no more than two colours besides the photo.`,
  },
  slides: {
    when: "a presentation, a carousel or anything of several pages",
    body: `1. Decide what each page says before drawing: one idea a page, no page that only repeats another. A carousel has as many as they ask for, else 3 to 5; its first page stops the reader and holds the hero (load poster too), its last says what to do, from facts they gave. A page with nothing of its own to say is left out.
2. The open page is the first one: update it. Then one batch a page, which creates it (type page) and draws all that is on it. Look once every page is there.
3. One system: the same margins, two faces, palette and one device on every page (a shape, a photo treatment, a number); headings start at the same place. Vary the layout and which colour owns the page, so no two in a row look alike. In a carousel let something run off the right edge of one page and come in at the left of the next.
4. Slides: the title says the conclusion, not the topic, 0.075 of the short side; body 0.04, at most 6 lines. Numbers get a page of their own at display size with one line of context.
5. A photo on at least the first page unless they want only type; search once per scene, not once per page.
6. look shows all pages in one picture; look with a page's id shows it large. Fix what breaks the set first, then each page.`,
  },
  edit: {
    when: "changing an existing design the user already has",
    body: `1. read_doc, then change only what was asked; keep every id, text and image the user did not mention.
2. Use update ops on existing ids; create only what is new.
3. Restyle with apply_palette or apply_fonts instead of recolouring layer by layer.
4. If the request could mean two different things, ask_user with the two readings first.`,
  },
  image: {
    when: "placing, cropping or putting text over a photo",
    body: `1. find_photos with the concrete scene, light and mood; choose with your eyes from the sheet: clear subject, room for type, colours that suit the page.
2. Photos fill their frame (fit crop); crop {x, y} is the point kept in view, zoom 1 to 8 tightens. Uploads already focus on their subject.
3. Type sits in the quiet part of the photo. If there is none, add a gradient scrim tinted with the photo's dark colour, darken it with adjust, or move the type off the photo.
4. Keep faces and hands clear of type. look before you finish.
5. A photo the user added: look at it by id first. Its subject is the point to give crop, its size says how large it can go before it blurs, and its colours are the start of the palette.
6. edit_photo when the photo is right but for one thing: cutout for one clear subject, erase for a distracting object, expand when the frame needs more scene than the photo has (then text can sit in the new part), enhance for a dull or noisy one. Expand before cutting out.
7. A cut-out keeps its place; then scale it up, let it overlap type or bleed off an edge, and give it a soft shadow only if it stands on something.`,
  },
  critique: {
    when: "the user asks to review, improve or fix a design",
    body: `1. look at it. Say to yourself what it is trying to be and the one thing holding it back most.
2. Judge hierarchy (one hero at thumbnail size), alignment (shared edges), spacing (deliberate, not equal everywhere), contrast, colour (one owner) and what could be removed.
3. show_plan with the few changes that matter, apply them keeping the user's words and pictures, then look again and finish the job.`,
  },
} as const;

export type SkillId = keyof typeof SKILLS;
export const SKILL_IDS = Object.keys(SKILLS) as [SkillId, ...SkillId[]];
export const SKILL_INDEX = Object.entries(SKILLS)
  .map(([id, s]) => `- ${id}: ${s.when}`)
  .join("\n");
