let probe: CanvasRenderingContext2D | null = null;
// a context to measure words with, never drawn on
export const measure = () => {
  probe ??= document.createElement("canvas").getContext("2d")!;
  return probe;
};
