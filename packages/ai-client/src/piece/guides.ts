import type { PieceKind } from "./kinds";
import type { Look } from "./looks";

// what a reader looks for on each piece, in that order, and the words its kind always uses. only
// the one that is asked for reaches the prompt
const KINDS: Record<PieceKind, string> = {
  wedding: `A WEDDING INVITATION is a card held in the hand: paper, one picture, much air. Read in this order: a small line of invitation ("You are invited to the wedding of"), the two names, far the largest, each on its own line with a small "and" or "&" between or on one line if short; the date as one designed unit; venue with its street; what follows (dinner, dress) in italic; RSVP small at the foot. No caps headline "WEDDING INVITATION", no photo of an unknown couple.`,
  birthday: `A BIRTHDAY INVITATION is a promise of fun. Read in this order: the name and the age as one thing (the name huge, or the number huge with the name across it), a short line ("You're invited to a jungle party"), date and time as one designed unit, the place, RSVP. For a child: thick shapes, clear strong colours, a picture of the theme at its cutest. For a grown-up: fewer, richer things. The age is said once, large.`,
  invite: `AN INVITATION is a card held in the hand. Read in this order: the occasion, by far the largest; who invites, close to it ("with Sam and Jules"); date and time as one designed unit; the place; one small line for what to bring or wear; RSVP small at the foot. Warm, not corporate.`,
  event: `AN EVENT POSTER is read from across a street, then from a step away. Far: the name of the event and its picture. Near: day, date and time as one large unit, second in size only to the name; the place with its street; then what is on, as one paragraph or one neat list, never scattered; price or entry; one way to get in touch.`,
  shop: `A SHOP POSTER sells one thing. Read in this order: the offer or what they do, in as few words as possible and as large as they fit ("Screens fixed in 30 minutes"), its picture, the name of the shop as a sign (its own face, always the same size and place as a logo would be), then one block with address, hours and phone, the phone large enough to dial from three metres. A second offer is half as large as the first. An opening leads with the name and the day.`,
  menu: `A MENU is a list first. The dishes own at least two thirds of the page and fill its height: names at 32 to 44px in one column or two, grouped under short headings when they fall into kinds (Coffee, Food), prices plain and without repeated zeros, in one right-aligned column close enough to follow or right after the name. Names and prices are two text layers of the same size and lineHeight, one line per dish. The name of the place stands on top like a sign, hours and address in one line at the foot. A picture, if any, runs off one edge and never pushes the list small.`,
  card: `A BUSINESS CARD is almost empty. The name or company is largest, 60 to 90px, what they do right under it at 28 to 32px; phone, mail and web as one block of equal lines at 26 to 30px, aligned to the same edge. One idea besides: a big letter, one shape cropped by an edge, or a field of colour. No icons, no photo, no slogan.`,
  job: `A JOB POSTER speaks to one person. Read in this order: the role, as large as it fits; "We are hiring" and who, small beside it; the two or three things that make them want it (hours, pay, no experience needed) as one block at a size that is read in passing; how to apply and by when, as the clear last word. The picture shows the work, not a smile.`,
  resume: `A RESUME is one page of type. Name 80 to 110px, role under it, contact in one line or a narrow column; then sections with one heading size, each entry with role and company in weight, dates in a column of their own, text 24 to 28px with lineHeight 1.45. Two columns of about 1 to 2.4 or one wide one. No photo, no bars for skills, no boxes; hairlines at most.`,
  certificate: `A CERTIFICATE is formal and centred, or hung strictly from one edge. Read in this order: "Certificate of ..." at a middle size, a small line ("is presented to"), the name, far the largest; what for, in one or two lines; who gives it; then date and signature as two equal columns at the foot, each a line to sign on with its words under it.`,
  property: `A PROPERTY AD is its photo: the best room or front, to the edges, bright and straight. Then what and where in one line, the price as large as the title, two or three facts in one row of equal short pairs, and one block to get in touch. Nothing on top of the room but the title in its calm part.`,
  product: `A PRODUCT AD shows one thing, huge and alone, and says one thing about it. Name or claim first, the product crossing it or filling half the page, price or date as a clear second, where to get it small.`,
};

// one way to lay each look out: where the picture is and how the words hang on it
const WAYS: Record<string, string> = {
  botanical: `The page is paper. Real leaves or blossoms come in from the top corner and run off two edges; the same picture, flipped both ways and smaller, answers from the opposite bottom corner. Search for sprigs or flowers "on white background" and lay them on with blend multiply, which removes the white; or cut them out. Each picture is so large that its own straight sides fall outside the page and only leaf tips point inward. They take a third of the page and stay clear of every word. All words centred on one axis in the bare middle.`,
  arch: `One tall window with a round top (image with mask arch), centred, about 56% of the width and 44% of the height, with real flowers, a table or the place in it, its foot at the middle of the page. A second, thin arch line may follow it 20px outside. All words centred under it, the title just below, at most a word of it crossing the foot of the window.`,
  evening: `A dark, quiet photo (night garden, candles, leaves in low light) to every edge, darkened until pale words are easy to read all over it. Words centred, title in the upper third or the middle, generous space round every group, a hairline ornament at most.`,
  letters: `The words are the picture. The title set flush left, two or three lines from margin to margin, as large as it goes; one drawn flower, sun, key or other thing that belongs to the occasion, a third of the page, cropped by an edge or standing in for a gap between lines. Facts in one flush-left block at the foot, two columns at most.`,
  shapes: `Built from large flat shapes in four strong colours: bunting, balloons on strings, stripes, a cake of three blocks, the theme's own things reduced to a few shapes. They fill the page from the edges inward and leave one calm field for the words. The name or number is as big as the shapes and part of the picture.`,
  star: `One hero of the theme, cut out of its photo (edit_photo cutout), huge, standing on the bottom edge or leaning in from the side, on one flat happy colour with one large shape behind it (a sun, a leaf, a circle). The name stands behind or above it, as wide as the page. Facts in one group beside or above the hero where the ground is plain.`,
  cake: `A close, colourful photo of the treat with a plain ground of its own, or the treat cut out, in the lower half and run off the bottom; the title curved (curve 40 to 90) or stacked above it, facts between, centred on one axis.`,
  grown: `Dark, rich, festive: the number or the name in fat letters across the whole width, with gold confetti, a few balloons or streamers drawn behind it that thin out downwards. Facts centred below in a single calm column.`,
  loud: `Type is the picture: the title in two to four lines, each fit to the full width so their sizes differ, filling the upper 60%. One thing, cut out of its photo (edit_photo cutout) and large, crosses the end of a line or stands in the gap a short line leaves. The facts hang under it from the same left edge as one block, date largest.`,
  full: `One striking photo to every edge, its subject off centre; no band, no panel. A gradient in the photo's own dark only where words stand. Title large in the photo's quiet part, facts in one block in the same part or straight below the title, all from one edge.`,
  cut: `The subject, cut out of its photo (edit_photo cutout), four fifths of the page tall or wide, on one flat strong colour, in front of the title and crossing one or two letters without making it hard to read. Facts in one block in the plain ground beside or below it.`,
  drawn: `One bold drawn scene of the thing itself, made of large flat shapes and two or three gradients, light from one side, over the lower two thirds and off the edges. Title in its open sky, date directly under the title, the rest in one block on a plain part of the scene.`,
  classic: `Centred head: the name, a short ornament under it, then the list in one or two columns on the same axis, hairline between groups, a small foot. Paper, ink and one accent for headings and prices.`,
  side: `One photo of a drink or dish seen from above, cut out or on a ground like the page, large and cropped by the right edge or a corner, a third of the page at most. Name and list hang from the left margin and keep clear of it.`,
  board: `Dark ground, tall condensed headings, the list in two columns that fill the height, prices in the accent, one small drawn thing (a cup, a steam line, a leaf) at a corner of the head, cropped.`,
  colour: `Two bold flat colours meet: the head with the name huge on one, the list on the other, a row of checks, waves or scallops along the seam. No photo.`,
  quiet: `Wide empty page, everything from one left edge, one small dot or line of the accent as the only ornament, words in the upper left and lower left, nothing between.`,
  field: `One deep colour to every edge, one very large shape or letter in a near shade cropped by the right side, words in pale ink from one left edge.`,
  swiss: `White, black and one red. Strict columns: two or three left edges that everything obeys, one heavy size and one small size, one solid block of the accent.`,
  frame: `A double hairline frame 5% in from the edges, with small ornaments at its corners or in the middle of its top and bottom; everything centred inside with even air.`,
  seal: `Everything centred on plain paper; a round seal in the accent (rosette or seal ring with a ribbon) at the middle of the foot, between date and signature.`,
  modern: `A strong flat colour; large quarter rings, stripes or half circles cropped by the right side; all words flush left from one edge, the name in heavy wide letters.`,
};

const CRAFT = `HOW TO WORK. The guide is here, so no load_skill, no show_plan and no questions. The page has its shape: leave w and h. {start} Draw the whole piece in one apply_ops batch, ground and picture first so it is seen growing, then the words. Then look. Send back what a strict art director would: mend it all in one batch, look again, and stop as soon as a look is clean.

GROUPS. Before drawing sort the words into 3 to 5 groups and make each one block with one place: title; date and time; venue and address; what there is; how to reach them. What belongs together stands close (a gap of a third of its letters), groups stand apart (at least three times that, and all these gaps equal). Never the same kind of fact in two places. Phone, link and mail are always together. A block of small lines is one text layer with \\n, not a layer for each line.
DATE UNIT. Do not write the date as a plain sentence. Make it a small piece of design: the day number large between weekday and month, with hairlines left and right of it; or weekday, date and time stacked in one face with one line twice the others. Hours stay as given and next to it.
SIZES. Three and no more: title {title}, set with fit so that its longest line runs from margin to margin or nearly; date and other seconds {second}; small text {small}. Nothing between them, nothing smaller.
AXIS. Everything centred on one axis, or everything from one left edge. Decide once. Use align and distribute at the end of the batch.
FACES. {faces} A script or a caps face never sets addresses.
MARGIN. {margin}px on every side for words, and the piece fills its page: first words on the top margin, last ones on the foot margin, unless the picture stands there. Pictures bleed off or keep the same margin.
PICTURE. One, with a job, at least a third of the page, chosen to sit with the colours. No sign, name or brand in it, no face cut in half. Never a photo as a band between two bands of colour, never words in a box laid on a photo, never facts strung on one line with dots, slashes or bars. An ornament belongs to a word or an edge, or it goes.
WORDS. Every fact once and exactly as given; you may set capitals and break lines. Besides facts only what such a piece always says ("You're invited", "RSVP", "Please join us", "We are hiring", "Open", section heads), in the language of the request. No slogans.`;

type Page = { w: number; h: number };

// the guide for one piece: how such a thing is read, one way to lay it out, and the craft both
// need, with sizes for its page
export function guide(
  kind: PieceKind,
  look: Look,
  picked: boolean,
  { w, h }: Page,
  photos: boolean,
) {
  const short = Math.min(w, h);
  const px = (from: number, to: number) =>
    `${Math.round(short * from)} to ${Math.round(short * to)}px`;
  const [ground, ink, accent] = look.colours;
  const facts: Record<string, string> = {
    start: photos
      ? "Their own photo came with the request: it is the picture."
      : look.photo
        ? "Your first call is find_photos with ground, the colour that will own the page; two searches in the same turn when you are not sure of one."
        : "It needs no photo; begin with apply_ops.",
    title: px(0.13, 0.32),
    second: px(0.045, 0.085),
    small: px(kind === "card" ? 0.045 : 0.027, kind === "card" ? 0.055 : 0.036),
    margin: `${Math.round(short * (kind === "card" ? 0.1 : 0.08))}`,
    faces: picked
      ? `Title in ${look.face}, the rest in ${look.text}.`
      : `One face with character for title and numbers, one plain face for the rest.`,
  };
  const colours = picked
    ? `They picked this look, ${look.name}: ground ${ground}, ink ${ink}, accent ${accent}, plus near shades and what the picture brings.`
    : "Colours come from the theme and the picture: one owns the page, one is for words, one small accent. Not beige by habit.";
  return `${CRAFT.replace(/\{(\w+)\}/g, (_, k: string) => facts[k]!)}

${KINDS[kind]}

LAID OUT LIKE THIS, unless the request asks for something else. ${WAYS[look.id]} ${colours}`;
}
