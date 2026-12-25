import { entries, search } from "@arture/assets";
import { relatedTo } from "./related";

const SHAPES = entries({ v: 1, sets: [], items: [] });

// shape names that fit an idea ("speed", "romantic dinner"), best first
export async function findShapes(query: string, limit = 8): Promise<string[]> {
  const related = await relatedTo(query);
  const { hits } = search(SHAPES, query, { related }, limit);
  const names = [...hits.map((e) => e.name), ...(related?.shapes.map(([name]) => name) ?? [])];
  return [...new Set(names)].slice(0, limit);
}
