// three designers take the same brief from different ends, so the options differ in idea and
// not just in colour; everything past the starting point is theirs to choose
export const APPROACHES = {
  type: {
    label: "Type",
    start:
      "Make the words themselves the picture. No photo. Find the one word, number or letter that carries this and let its scale, crop, stacking or arrangement say what the piece is about.",
  },
  photo: {
    label: "Photo",
    start:
      "Build it around one striking photo. Search until you find the right one, then make it yours through crop, colour, mask or type crossing it.",
  },
  drawn: {
    label: "Drawn",
    start:
      "Illustrate it yourself with paths, ellipses and gradients. No photo. Draw one memorable image that could only belong to this brief, with real shape, light and depth, and set the type into its world.",
  },
} as const;
export type Approach = keyof typeof APPROACHES;
export const APPROACH_IDS = Object.keys(APPROACHES) as [Approach, ...Approach[]];
