// loaded on demand by load_skill, so only the index line is paid on every call
export const SKILLS = {
  poster: {
    when: "a new poster, flyer, social post, menu, invite or banner",
    body: `1. design_kit with the occasion and script; take the first palette and pairing unless the brief says otherwise.
2. Pick one layout: stacked (headline top, detail middle, CTA bottom), split (photo half, text half) or framed (border element, centred text).
3. Margins 4.5% of the short side. Align every text to one left edge or one centre line.
4. Sizes as fractions of the short side: display 0.12, title 0.075, heading 0.05, body 0.032, caption 0.024 at least.
5. One headline of at most 6 words, one supporting line, one call to action (date, price in the user's currency, address or phone).
6. At most two decorative elements from find_elements, placed in empty corners or behind the headline at low opacity.
7. Make it in one apply_ops batch, then fix the issues it returns.`,
  },
  thumbnail: {
    when: "a video thumbnail or a cover that is seen small",
    body: `1. It is read at 160px wide: 3 to 5 words, display size 0.18 of the short side, heaviest weight of the pairing.
2. One subject (photo or big shape) on one side, words on the other; never centre both.
3. Highest contrast pair of the palette; a solid band behind the words if the photo is busy.
4. No captions, no small print, no more than two colours besides the photo.`,
  },
  slides: {
    when: "a presentation or a slide",
    body: `1. One idea per slide; the title says the conclusion, not the topic.
2. Title 0.075 of the short side at the same position on every slide; body 0.04, at most 6 lines.
3. Same margins, palette and pairing on every slide; vary layout only between title, content, image and quote slides.
4. Numbers get their own slide at display size with one line of context.`,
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
    body: `1. Photos fill their frame (fit crop) unless the user wants the whole photo. crop {x, y} (0..1 of the photo) is the point kept in view, zoom 1 to 8 tightens; uploads already focus on their subject, so keep crop unless asked.
2. Text over a photo needs a solid band or a dark rectangle at 0.4 to 0.6 opacity behind it, never bare text on a busy area.
3. Leave the subject's face and hands clear of text.
4. Rounded corners at most 0.04 of the short side; no shadows.`,
  },
  critique: {
    when: "the user asks to review, improve or fix a design",
    body: `1. read_doc and list the issues it returns first, worst first.
2. Then check hierarchy (one clear headline), alignment (shared edges), spacing (equal gaps), contrast and crowding.
3. show_plan with the fixes, then apply them in one batch and fix what is left.`,
  },
} as const;

export type SkillId = keyof typeof SKILLS;
export const SKILL_IDS = Object.keys(SKILLS) as [SkillId, ...SkillId[]];
export const SKILL_INDEX = Object.entries(SKILLS)
  .map(([id, s]) => `- ${id}: ${s.when}`)
  .join("\n");
