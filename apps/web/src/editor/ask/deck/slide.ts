import { inkOn, layoutsOf, type SlideBrief } from "@arture/ai-client";
import { Engine } from "@arture/engine";
import type { UIMessage } from "ai";
import { drawThumbnail } from "../../thumbnail";
import { designer, stateOf } from "../designer";
import type { Line } from "../draft-line";
import { type Issue, jpeg, searched } from "../look";
import { findPhotos } from "../tools";
import { mirror } from "./mirror";
import type { SlideWish } from "./slide-request";
import { briefOf, isBare, propsOf, SIZE } from "./slides";
import { missing, stamp } from "./stamp";

export type SlideJob = {
  page: string;
  brief: SlideBrief;
  // for a slide that is there already: what to do about it
  again?: { what: SlideWish["what"]; wish?: string | undefined };
};
const REMAKE = {
  redo: "The client saw this version and wants a clearly better one: another picture, another scale.",
  rewrite: "This is the slide now. Keep its picture and composition as far as the new words allow.",
};
type Found = Awaited<ReturnType<typeof findPhotos>>;

// a slide in a few words, for whoever draws the one next to it
function inShort({ slide, look: l, ground }: SlideBrief, which: string) {
  const way = layoutsOf(slide.kind)[slide.layout]?.how ?? "";
  return `The ${which}, a ${slide.kind} on ${l.colours[ground]}, "${slide.title}": ${way.split(". ")[0]}.`;
}

// up to three finished slides on one sheet: the deck as it stands
function sheet(engine: Engine, pages: string[]) {
  const drawn = pages.filter((p) => engine.store.childIds(p).length).slice(-3);
  if (!drawn.length) return undefined;
  const [w, h, gap] = [640, 360, 12];
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = drawn.length * (h + gap) - gap;
  const ctx = canvas.getContext("2d")!;
  drawn.forEach((p, i) => {
    const one = document.createElement("canvas");
    drawThumbnail(engine, p, one, w);
    ctx.drawImage(one, 0, i * (h + gap));
  });
  return jpeg(canvas);
}

const picture = (url: string) => ({ type: "file" as const, mediaType: "image/jpeg", url });

function opening({ slide }: SlideBrief, found?: Found, so?: string, was?: [string, string]) {
  const parts: UIMessage["parts"] = [{ type: "text", text: `Draw the slide "${slide.title}".` }];
  if (was) parts.push({ type: "text", text: was[0] }, picture(was[1]));
  if (so)
    parts.push(
      { type: "text", text: "Slides of this deck that are finished. Stay in their world:" },
      picture(so),
    );
  if (found?.ok)
    parts.push(
      {
        type: "text",
        text: `Photos for "${slide.photo}", numbered as on the sheet: ${JSON.stringify(found.photos)}`,
      },
      picture(found.image),
    );
  return parts;
}

// photos are looked for while a slide still waits for its turn
const looked = new Map<string, Promise<Found>>();
export function photosFor({ slide }: SlideBrief) {
  if (!slide.photo) return undefined;
  const got = looked.get(slide.photo) ?? findPhotos({ query: slide.photo, shape: "wide" });
  looked.set(slide.photo, got);
  return got;
}

// one slide, drawn by a designer of its own and shown on its page as it grows
export async function drawSlide(
  engine: Engine,
  at: Line | Promise<Line>,
  { page, brief, again }: SlideJob,
  signal: AbortSignal,
  say: (doing: string) => void,
  // which of the other slides are not being drawn just now
  whole: (page: string) => boolean,
) {
  const { store } = engine;
  const pages = store.pages().map((p) => p.id);
  const i = pages.indexOf(page);
  if (i < 0) return;
  say("Looking for photos");
  const found = await photosFor(brief)?.catch(() => undefined);
  if (signal.aborted) return;
  const own = new Engine();
  const { newId } = own;
  own.newId = () => page;
  own.addPage(SIZE.w, SIZE.h, brief.look.colours[brief.ground]);
  own.newId = newId;
  const beside = [
    { id: pages[i - 1], which: "slide before" },
    { id: pages[i + 1], which: "slide after" },
  ].flatMap(({ id, which }) => {
    const b = id && briefOf(engine, id);
    return b ? [inShort(b, which)] : [];
  });
  if (found?.ok && layoutsOf(brief.slide.kind)[brief.slide.layout]?.photo) searched.add(own);
  const seen = again && again.what !== "layout" ? again.what : undefined;
  const was = seen && sheet(engine, [page]);
  const finished = pages.filter((p) => p !== page && briefOf(engine, p) && whole(p));
  const me = designer(at, own, page, {
    path: "/slide",
    body: {
      ...brief,
      at: i + 1,
      of: pages.length,
      ink: inkOn(brief.look, brief.ground),
      beside,
      photos: !!found?.ok,
      wish: again?.wish,
    },
    // whoever sees the old layout draws it again, so for another one it is only told
    ask: opening(
      brief,
      found,
      sheet(engine, finished.slice(0, Math.max(3, i))),
      was ? [REMAKE[seen], was] : undefined,
    ),
    faces: [brief.look.display, brief.look.text],
    work: { brief },
    before: (tool) => {
      if (tool === "look") stamp(own, page, brief, i + 1);
    },
    after: (tool, output) => {
      const seen = output as { ok: boolean; issues?: Issue[] };
      return tool === "look" && seen.ok
        ? { ...seen, issues: [...missing(own, page, brief), ...(seen.issues ?? [])] }
        : output;
    },
  });
  const fresh = isBare(engine, page);
  const view = mirror(own, engine, page);
  const failed = await finish(me, signal, say).then(
    () => undefined,
    (e: Error) => e,
  );
  const complete = !failed && !signal.aborted;
  // half a new slide is better than none, and the old slide is better than half a new one
  if (isBare(own, page) || (!complete && !fresh)) view.cancel();
  else {
    stamp(own, page, brief, i + 1);
    view.keep(propsOf(brief));
  }
  if (failed) throw failed;
}

// resolves once the designer has nothing more to do; rejects when it cannot go on
function finish(me: ReturnType<typeof designer>, signal: AbortSignal, say: (s: string) => void) {
  const { chat } = me;
  return new Promise<void>((resolve, reject) => {
    const check = () => {
      const { doing } = stateOf(me, chat.messages, chat.status, chat.error);
      if (doing) return say(doing);
      if (signal.aborted) return done(resolve);
      const e = chat.error ?? (isBare(me.engine, me.page) ? new Error("nothing drawn") : null);
      done(() => (e ? reject(e) : resolve()));
    };
    // the hooks the react binding of the chat uses; nobody renders this one
    const off = [
      chat["~registerMessagesCallback"](() => {
        me.draw(chat.messages);
        check();
      }, 50),
      chat["~registerStatusCallback"](check),
      chat["~registerErrorCallback"](check),
    ];
    const quit = () => {
      me.stop();
      done(resolve);
    };
    const done = (then: () => void) => {
      for (const o of off) o();
      signal.removeEventListener("abort", quit);
      then();
    };
    signal.addEventListener("abort", quit);
    me.start();
  });
}
