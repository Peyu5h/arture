// what people type and the drawings that answer it, judged by name only. written before tuning
export const QUERIES: [query: string, right: RegExp][] = [
  [
    "celebration",
    /party|confetti|balloon|cake|firework|firecracker|champagne|cheers|clinking|gift|bunting|trophy|tada|sparkler|toast/,
  ],
  [
    "money",
    /money|coin|cash|dollar|bank|wallet|currency|euro|rupee|yen|pound|bill|credit-card|piggy|savings|banknote/,
  ],
  ["sustainability", /leaf|recycl|plant|seed|sprout|eco|tree|wind|solar|earth|globe|green|herb/],
  [
    "speed",
    /speed|gauge|rocket|fast|racing|race|run|lightning|bolt|dash|stopwatch|timer|tachometer|zap/,
  ],
  [
    "romantic dinner",
    /wine|candle|heart|rose|dinner|couple|restaurant|fork|cutlery|champagne|kiss|love|plate|glass/,
  ],
  [
    "back to school",
    /school|backpack|book|pencil|graduation|student|teacher|notebook|ruler|bus|bag|chalkboard|apple/,
  ],
  [
    "danger",
    /warning|alert|skull|hazard|danger|radioactive|biohazard|bomb|fire|toxic|triangle|caution|shark|snake/,
  ],
  [
    "teamwork",
    /team|people|handshake|users|collab|group|puzzle|hands|community|friends|org|person/,
  ],
  ["launch", /rocket|launch|space|plane|megaphone|ship|satellite/],
  ["growth", /trend|chart|plant|seed|sprout|arrow-up|up|growth|stairs|increas|graph|tree|leaf|bar/],
  [
    "calm",
    /lotus|leaf|spa|yoga|moon|meditat|wave|feather|relieved|candle|zen|sleep|bath|dove|cloud|relax|peace/,
  ],
  [
    "luxury",
    /diamond|crown|gem|ring|gold|watch|jewel|champagne|wine|yacht|premium|star|necklace|perfume/,
  ],
  [
    "healthy food",
    /salad|apple|carrot|avocado|broccoli|vegetable|fruit|leaf|bowl|food|nutrition|banana|grape|milk|egg|meal/,
  ],
  [
    "fitness",
    /dumbbell|barbell|gym|run|weight|bike|bicycl|yoga|exercise|muscle|biceps|stretch|treadmill|jump|heart-rate|activity|karate|swim|sport/,
  ],
  [
    "summer vacation",
    /beach|sun|palm|umbrella|luggage|suitcase|plane|island|swim|wave|ice-cream|sailboat|camp|tent|surf|travel|coconut|sea/,
  ],
  [
    "winter",
    /snow|ski|mitten|scarf|coat|ice|glove|freez|temperature|cold|christmas|tree|jacket|sled/,
  ],
  [
    "new year party",
    /firework|firecracker|champagne|party|confetti|calendar|cheers|clock|sparkler|balloon|clinking|countdown|disco|lantern/,
  ],
  [
    "wedding",
    /ring|heart|bride|veil|tuxedo|bouquet|church|cake|couple|love|dress|wedding|kiss|flower|bell|mandala|kalash|flourish|arch/,
  ],
  [
    "baby shower",
    /baby|stroller|bottle|pacifier|teddy|gift|rattle|duck|balloon|cradle|carriage|child|crib|bear/,
  ],
  [
    "real estate",
    /house|home|building|key|apartment|door|city|estate|office|sign|contract|cottage/,
  ],
  ["coffee shop", /coffee|cup|mug|tea|cafe|croissant|bean|store|shop|donut|cake|cookie|espresso/],
  [
    "music festival",
    /music|guitar|microphone|note|speaker|drum|headphone|ticket|tent|crowd|trumpet|disco|vinyl|piano|violin|saxophone|dance|dancing|album|radio|concert/,
  ],
  [
    "movie night",
    /film|movie|popcorn|clapper|camera|cinema|ticket|video|projector|tv|television|moon|glasses-3d|theater/,
  ],
  [
    "gaming",
    /game|controller|joystick|dice|die|pad|arcade|alien|puzzle|chess|sword|ghost|vr|pacman|console|nintendo|xbox|playstation|device/,
  ],
  ["pets", /dog|cat|paw|bone|rabbit|hamster|fish|bird|poodle|puppy|kitten|parrot|turtle|pet|bowl/],
  [
    "grand opening",
    /ribbon|balloon|scissors|store|door|confetti|party|gift|bunting|megaphone|champagne|shop|celebrat|open|sign/,
  ],
  ["discount", /percent|discount|tag|sale|coupon|ticket|badge|burst|price|voucher|gift/],
  [
    "delivery",
    /truck|package|box|parcel|scooter|van|bike|delivery|motorcycle|courier|mail|plane|bicycle|shipment|pizza/,
  ],
  [
    "cyber security",
    /lock|shield|key|fingerprint|password|security|virus|firewall|bug|spy|detective|scan|vault|guard|hack/,
  ],
  [
    "innovation",
    /bulb|idea|rocket|brain|atom|flask|gear|cog|robot|star|sparkle|chip|circuit|tube|microscope|puzzle|telescope|design/,
  ],
  [
    "science",
    /flask|atom|microscope|test-tube|dna|beaker|telescope|molecule|scientist|magnet|planet|alembic|petri|tube|chemi|lab|experiment|biology|satellite/,
  ],
  [
    "medical checkup",
    /stethoscope|doctor|heart|pulse|hospital|syringe|thermometer|pill|health|medic|nurse|blood|clinic|ambulance|cross|tooth|report|patient|first-aid|dental|diagnos/,
  ],
  [
    "law",
    /gavel|scale|balance|justice|judge|court|law|section|police|contract|certificate|bank|building-government|book|legal|handcuffs/,
  ],
  [
    "we are hiring",
    /briefcase|user-search|handshake|person|resume|user|people|id|badge|job|megaphone|contract|office|worker|curriculum|cv|search/,
  ],
  [
    "cleaning service",
    /broom|spray|bucket|soap|vacuum|sponge|wash|clean|bubble|sparkle|mop|brush|laundry|dustbin|trash|disinfect|glove|basket/,
  ],
  [
    "halloween",
    /pumpkin|ghost|bat|skull|spider|candy|witch|zombie|vampire|jack-o|bone|coffin|moon|web|mask|cat|skeleton|scream|ogre|goblin/,
  ],
  ["rainy day", /rain|umbrella|cloud|drop|storm|puddle|boot|coat|water|thunder/],
  [
    "navigation",
    /map|compass|pin|location|route|gps|direction|sign|arrow|globe|road|path|navigat|lighthouse|flag|boat|marker/,
  ],
  [
    "productivity",
    /check|task|list|calendar|clock|timer|hourglass|target|chart|clipboard|todo|calender|alarm|kanban|note|bolt|gauge|progress/,
  ],
  [
    "breaking news",
    /news|megaphone|newspaper|broadcast|tv|microphone|antenna|radio|bell|alert|television|press|satellite|camera|speaker|announc|warning/,
  ],
  ["charity", /heart|hand|donat|gift|ribbon|coin|piggy|dove|help|money|box|care|hug|lifebuoy/],
  [
    "victory",
    /trophy|medal|crown|flag|podium|star|peace|laurel|victory|award|champion|winner|cup|ribbon|rosette|celebrat|hand|1st|goal|muscle/,
  ],
  [
    "good luck",
    /clover|horseshoe|crossed|dice|star|beetle|ladybug|ladybird|cat|coin|slot|rainbow|wish|leaf|four|thumb|fortune/,
  ],
  [
    "ocean",
    /wave|fish|whale|dolphin|shell|octopus|anchor|boat|ship|sea|shark|crab|coral|water|squid|turtle|beach|swim|surf|sail|jelly/,
  ],
];
