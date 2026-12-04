import { customAlphabet } from "nanoid";

const alphabet = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export const newId = customAlphabet(alphabet, 12);

export function isTmpId(id: string) {
  return id.startsWith("tmp_");
}
