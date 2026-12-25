import { type Options, type Result, search } from "@arture/search";
import { INDEX } from "./index.gen";

// templates by what they are for, what they look like and what they say. hits carry the slug
export const findTemplates = (query: string, options?: Options): Result =>
  search(INDEX, query, options);
