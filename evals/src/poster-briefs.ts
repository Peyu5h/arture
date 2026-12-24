// short, the way people really ask; each needs a different kind of design
export const POSTERS: Record<string, { w: number; h: number; prompt: string }> = {
  jazz: {
    w: 1080,
    h: 1350,
    prompt: "Poster for a late-night jazz session at The Lantern Hall, Friday 14 March, 9 pm, $15",
  },
  techno: {
    w: 1080,
    h: 1350,
    prompt:
      "Techno night poster. PULSE, Saturday 22 Nov, 11pm till 6am, Warehouse 9. DJs: Kaito Mori, Lena Voss, Aru",
  },
  coffee: {
    w: 1080,
    h: 1080,
    prompt: "Instagram post launching our new cold brew, Slow Tide. Out this Monday",
  },
  lecture: {
    w: 1123,
    h: 1587,
    prompt:
      "Lecture series poster for an architecture school: 'Building Less', talks by Ines Varga (3 Oct), Tom Okafor (17 Oct), Mei Lindqvist (31 Oct). 18:30, Hall B, free",
  },
  festival: {
    w: 1080,
    h: 1350,
    prompt:
      "Outdoor music festival poster, Golden Hour Festival, 12-14 June, Millbrook Park. Lineup: The Paper Kites Club, Nova Sol, Hallie June, Low Tide Radio, Marigold Drive, Otis Fern, Saint Cloud Choir, Velvet Static",
  },
  park: {
    w: 1080,
    h: 1620,
    prompt: "A vintage-style travel poster for a mountain lake called Echo Lake",
  },
  fashion: {
    w: 1080,
    h: 1920,
    prompt: "Story for our autumn collection drop, brand is NOMA, linen and wool, live 9 September",
  },
  gym: {
    w: 1080,
    h: 1350,
    prompt: "Poster for a boxing gym's free trial week, 5 to 11 January, Southside Boxing Club",
  },
  // harder: too little to go on, too much to say, odd shapes, other scripts
  band: { w: 1080, h: 1350, prompt: "poster for my band" },
  tiffin: {
    w: 1240,
    h: 1754,
    prompt:
      "A4 menu for Meera's Tiffin House. Idli sambar 60, masala dosa 90, rava dosa 110, medu vada 70, pongal 80, uttapam 100, lemon rice 85, curd rice 75, veg thali 180, filter coffee 40, masala chai 30, mango lassi 95. Prices in rupees. Open 7 am to 10 pm, closed Tuesdays",
  },
  schedule: {
    w: 1080,
    h: 1350,
    prompt:
      "Yoga retreat day schedule poster, Stillwater Weekend, Saturday 9 May: 6:30 sunrise meditation, 7:15 vinyasa flow, 8:30 breakfast, 10:00 breathwork, 11:30 forest walk, 13:00 lunch, 15:00 yin yoga, 17:00 sound bath, 19:00 dinner, 20:30 fire circle",
  },
  webbanner: {
    w: 1920,
    h: 600,
    prompt:
      "Website banner for a ceramics studio, Kiln & Co. New spring glazes, shop the collection",
  },
  verbena: {
    w: 1123,
    h: 1587,
    prompt:
      "Cartel A3 para la Verbena de San Juan en la playa de la Malagueta, 23 de junio, desde las 20:00. Hogueras, espetos, música en directo de La Banda del Puerto. Entrada libre",
  },
  diwali: {
    w: 1080,
    h: 1350,
    prompt:
      "हमारी सोसाइटी के दीपावली मिलन का पोस्टर बनाओ। शनिवार 7 नवंबर, शाम 6 बजे, क्लब हाउस, ग्रीन वैली अपार्टमेंट। रंगोली, संगीत, रात का खाना",
  },
  quote: {
    w: 1080,
    h: 1350,
    prompt: "Minimalist typographic poster of the quote: Less noise, more signal.",
  },
  sale: {
    w: 1080,
    h: 1080,
    prompt: "Instagram post, 40% off all running shoes this weekend only at Stride Lab, code RUN40",
  },
  dino: {
    w: 1240,
    h: 1754,
    prompt:
      "Poster for Leo's dinosaur birthday party, he turns 5! Sunday 18 May, 2 to 5 pm, Riverside Community Hall. RSVP to Anna, 555 0142",
  },
  devconf: {
    w: 1123,
    h: 1587,
    prompt:
      "Poster for Edge Case, a one day conference on resilient systems. 19 September, Kulturhuset, Oslo. Speakers: Priya Raman (Failure as a feature), Jonas Eide (Queues all the way down), Amara Osei (Clocks lie), Tomas Lind (The last 1 percent). Tickets edgecase.dev",
  },
  artprint: {
    w: 1500,
    h: 2000,
    prompt:
      "An abstract art print for a living room wall, warm, calm, something with rhythm. No text",
  },
};
