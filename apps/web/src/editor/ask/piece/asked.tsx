import { PIECE, type PieceBrief } from "@arture/ai-client/piece";
import { UserBubble } from "@arture/ui/agent";
import { pictureOf } from "./photo";

// a request as it was made: the words, what was filled in, and their picture
export function Asked({
  text,
  piece,
  picture = pictureOf(piece?.photo?.id),
  start,
}: {
  text: string;
  piece?: PieceBrief | undefined;
  picture?: string | undefined;
  // the library design it begins from
  start?: { slug: string; title: string } | undefined;
}) {
  const rows = piece
    ? PIECE[piece.kind].fields.flatMap((f) => {
        const said = piece.facts?.[f.id];
        return said ? [{ ...f, said, sample: piece.samples?.includes(f.id) }] : [];
      })
    : [];
  const bubble = (
    <UserBubble>
      {text}
      {rows.length > 0 && (
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-border-strong border-t pt-2 text-xs leading-snug">
          {rows.map((r) => (
            <div key={r.id} className="contents">
              <dt className="text-fg-muted">{r.label}</dt>
              <dd className={r.sample ? "text-fg-muted italic" : undefined}>{r.said}</dd>
            </div>
          ))}
        </dl>
      )}
      {picture && (
        // biome-ignore lint/performance/noImgElement: a small data url
        <img src={picture} alt="Yours" className="mt-2 max-h-28 rounded-[6px]" />
      )}
    </UserBubble>
  );
  if (!start) return bubble;
  return (
    <>
      {bubble}
      <p className="flex items-center gap-2.5 text-fg-muted text-sm">
        {/* biome-ignore lint/performance/noImgElement: a small file of our own */}
        <img
          src={`/thumbs/${start.slug}.webp`}
          alt=""
          className="h-11 rounded-[4px] ring-1 ring-border"
        />
        Starting from our {start.title} design
      </p>
    </>
  );
}
