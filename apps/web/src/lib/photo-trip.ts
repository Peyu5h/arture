import type { NodeOf } from "@arture/schema";
import { handOver } from "@/video/handoff";
import { blobs, LOCAL_PREFIX, type LocalFile, localRef } from "./blobs";
import { leaveFirst } from "./first-ask";
import { docHref, localDocs } from "./local-docs";

// a picture of a design goes to the photo editor and comes back in its place

const kept = (asset: string) =>
  asset.startsWith(LOCAL_PREFIX)
    ? blobs.get(asset.slice(LOCAL_PREFIX.length))
    : Promise.resolve(undefined);

// a picture is the same one under the address its upload gave it
const same = async (a: string, b: string) =>
  a === b || (await kept(a))?.url === b || (await kept(b))?.url === a;

async function fileOf({ asset, name }: NodeOf<"image">) {
  const own = asset.startsWith(LOCAL_PREFIX);
  const blob = own
    ? (await kept(asset))?.blob
    : await fetch(asset).then(
        (r) => (r.ok ? r.blob() : undefined),
        () => undefined,
      );
  return blob && new File([blob], `${name}.${blob.type.split("/")[1]}`, { type: blob.type });
}

// the address to edit it at: with the layers it was left with when it has been there before
export async function toPhoto(design: string, n: NodeOf<"image">) {
  for (const d of localDocs.list()) {
    const { from } = d;
    if (from?.design === design && from.node === n.id && (await same(from.asset, n.asset)))
      return docHref(d);
  }
  const file = await fileOf(n);
  if (!file) return null;
  const from = { design, node: n.id, asset: n.asset };
  const made = localDocs.createPhoto({ w: 1080, h: 1080, title: n.name, from });
  handOver(made.id, [file]);
  return docHref(made);
}

// leaves the finished picture for the design to put in, and says where that is
export function toDesign(photo: string, { sha, url }: LocalFile) {
  const from = localDocs.get(photo)?.from;
  if (!from) return null;
  const asset = url ?? localRef(sha);
  localDocs.update(photo, { from: { ...from, asset } });
  leaveFirst(from.design, `photo ${from.node} ${asset}`);
  return docHref({ id: from.design });
}
