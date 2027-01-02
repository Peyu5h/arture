import { set } from "./set";

export const INDIA = [
  ...set(
    "India",
    () => import("./diwali"),
    `
night | Diwali night | Diwali | portrait | luxury | Hindi | deepavali lamps city fireworks houses
word | Happy Diwali | Diwali | square | bold | Hindi, English | deepavali lamp big type
paper | Diwali paper cut | Diwali | story | minimal | English, Hindi | deepavali lantern calm modern
family | Diwali from our family | Diwali | portrait | traditional | Hindi, English | deepavali photo frame garland
`,
  ),
  ...set(
    "India, Nepal",
    () => import("./holi"),
    `
splashes | Happy Holi splash | Holi | square | bold | English, Hindi | colours powder paint big type
bowls | Holi hai | Holi | portrait | playful | Hindi | colours gulal bowls
hands | Holi hands | Holi | portrait | minimal | English | colours handprints calm modern
spray | Rang barse | Holi | story | bold | Hindi, English | colours water pichkari
`,
  ),
  ...set(
    "India",
    () => import("./ganesh"),
    `
pandal | Ganpati pandal | Ganesh Chaturthi | portrait | traditional | Marathi | ganesha idol lights
line | Ganesha in one line | Ganesh Chaturthi | square | minimal | English, Hindi | ganpati drawing calm modern
sweets | Modak for Bappa | Ganesh Chaturthi | square | playful | Marathi | ganpati sweets
home | Ganpati at home | Ganesh Chaturthi | portrait | luxury | Marathi, English | ganesha idol family gold
`,
  ),
  ...set(
    "India",
    () => import("./navratri"),
    `
garba | Garba night | Navratri | portrait | bold | Gujarati, English | dandiya sticks dance mirror work
nine | Nine nights | Navratri | square | minimal | Hindi, English | nine colours stripes modern
shakti | Jai Mata Di | Navratri | story | luxury | Hindi | durga trident lotus sun
pujo | Durga Pujo | Durga Puja | portrait | editorial | Bengali | goddess durga face alpona navratri
dance | My Navratri | Navratri | story | playful | Gujarati, English | garba photo frame
`,
  ),
  ...set(
    "India",
    () => import("./autumn"),
    `
dussehraArrow | Vijayadashami | Dussehra | portrait | bold | Hindi | ravan ten heads bow arrow fire
dussehraMark | Dussehra, one arrow | Dussehra | square | minimal | English | vijayadashami bow modern calm
rakhiThread | Raksha Bandhan thread | Raksha Bandhan | square | traditional | Hindi, English | rakhi brother sister
rakhiPair | Brother and sister | Raksha Bandhan | portrait | playful | English, Hindi | rakhi photo frame two
handi | Dahi handi | Janmashtami | portrait | playful | Marathi | krishna govinda pot friends pyramid
krishna | Flute and feather | Janmashtami | square | luxury | English, Hindi | krishna peacock moon night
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
  ...set(
    "India, Pakistan, Bangladesh",
    () => import("./eid"),
    `
eidMoon | Eid moon | Eid | portrait | luxury | Hindi, Urdu, English | eid mubarak ramadan mosque lantern night
eidTiles | Eid Mubarak tiles | Eid | square | traditional | Urdu, English | ramadan geometric star pattern
`,
  ),
  ...set(
    "India",
    () => import("./nation"),
    `
republic | Republic Day | Republic Day | portrait | editorial | English, Hindi | 26 january gate tricolour ribbon doves
republicCalm | Republic Day dove | Republic Day | square | minimal | English | 26 january peace modern
freedomType | Freedom | Independence Day | square | bold | English, Hindi | 15 august tricolour brush big type
freedomKites | 15 August kites | Independence Day | story | playful | Hindi, English | tricolour sky
freedomPhoto | My Independence Day | Independence Day | square | civic | English, Hindi | 15 august photo frame name status
`,
  ),
];
