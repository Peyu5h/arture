import { set } from "./set";

export const ASIA = [
  ...set(
    "Thailand",
    () => import("./seasia"),
    `
songkran | Songkran splash | Songkran | square | playful | Thai, English | thai new year water elephant
loyKrathong | Loy Krathong river | Loy Krathong | story | luxury | Thai, English | thai lantern lotus candle night
`,
  ),
  ...set(
    "Iran, Afghanistan, Tajikistan",
    () => import("./mideast"),
    `
nowruz | Nowruz table | Nowruz | portrait | playful | Persian, English | persian new year haft sin goldfish hyacinth spring
nowruzTile | Nowruz in blue | Nowruz | square | traditional | Persian | persian new year tulip tile
`,
  ),
  ...set(
    "Japan",
    () => import("./eastasia"),
    `
newYearSun | First sunrise | New Year | portrait | minimal | Japanese | shogatsu akemashite fan sun
darumaLuck | Daruma new year | New Year | square | playful | English | japan doll luck resolution
kodomo | Koinobori | Children's Day | portrait | playful | English | japan carp fish flag may 5 kids
hanami | Hanami | Hanami | story | minimal | English | japan cherry blossom sakura spring picnic invite
`,
  ),
  ...set(
    "United Arab Emirates, Saudi Arabia, Egypt",
    () => import("./mideast"),
    `
eidArabic | Eid in kufic | Eid | square | minimal | Arabic | eid mubarak moon big type calligraphy
ramadanArabic | Ramadan kareem | Ramadan | story | luxury | Arabic, English | fanous lantern mosque night
`,
  ),
  ...set(
    "South Korea",
    () => import("./eastasia"),
    `
seollal | Seollal pouch | Lunar New Year | portrait | traditional | Korean | korean new year luck pouch
chuseok | Chuseok moon | Chuseok | square | editorial | Korean, English | korean harvest moon songpyeon thanksgiving
`,
  ),
  ...set(
    "Turkey",
    () => import("./mideast"),
    `
bayram | İyi Bayramlar | Eid | portrait | editorial | Turkish | bayram ramazan kurban blue bead nazar
`,
  ),
  ...set(
    "Sri Lanka",
    () => import("./southasia"),
    `
vesak | Vesak lanterns | Vesak | portrait | luxury | Sinhala, English | buddha purnima full moon paper lantern
avurudu | Aluth Avurudu | New Year | square | traditional | Sinhala, English | sinhala tamil new year april sun lily
`,
  ),
  ...set(
    "Indonesia, Malaysia, Singapore",
    () => import("./seasia"),
    `
lebaran | Hari Raya ketupat | Eid | portrait | traditional | Indonesian | idul fitri lebaran eid mubarak rice cake
`,
  ),
  ...set(
    "Philippines",
    () => import("./seasia"),
    `
paskong | Maligayang Pasko | Christmas | portrait | playful | Filipino | parol star lantern xmas lights
`,
  ),
  ...set(
    "Bangladesh",
    () => import("./southasia"),
    `
eidBangla | Eid in Bangla | Eid | square | luxury | Bengali | eid mubarak moon lantern
bijoy | Bijoy Dibosh | Victory Day | portrait | bold | Bengali | 16 december bangladesh sun rice field birds
`,
  ),
  ...set(
    "Indonesia",
    () => import("./seasia"),
    `
merdeka | Dirgahayu Indonesia | Independence Day | square | bold | Indonesian | 17 agustus big type
`,
  ),
  ...set(
    "Malaysia",
    () => import("./seasia"),
    `
hariMerdeka | Selamat Hari Merdeka | Independence Day | portrait | bold | Malay | 31 ogos malaysia star stripes
`,
  ),
];
