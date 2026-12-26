// the finished design a request on an empty page can begin from, by its occasion. only where one
// was made for just that: anything else is better drawn new
const SHOP = "(?:shop|store|showroom|boutique|clinic|restaurant|caf[eé]|office|salon|bakery|gym)";
const WORDS: [slug: string, words: string][] = [
  ["satyanarayan-puja", "sat[iy]a ?nara[iy]an\\w*|katha|सत्यनारायण|कथा|సత్యనారాయణ|সত্যনারায়ণ"],
  [
    "griha-pravesh",
    "gr[iu]h?a?[ -]?pravesh\\w*|gruhapravesam|house ?warming|vastu (?:puja|shanti)|गृह ?प्रवेश|वास्तु|ગૃહ ?પ્રવેશ",
  ],
  [
    "shop-opening",
    `grand opening|opening ceremony|${SHOP} (?:opening|inauguration|launch)|(?:opening|inauguration|launch) [^.]{0,40}${SHOP}|shub?h?arambh|udghatan|शुभारंभ|उद्घाटन|ઉદ્ઘાટન`,
  ],
  ["ganesh-chaturthi", "ganesh\\w*|ganpati\\w*|ganapat\\w*|vinayak\\w*|गणेश\\w*|गणपती|गणपति|विनायक"],
  ["durga-puja", "durga\\w*|pujo|দুর্গা|শারদ|दुर्गा ?पूजा"],
  [
    "garba-invite",
    "garba|dandiya\\w*|navratri|navaratri|ગરબા|નવરાત્રિ|નવરાત્રી|गरबा|डांडिया|नवरात्रि|नवरात्र",
  ],
  ["dussehra-mela", "duss?eh?ra|dasara|vijaya ?dashami|ramlila|ravan\\w*|दशहरा|विजयादशमी|रामलीला"],
  [
    "diwali-invite",
    "diwali|deepa?[vw]al[iy]|deepotsav|la[kx]shmi (?:puja|pooja)|दिवाली|दीपावली|दीवाली|લક્ષ્મી ?પૂજા|દિવાળી|தீபாவளி|దీపావళి|ದೀಪಾವಳಿ|দীপাবলি",
  ],
  ["holi-invite", "holi|rang ?panchami|dhulandi|होली|હોળી|রঙ|দোল"],
  ["raksha-bandhan", "raksha ?bandhan|rakhi|रक्षा ?बंधन|राखी|રક્ષાબંધન"],
  [
    "makar-sankranti",
    "sankranti|uttarayan\\w*|kite (?:festival|flying)|संक्रांति|ઉત્તરાયણ|సంక్రాంతి|ಸಂಕ್ರಾಂತಿ",
  ],
  ["pongal-invite", "pongal|பொங்கல்"],
  ["onam-invite", "onam|thiruvonam|onasadya|ഓണം|ഓണ"],
  ["janmashtami", "janmashtami|janamashtami|gokulashtami|dahi ?handi|जन्माष्टमी|दही ?हांडी|જન્માષ્ટમી"],
  ["gurpurab", "gurpurab|gurupurab|guru ?nanak\\w*|prakash ?parv|ਗੁਰਪੁਰਬ|ਪ੍ਰਕਾਸ਼"],
  ["baisakhi-mela", "[bv]aisakhi|ਵਿਸਾਖੀ|ਵੈਸਾਖੀ|बैसाखी|वैसाखी"],
  ["eid-invite", "eid|iftar|ramadan|ramzan|عید|عيد|ईद|इफ़?्तार|ঈদ"],
  ["dinosaur-party", "dino|dinosaurs?"],
];
const INDIAN =
  "indian|hindu|marathi|gujarati|rajasthani|punjabi|bengali|tamil|telugu|kannada|hindi|vivah|viv[aā]h|shaadi|shadi|lagna|mandap|haldi|mehn?di|sangeet|baraat|विवाह|शादी|लग्न|વિવાહ|લગ્ન";
const WEDDING = "weddings?|marriage|vivah|shaadi|shadi|lagna|विवाह|शादी|लग्न|વિવાહ|લગ્ન";
// letters of any script end a word, which \b does not know
const has = (text: string, words: string) =>
  new RegExp(`(?<![\\p{L}\\p{M}])(?:${words})(?![\\p{L}])`, "iu").test(text);

// a slide, a story or a square is laid out anew
const SHAPED =
  "stor(?:y|ies)|reels?|square|instagram|insta|facebook|linkedin|thumbnail|banners?|slides?|deck|presentation|landscape";
// and so is a thought, a sale or a card of another kind. said first: later it may be in an address
const OTHER =
  "posts?|status|menus?|logo|(?:visiting|business|greeting|thank you) cards?|certificates?|cover|sales?|offers?|discounts?|\\d+ ?% off|happy|wish(?:es|ing)?|greetings?|quotes?|patterns?|wallpaper|illustration|stickers?";
// they have a picture of the page in mind already
const OWN_IDEA =
  "minimal\\w*|only (?:type|text|words)|typographic|no (?:picture|image|illustration|photo)s?|from scratch|black and white|modern";
const GROWN =
  "mum|mom|mother|dad|father|husband|wife|grand\\w+|uncle|aunt|boss|colleague|(?:1[3-9]|[2-9]\\d)(?:th|st|nd|rd)|turn(?:s|ing) (?:1[3-9]|[2-9]\\d)|(?:sweet )?sixteen|eighteen\\w*|twenty\\w*|thirt\\w*|fort\\w*|fift\\w*|sixt\\w*|sevent\\w*|eight\\w*";

export function startFor(text: string): string | undefined {
  const [ask = ""] = text.split(/[.,:;\n]/);
  if (has(text, SHAPED) || has(text, OWN_IDEA) || has(ask, OTHER)) return undefined;
  const slug = WORDS.find(([, words]) => has(text, words))?.[0];
  if (slug) return slug;
  if (has(text, "birthday|जन्मदिन|वाढदिवस"))
    return has(text, GROWN) ? undefined : "balloon-birthday";
  if (!has(text, WEDDING) || has(text, "anniversary")) return undefined;
  return has(text, INDIAN) ? "shubh-vivah" : "garden-wedding";
}
