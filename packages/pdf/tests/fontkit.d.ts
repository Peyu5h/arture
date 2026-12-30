declare module "fontkit/core" {
  export function create(bytes: Uint8Array): unknown;
  export function registerFormat(format: unknown): void;
}
declare module "fontkit/formats/TTFFont" {
  export const TTFFont: unknown;
}
