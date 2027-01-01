import { Words } from "@arture/search/meaning";

let table: Promise<Words | undefined> | undefined;

// common words and what they are near to, a megabyte that is asked for with the first search.
// without it the search goes on by the words alone
export function meanings(): Promise<Words | undefined> {
  table ??= Promise.all(["words.txt", "words.bin"].map((f) => fetch(`/meaning/${f}`)))
    .then(async ([list, rows]) => {
      if (!list?.ok || !rows?.ok) throw new Error("not there");
      return new Words((await list.text()).split(" "), new Int8Array(await rows.arrayBuffer()));
    })
    .catch(() => {
      table = undefined;
      return undefined;
    });
  return table;
}
