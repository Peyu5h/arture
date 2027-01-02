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
  ...set(
    "United States, United Kingdom, Canada",
    () => import("./americas"),
    `
halloween | Trick or treat | Halloween | portrait | playful | English | pumpkin ghost bats october scary kids
boo | Boo | Halloween | square | minimal | English | ghost october big type
`,
  ),
  ...set(
    "Mexico",
    () => import("./americas"),
    `
muertos | Dia de Muertos | Day of the Dead | portrait | traditional | Spanish | mexico sugar skull calavera marigold paper
grito | Viva Mexico | Independence Day | square | bold | Spanish | 16 septiembre cactus cut paper
`,
  ),
  ...set(
    "Everywhere",
    () => import("./seasons"),
    `
easter | Easter rabbit | Easter | portrait | playful | English | eggs bunny spring kids
valentine | You, always | Valentine's Day | portrait | minimal | English | love heart february couple
valentinePhoto | My favourite person | Valentine's Day | story | playful | English | love heart photo frame couple anniversary
mothers | Thank you, Ma | Mother's Day | portrait | editorial | English | mom mum flowers tulips love
womensDay | Eighth of March | Women's Day | square | bold | English | international women photo frames team
earthDay | One earth | Earth Day | square | civic | English | environment plant tree green planet
`,
  ),
  ...set(
    "Brazil",
    () => import("./americas"),
    `
carnaval | Carnaval | Carnival | portrait | playful | Portuguese | brazil rio mask feathers confetti party
`,
  ),
  ...set(
    "United States, Canada",
    () => import("./americas"),
    `
thanksgiving | Grateful and fed | Thanksgiving | square | editorial | English | maple leaves autumn fall dinner
`,
  ),
  ...set(
    "Everywhere",
    () => import("./mideast"),
    `
hanukkah | Hanukkah lights | Hanukkah | portrait | luxury | English | chanukah menorah candles festival of lights
`,
  ),
  ...set(
    "Ireland, United States",
    () => import("./seasons"),
    `
patrick | Lucky clover | St Patrick's Day | square | bold | English | irish shamrock green 17 march
`,
  ),
];

export const CHINA = [
  ...set(
    "China, Taiwan, Singapore, Malaysia",
    () => import("./china"),
    `
springNight | Spring Festival lanterns | Lunar New Year | portrait | traditional | Chinese, English | chinese new year red lantern cloud
luck | The word for luck | Lunar New Year | square | minimal | Chinese | chinese new year fu door paper big type
goatYear | Year of the Goat | Lunar New Year | portrait | editorial | Chinese, English | chinese new year 2027 sheep blossom zodiac
fortune | Gong xi fa cai | Lunar New Year | story | playful | Chinese | chinese new year ingot firecracker red envelope money
midAutumn | Mid-Autumn moon | Mid-Autumn Festival | portrait | luxury | Chinese, English | zhongqiu moon cake night family
boats | Dragon boats | Dragon Boat Festival | square | editorial | Chinese, English | duanwu river race rice dumpling zongzi
lanterns | Lantern Festival night | Lantern Festival | story | luxury | Chinese, English | yuanxiao sky lantern night
`,
  ),
  ...set(
    "China",
    () => import("./china"),
    `
october | First of October | National Day | square | bold | Chinese | china fireworks
`,
  ),
];

export const SOUTH_ASIA = [
  ...set(
    "Nepal",
    () => import("./nepal"),
    `
dashain | Dashain blessing | Dashain | portrait | traditional | Nepali | vijaya dashami tika jamara plate
dashainKites | Dashain aayo | Dashain | square | playful | Nepali | vijaya dashami kite mountain himalaya
tihar | Shubha Tihar | Tihar | story | luxury | Nepali | deepawali lamps rangoli night
kukur | Kukur Tihar | Tihar | square | playful | Nepali | dog day garland tika
newYear | Nepali New Year | New Year | portrait | editorial | Nepali | nava varsha 2084 mountains prayer flags
teej | Haritalika Teej | Teej | portrait | traditional | Nepali | women photo frame
`,
  ),
  ...set(
    "Pakistan",
    () => import("./pakistan"),
    `
ramadan | Ramadan lantern | Ramadan | portrait | traditional | Urdu, English | ramzan iftar lantern dates arch
truckEid | Truck art Eid | Eid | portrait | playful | Urdu, English | eid mubarak painted flowers folk colourful
chaandRaat | Chaand Raat | Chaand Raat | story | luxury | Urdu, English | eid mehndi henna hands moon night
azadi | Jashn-e-Azadi | Independence Day | portrait | editorial | Urdu, English | 14 august pakistan minaret moon star night
azadiPhoto | My 14 August | Independence Day | square | civic | Urdu | pakistan photo frame name status
`,
  ),
];

export const VIETNAM = [
  ...set(
    "Vietnam",
    () => import("./vietnam"),
    `
peach | Chúc Mừng Năm Mới | Lunar New Year | portrait | editorial | Vietnamese | tet peach blossom new year
apricot | Tết with apricot blossom | Lunar New Year | story | retro | Vietnamese | tet new year mai big type
goatYear | Xuân Đinh Mùi | Lunar New Year | square | playful | Vietnamese | tet 2027 goat zodiac new year
cakes | Tết together | Lunar New Year | portrait | traditional | Vietnamese | tet banh chung square cake family
trungThu | Trung Thu lanterns | Mid-Autumn Festival | portrait | playful | Vietnamese | star lantern moon children night
women | Twentieth of October | Women's Day | square | minimal | Vietnamese | vietnamese women lotus hat flowers
nationalDay | Second of September | National Day | portrait | bold | Vietnamese | vietnam quoc khanh star
`,
  ),
];
