import { PhotoEdit } from "@arture/schema";
import { Hono } from "hono";
import { z } from "zod";
import { take } from "./allowance";
import { cloudinary, signDelivery } from "./cloudinary";
import { requireSession, type SessionEnv } from "./session";

// what cloudinary counts for each edit. a chain is made afresh from the original, so it counts
// every edit in it. the free plan holds 25,000 a month, shared with storage and traffic
const COST = { cutout: 75, erase: 50, expand: 50, enhance: 100 } as const;
const MAX = { user: 1500, day: 3000, month: 20_000 };
const LONGEST = 5;

const FIT = "c_limit,h_2000,w_2000";
const CUT = "e_background_removal";
const Body = PhotoEdit.extend({
  url: z.string().max(1000),
  // plain letters only: nothing here may end the prompt and start another transformation
  what: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9][A-Za-z0-9 ]{1,59}$/)
    .optional(),
});

// erasing is for things. it must not undress a person or change their face or body
const PERSON = new RegExp(
  `\\b(${[
    "face|head|hair|beard|m(o|ou)?ustache|eyebrow|eye|nose|mouth|lip|teeth|tooth|ear|chin|cheek|neck",
    "skin|body|torso|chest|breast|boob|bust|cleavage|nipple|belly|stomach|waist|hip|butt|buttock|bum",
    "ass|crotch|groin|genital|penis|vagina|thigh|leg|arm|hand|finger|foot|feet|shoulder|limb",
    "wrinkle|scar|tattoo|freckle|acne|pimple|blemish|mole",
    "clothe|clothing|garment|outfit|uniform|wear|wearing|(t|tee) ?shirt|shirt|blouse|dress|gown|skirt",
    "(crop|tank|her|his|their) top|vest|suit|corset|trouser|pant|pantie|short|jean|legging|tight",
    "stocking|sock|underwear|knicker|thong|bra|bikini|swimsuit|lingerie|hijab|burqa|niqab|turban|veil",
    "headscarf|robe|sari|saree|jacket|coat|jumper|sweater|hoodie|towel|naked|nude|nudity|undress",
  ].join("|")})(e?s)?\\b`,
  "i",
);

const re = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// our own photo behind a url and the edits already made to it. a url with edits must carry our
// signature, so nobody can pass off a transformation we did not write
function ours(url: string, cloud: string, secret: string) {
  let plain: string;
  try {
    plain = decodeURIComponent(url);
  } catch {
    return null;
  }
  const m = new RegExp(
    `^https://res\\.cloudinary\\.com/${re(cloud)}/image/upload/(?:s--([\\w-]{8})--/((.+)/(v\\d+/arture/[\\w/-]+\\.\\w+))|(v\\d+/arture/[\\w/-]+\\.\\w+))$`,
  ).exec(plain);
  if (!m) return null;
  const [, signature, signedPart, chain = "", edited, original] = m;
  if (signedPart && signDelivery(signedPart, secret) !== signature) return null;
  const file = (edited ?? original!).replace(/\.\w+$/, "");
  return { file, steps: chain.split("/").filter((s) => s && s !== FIT) };
}

const costOf = (step: string) =>
  step === CUT
    ? COST.cutout
    : step === "e_enhance"
      ? COST.enhance
      : step.startsWith("e_gen_remove")
        ? COST.erase
        : COST.expand;

// the chain with one more edit, or why it cannot be made
function chained(steps: string[], { edit, what, ratio }: z.infer<typeof Body>) {
  const cut = steps.includes(CUT);
  if (edit === "cutout" && cut) return "The background of this photo is already gone.";
  if (edit === "expand" && cut)
    return "This photo has no background left to continue. Expand it before cutting it out.";
  if (edit === "enhance" && steps.includes("e_enhance")) return "This photo is already enhanced.";
  if (edit === "erase" && !what) return "Say what to erase, in two or three plain words.";
  if (edit === "erase" && PERSON.test(what!))
    return "Erase cannot change a person's face, body or clothes. Name an object instead.";
  if (edit === "expand" && !ratio) return "Say which shape to expand to, such as 16:9.";
  if (steps.length >= LONGEST)
    return "This photo has had five edits. Start again from the original.";
  const step = {
    cutout: CUT,
    erase: `e_gen_remove:prompt_(${what})`,
    expand: `ar_${ratio},b_gen_fill,c_pad`,
    enhance: "e_enhance",
  }[edit];
  // the background goes last, so later edits still see the whole photo
  return [...steps.filter((s) => s !== CUT), step, ...(cut ? [CUT] : [])];
}

export const images = new Hono<SessionEnv>()
  .use(requireSession)
  // answers at once with a signed url; cloudinary makes the picture when the browser asks for it
  .post("/edit", async (c) => {
    const body = Body.safeParse(await c.req.json().catch(() => null));
    if (!body.success) {
      const what = body.error.issues.some((i) => i.path[0] === "what");
      const error = what ? "Name what to erase in plain English words." : body.error.message;
      return c.json({ ok: false as const, error }, 400);
    }
    const cfg = cloudinary();
    if (!cfg)
      return c.json(
        { ok: false as const, error: "Photo edits are not set up on this server yet." },
        503,
      );
    const photo = ours(body.data.url, cfg.cloud, cfg.secret);
    if (!photo)
      return c.json({ ok: false as const, error: "That is not a photo in your library." }, 400);
    const steps = chained(photo.steps, body.data);
    if (typeof steps === "string") return c.json({ ok: false as const, error: steps }, 400);

    const cost = steps.reduce((sum, s) => sum + costOf(s), 0);
    const day = new Date().toISOString().slice(0, 10);
    if (!(await take(day, c.var.session.user.id, cost, MAX.user)))
      return c.json(
        { ok: false as const, error: "You have used today's photo edits. More come tomorrow." },
        429,
      );
    const site =
      (await take(day, "site", cost, MAX.day)) &&
      (await take(day.slice(0, 7), "site", cost, MAX.month));
    if (!site)
      return c.json(
        { ok: false as const, error: "Photo edits are used up for now. Try again later." },
        429,
      );
    // webp keeps see-through parts and stays far under the 10 mb cloudinary allows
    const path = `${[FIT, ...steps].join("/")}/${photo.file}.webp`;
    const url = `https://res.cloudinary.com/${cfg.cloud}/image/upload/s--${signDelivery(path, cfg.secret)}--/${path.replaceAll(" ", "%20")}`;
    return c.json({ ok: true as const, url });
  });
