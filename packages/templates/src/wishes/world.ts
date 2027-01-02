import { set } from "./set";

export const WORLD = [
  ...set(
    "Everywhere",
    () => import("./winter"),
    `
treeNight | Christmas night | Christmas | portrait | luxury | English | xmas tree snow moon
baubles | Merry and bright | Christmas | square | bold | English | xmas baubles big type
starPhoto | Christmas star | Christmas | portrait | playful | English | xmas photo frame paper star bells
yearBold | New Year in four tiles | New Year | square | bold | English | 2028 numbers big type
yearNight | New Year fireworks | New Year | story | luxury | English | 2028 city night
yearHindi | Nav varsh | New Year | portrait | minimal | Hindi, English | sunrise calm
`,
  ),
];
