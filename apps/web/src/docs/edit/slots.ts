import type { Marked } from "../comments/layer";
import type { Proposal } from "../write/proposal";
import { late } from "./late";

// before every other key, so that escape and enter answer it
export const proposals = late<Proposal>("proposals", 1200);
export const comments = late<Marked>("comments");
