// size in pixels of every photo of the posters, by its file name; who took them is in NOTICE.txt
// things with nothing behind them, in /templates/cut
export const CUTS = {
  biryani: [1150, 1189],
  "brass-lamp": [622, 1250],
  curry: [1150, 826],
  "cut-mango": [1150, 1231],
  devi: [988, 1250],
  earrings: [797, 1250],
  feather: [1150, 893],
  flag: [886, 1250],
  "ganesh-red": [1150, 1237],
  "ganesh-royal": [968, 1250],
  "kaju-katli": [1035, 1020],
  krishna: [473, 1250],
  "laddu-plate": [997, 963],
  marigold: [827, 824],
  moon: [313, 307],
  "rakhi-tray": [1150, 1049],
  shiva: [963, 1250],
  thali: [1150, 954],
} satisfies Record<string, [w: number, h: number]>;
// whole pictures, in /templates/photos
export const PHOTOS = {
  "diya-hands": [1350, 1901],
  "diya-tray": [1800, 1200],
  "durga-gold": [1250, 1751],
  "durga-profile": [1250, 1875],
  "feather-close": [1800, 1200],
  "ganesh-face": [1800, 1200],
  "holi-bowls": [1800, 1200],
  "holi-crowd": [1800, 1200],
  "holi-smoke": [1800, 1139],
  jalebi: [1350, 2025],
  "leaf-meal": [1250, 1250],
  lingam: [1350, 1800],
  "peacock-tail": [1250, 1875],
} satisfies Record<string, [w: number, h: number]>;
