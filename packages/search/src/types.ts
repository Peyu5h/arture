export type Field = string | readonly string[];
export type Doc = {
  id: string;
  // searched text by field name; the entries of a list never read as one phrase
  fields: Record<string, Field>;
  // values people filter by, and are shown counts of
  facets?: Record<string, Field>;
};
// plain data: goes through JSON unchanged
export type Index = {
  v: 1;
  weights: [field: string, weight: number][];
  // sorted, so a prefix is a range
  words: string[];
  ids: string[];
  // per entry and field the words in order, -1 between the parts of a list
  text: number[][][];
  facets: Record<string, { values: string[]; of: number[][] }>;
  synonyms: Record<string, string[]>;
};
export type Options = {
  // one value or several per facet: any of them, in every facet named
  filters?: Record<string, Field | undefined> | undefined;
  limit?: number | undefined;
  // how close an entry is in meaning, 0 to 1, when something knows it
  near?: Iterable<readonly [id: string, score: number]> | undefined;
};
export type Hit = { id: string; score: number; matched: string[] };
export type Result = {
  hits: Hit[];
  // how many of the first hits answer every word. the others are close by words or meaning, and
  // a late answer about meaning never moves the sure ones
  sure: number;
  total: number;
  // entries behind each value, given the query and the other filters
  facets: Record<string, Record<string, number>>;
};
