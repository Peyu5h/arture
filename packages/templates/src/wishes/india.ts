import { set } from "./set";

export const INDIA = [
  ...set(
    "India",
    () => import("./marks"),
    `
tilak | A tilak for my brother | Bhai Dooj | portrait | minimal | Hindi | bhai dooj sister brother rice kumkum simple
footprints | Lakshmi's footprints | Dhanteras | portrait | minimal | Hindi | dhanteras lakshmi pag door gold home
arrowLine | Ram Navami on the arrow | Ram Navami | portrait | bold | Hindi | ram navami bow dhanush lettering mandir
curd | Govinda aala re | Janmashtami | portrait | playful | Marathi | dahi handi matki govinda krishna lettering
gamosa | Bihu woven in red | Bihu | portrait | traditional | Assamese | bohag bihu rongali gamosa cloth lettering
pookalam | Marigold pookalam | Onam | portrait | traditional | Malayalam, English | kerala flowers photo rangoli
tastes | Six tastes of Ugadi | Ugadi | portrait | playful | Telugu | pachadi yugadi bowls food
shiuli | Shiuli on red | Durga Puja | portrait | traditional | Bengali | sharodiya durga pujo flowers sheuli
lastPage | Last page of the year | New Year | portrait | bold | English | calendar 31 december 1 january
kitePage | The whole page a kite | Uttarayan | square | playful | Gujarati | kite patang makar sankranti kai po che
`,
  ),
  ...set(
    "India",
    () => import("./night"),
    `
sparkler | New Year with a sparkler | New Year | portrait | editorial | English | 2028 photo night light written
roof | Garba from the roof | Navratri | portrait | bold | Gujarati | dandiya dance circle aerial lamp skirts
visarjan | Until next year, Bappa | Ganesh Chaturthi | portrait | bold | Marathi | visarjan ganpati photo water farewell mandal
hill | Jai Hind on the hill | Independence Day | portrait | minimal | Hindi | 15 august flag photo sky
temple | Radha Krishna in the temple | Janmashtami | portrait | traditional | Hindi | photo krishna idol gold
`,
  ),
  ...set(
    "India",
    () => import("./written"),
    `
lampWord | Diwali written in lamps | Diwali | portrait | bold | Hindi | deepavali diya floor night lettering
thrown | Holi in thrown colour | Holi | portrait | bold | Hindi | gulal powder photo lettering bura na mano
thread | Rakhi and its thread | Raksha Bandhan | square | editorial | Hindi | rakhi photo bhai brother sister night
firstMoon | First moon of Eid | Eid | story | editorial | Urdu | chaand photo sky moon
parade | Parade from above | Republic Day | portrait | bold | Hindi | 26 january people crowd tricolour aerial
arch | Eid through the arch | Eid | portrait | luxury | Hindi | mosque photo dusk dome
`,
  ),
  ...set(
    "India",
    () => import("./lamps"),
    `
hands | Light in your hands | Diwali | portrait | editorial | Hindi | deepavali photo lamp night calm
tray | Lamps in every window | Diwali | portrait | editorial | Hindi, English | deepavali photo thali magazine
mithai | Diwali mithai boxes | Diwali | square | retro | English | deepavali photo sweets shop offer price
`,
  ),
  ...set(
    "India",
    () => import("./stage"),
    `
royal | Morya! | Ganesh Chaturthi | portrait | bold | Marathi | ganpati ganesha idol photo cut out mandal
ash | Shiv | Maha Shivaratri | portrait | editorial | Hindi | shiva statue photo big type
hamper | Rakhi hampers | Raksha Bandhan | square | playful | English | rakhi photo shop offer price sweets gift
leafMeal | Onam sadya lunch | Onam | portrait | editorial | Malayalam, English | photo kerala feast leaf lunch passes
`,
  ),
  ...set(
    "India",
    () => import("./folk"),
    `
warli | Warli lamps | Diwali | portrait | traditional | Hindi | deepavali folk art tribal dance village
mithila | Basant Panchami swans | Vasant Panchami | portrait | traditional | Hindi | saraswati puja madhubani folk art swan lotus
riso | Uttarayan print | Uttarayan | portrait | retro | English, Gujarati | makar sankranti kite riso print society terrace
`,
  ),
  ...set(
    "India",
    () => import("./cloth"),
    `
kolam | Kolam on a red floor | Pongal | portrait | traditional | Tamil | rangoli rice powder dots line
kasavu | Kasavu gold | Onam | portrait | luxury | Malayalam, English | kerala sari cloth weave calm
block | Block print rakhi | Raksha Bandhan | square | traditional | Hindi, English | rakhi ajrakh cloth pattern
`,
  ),
  ...set(
    "India",
    () => import("./print"),
    `
news | Free since 1947 | Independence Day | a4 | retro | English, Hindi | 15 august newspaper front page flag photo society
stamps | Stamps for 26 January | Republic Day | portrait | retro | English, Hindi | postage stamp collage lotus mountain gate
label | Sparkler box | Diwali | square | retro | Hindi, English | deepavali fireworks matchbox label print
ticket | Garba pass | Navratri | portrait | retro | Gujarati, English | dandiya ticket event night
`,
  ),
  ...set(
    "India",
    () => import("./shine"),
    `
dhanteras | Dhanteras gold | Dhanteras | portrait | luxury | Hindi, English | diwali jewellery photo earrings shop offer
karwa | Moon through the sieve | Karwa Chauth | portrait | luxury | Hindi | moon photo fast wife husband
studio | Vakratunda Mahakaya | Ganesh Chaturthi | square | editorial | Hindi, English | ganpati ganesha idol photo studio
katli | Dear bhai | Bhai Dooj | square | playful | English | bhau beej brother sister sweets photo funny
toran | Marigold toran | Gudi Padwa | portrait | traditional | Marathi | new year maharashtra flowers mango leaves photo
`,
  ),
  ...set(
    "India",
    () => import("./layers"),
    `
paperRangoli | Rangoli in layers | Diwali | portrait | bold | English, Hindi | deepavali paper cut depth shadow
fifteen | Fifteen, in card | Independence Day | portrait | bold | English, Hindi | 15 august tricolour torn paper cut
lino | Ravan in lino | Dussehra | portrait | retro | Hindi, English | vijayadashami ten heads woodcut print ramlila
`,
  ),
  ...set(
    "India, Nepal",
    () => import("./powder"),
    `
cloud | Burst of Holi | Holi | portrait | bold | English, Hindi | photo colours crowd society party
grid | Holi, three bowls | Holi | portrait | minimal | English, Hindi | photo gulal colours modern
rave | Rang Barse live | Holi | story | bold | English | photo music dhol party event tickets
`,
  ),
  ...set(
    "India",
    () => import("./idols"),
    `
face | Bappa up close | Ganesh Chaturthi | story | luxury | Marathi | ganpati ganesha idol photo
gold | Shubho Mahashtami | Durga Puja | portrait | traditional | Bengali | goddess idol photo navratri
lingam | Har Har Mahadev | Maha Shivaratri | portrait | editorial | Hindi | shiva photo night vigil
devi | Jai Mata Di, out front | Navratri | portrait | bold | Hindi | durga goddess idol photo cut out garland
profile | Shubho Bijoya | Durga Puja | story | luxury | Bengali | goddess face photo dussehra dashami
bird | Radhe Radhe | Janmashtami | portrait | editorial | English | krishna peacock photo shop
`,
  ),
  ...set(
    "India",
    () => import("./ganesh"),
    `
pandal | Ganpati pandal | Ganesh Chaturthi | portrait | traditional | Marathi | ganesha idol lights
sweets | Modak for Bappa | Ganesh Chaturthi | square | playful | Marathi | ganpati sweets
`,
  ),
  ...set(
    "India",
    () => import("./navratri"),
    `
pujo | Durga Pujo | Durga Puja | portrait | editorial | Bengali | goddess durga face alpona navratri
`,
  ),
  ...set(
    "India",
    () => import("./harvest"),
    `
kiteSky | Kites over the roofs | Makar Sankranti | portrait | playful | Hindi, Marathi | uttarayan kite sky rooftops
kaiPoChe | Kai po che! | Uttarayan | square | bold | Gujarati, English | makar sankranti kite spool big type
lohri | Lohri fire | Lohri | portrait | luxury | Punjabi, English | bonfire dhol drum night
pongalPot | Pongalo Pongal | Pongal | square | bold | Tamil | pot rice sugarcane harvest
pongalKolam | Pongal kolam | Pongal | portrait | minimal | English, Tamil | rangoli line harvest modern
onamBoat | Onam boat race | Onam | portrait | editorial | Malayalam, English | vallam kali snake boat palms kerala
onamFeast | Onam flowers and feast | Onam | square | traditional | English, Malayalam | pookalam sadya banana leaf kerala
`,
  ),
  ...set(
    "India",
    () => import("./spring"),
    `
padwa | Gudi Padwa | Gudi Padwa | portrait | traditional | Marathi | new year gudi maharashtra
ugadi | Ugadi | Ugadi | square | minimal | Telugu, Kannada, English | yugadi new year mango leaves
baisakhi | Baisakhi | Baisakhi | portrait | bold | Punjabi, English | vaisakhi harvest wheat dhol
`,
  ),
  ...set(
    "India, Bangladesh",
    () => import("./spring"),
    `
boishakh | Shubho Noboborsho | Poila Boishakh | square | editorial | Bengali | bengali new year alpona sun
`,
  ),
  ...set(
    "India",
    () => import("./east"),
    `
bihu | Bohag Bihu | Bihu | portrait | traditional | Assamese, English | rongali assam dhol new year weave
vishu | Vishu | Vishu | portrait | traditional | Malayalam, English | kerala new year kani konna flowers
chhath | Chhath Puja | Chhath Puja | portrait | editorial | Hindi, English | bihar sun river offering
`,
  ),
  ...set(
    "India",
    () => import("./shiva"),
    `
shiva | Maha Shivaratri | Maha Shivaratri | portrait | editorial | Hindi | shiva trident mountain moon
shivaCalm | Om Namah Shivaya | Maha Shivaratri | square | minimal | Hindi, English | shiva calm modern
ramNavami | Ram Navami | Ram Navami | portrait | bold | Hindi | ram bow arrow sun garland
`,
  ),
  ...set(
    "India",
    () => import("./faith"),
    `
gurpurab | Gurpurab lights | Gurpurab | portrait | luxury | Punjabi, English | guru nanak jayanti sikh gurdwara lamps
`,
  ),
  ...set(
    "India, Nepal",
    () => import("./faith"),
    `
buddha | Buddha Purnima | Buddha Purnima | portrait | minimal | Hindi, English | vesak buddha jayanti lotus bodhi leaf
`,
  ),
];
