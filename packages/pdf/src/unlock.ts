import { EncryptedPDFError, PDFDocument } from "@cantoo/pdf-lib";
import { sweep } from "./sweep";

export class Locked extends Error {}

// the file without its protection, or as it is when it has none. many files are protected against
// changes only and open without a password. throws when the password is not right
export async function unlock(bytes: Uint8Array, password = "") {
  try {
    await PDFDocument.load(bytes, { updateMetadata: false });
    return bytes;
  } catch (e) {
    if (!(e instanceof EncryptedPDFError)) throw e;
  }
  const doc = await PDFDocument.load(bytes, { password, updateMetadata: false }).catch(() => {
    throw new Locked("This file needs its password");
  });
  sweep(doc);
  return doc.save({ useObjectStreams: true, updateFieldAppearances: false });
}
