// the puja invitation, all of it in hindi. data-s names the parts it is made from, one by one
const PAPER = "#fbf4e4";
const INK = "#7a1626";
const BRONZE = "#9a5c22";
const GOLD = "url(#puja-gold)";
const title = "var(--font-puja)";
// the figure and the painting it was cut from lie exactly on top of each other
const figure = { x: 296, y: 222, width: 648, height: 973 };

// a mughal arch: three lobes up each side and a point in the middle
function archPath(left: number, right: number, spring: number, top: number, sill: number) {
  const mid = (left + right) / 2;
  const at = (i: number) => {
    const a = (i / 7) * Math.PI;
    return [mid - (mid - left) * Math.cos(a), spring - (spring - top) * Math.sin(a)] as const;
  };
  const lobe = (i: number) => {
    const [[ax, ay], [bx, by]] = [at(i - 1), at(i)];
    const r = Math.round(Math.hypot(bx - ax, by - ay) * 0.54);
    return `A${r} ${r} 0 0 1 ${bx.toFixed(0)} ${by.toFixed(0)}`;
  };
  const [ax, ay] = at(3);
  const [bx, by] = at(4);
  const peak = top - 52;
  return [
    `M${left} ${sill}V${spring}`,
    ...[1, 2, 3].map(lobe),
    `C${ax + 14} ${ay - 46} ${mid - 26} ${peak + 34} ${mid} ${peak}`,
    `C${mid + 26} ${peak + 34} ${bx - 14} ${by - 46} ${bx.toFixed(0)} ${by.toFixed(0)}`,
    ...[5, 6, 7].map(lobe),
    `V${sill}Z`,
  ].join("");
}
const ARCH = archPath(238, 1002, 560, 262, 1108);

// a border with its corners taken in
const border = (m: number, c: number) =>
  `M${m + c} ${m}H${1240 - m - c}A${c} ${c} 0 0 0 ${1240 - m} ${m + c}V${1754 - m - c}A${c} ${c} 0 0 0 ${1240 - m - c} ${1754 - m}H${m + c}A${c} ${c} 0 0 0 ${m} ${1754 - m - c}V${m + c}A${c} ${c} 0 0 0 ${m + c} ${m}Z`;

export function PujaInvite() {
  return (
    <svg viewBox="0 0 1240 1754" aria-hidden className="absolute inset-0 size-full">
      <defs>
        <radialGradient id="puja-sky" cx="620" cy="456" r="720" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffeebc" />
          <stop offset="0.3" stopColor="#2f8f93" />
          <stop offset="1" stopColor="#08344a" />
        </radialGradient>
        <linearGradient id="puja-gold" x2="1" y2="1">
          <stop stopColor="#a87422" />
          <stop offset="0.35" stopColor="#f0d488" />
          <stop offset="0.6" stopColor="#c08f35" />
          <stop offset="1" stopColor="#8f5f17" />
        </linearGradient>
        <clipPath id="puja-arch">
          <path d={ARCH} />
        </clipPath>
      </defs>
      <rect width="1240" height="1754" fill={PAPER} />
      <g data-s="border" fill="none" stroke={GOLD}>
        <path d={border(44, 64)} strokeWidth="5" />
        <path d={border(60, 60)} strokeWidth="1.8" />
      </g>
      <g data-s="arch">
        <path d={ARCH} fill="none" stroke={GOLD} strokeWidth="58" />
        <path d={ARCH} fill="none" stroke={PAPER} strokeWidth="50" />
        <path d={ARCH} fill="url(#puja-sky)" stroke={GOLD} strokeWidth="20" />
      </g>
      <g clipPath="url(#puja-arch)">
        <g data-s="halo" className="origin-center [transform-box:fill-box]">
          <circle cx="620" cy="456" r="236" fill="#ffeebc" opacity="0.32" />
          <circle cx="620" cy="456" r="236" fill="none" stroke="#ffe3a0" strokeWidth="3" />
          <g fill="#ffe3a0" opacity="0.75">
            {Array.from({ length: 30 }, (_, i) => i * 12).map((turn) => (
              <path
                key={turn}
                d="M620 206L614 126 620 56 626 126Z"
                transform={`rotate(${turn} 620 456)`}
              />
            ))}
          </g>
        </g>
        <image data-s="figure" href="/landing/agents/satya.webp" {...figure} />
      </g>
      <image data-s="painting" href="/landing/agents/satya-photo.webp" {...figure} opacity="0" />
      <g fontFamily="var(--font-puja-text)" textAnchor="middle" fill={INK}>
        <text data-s="mantra" x="620" y="138" fontSize="36" fill={BRONZE}>
          ॥ श्री गणेशाय नमः ॥
        </text>
        <text data-s="title" x="620" y="1262" fontFamily={title} fontSize="120">
          श्री सत्यनारायण पूजा
        </text>
        <text data-s="welcome" x="620" y="1344" fontSize="46" fill={BRONZE}>
          आप सपरिवार सादर आमंत्रित हैं
        </text>
        <g data-s="date">
          <text x="620" y="1420" fontSize="42">
            फ़रवरी
          </text>
          <text x="620" y="1526" fontFamily={title} fontSize="98">
            २०
          </text>
          <text x="348" y="1488" fontSize="52">
            शनिवार
          </text>
          <text x="892" y="1488" fontSize="52">
            सुबह १० बजे
          </text>
          <path
            d="M196 1424H500M196 1518H500M740 1424H1044M740 1518H1044"
            stroke={BRONZE}
            strokeOpacity="0.6"
            strokeWidth="2.4"
          />
        </g>
        <g data-s="place" className="origin-center [transform-box:fill-box]">
          <text x="620" y="1604" fontSize="44">
            १२, शांति कुंज, सिविल लाइन्स, जयपुर ३०२००६
          </text>
          <text x="620" y="1664" fontSize="38" fill={BRONZE}>
            प्रसाद दोपहर १२:३० बजे से · संपर्क ९८७६५ ४३२१०
          </text>
        </g>
      </g>
    </svg>
  );
}
