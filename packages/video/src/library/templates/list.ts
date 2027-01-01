export interface VideoTemplate {
  slug: string;
  title: string;
  // what it is good for, in plain words
  about: string;
  w: number;
  h: number;
  seconds: number;
  // the moment that shows best what it is
  poster: number;
  thumbnail: string;
  tags: readonly string[];
}

const TALL = [1080, 1920] as const;
const WIDE = [1920, 1080] as const;
const of = (
  slug: string,
  title: string,
  [w, h]: readonly [number, number],
  [seconds, poster]: readonly [number, number],
  about: string,
  tags: string,
): VideoTemplate => ({
  slug,
  title,
  about,
  w,
  h,
  seconds,
  poster,
  thumbnail: `/assets/videos/${slug}.webp`,
  tags: tags.split(", "),
});

// nothing but data here: the dashboard shows this list without loading the editor
export const TEMPLATES: readonly VideoTemplate[] = [
  of(
    "weekend-reel",
    "Weekend reel",
    TALL,
    [15, 1.2],
    "Five quick shots on the beat with a time on each. Trips, days out, a day at work.",
    "reel, short, vertical, travel, vlog, day in the life, beach, fast",
  ),
  of(
    "product-teaser",
    "Product teaser",
    WIDE,
    [14, 2.4],
    "One product on white, a name, three reasons and a date. Launches and shops.",
    "product, launch, advert, promo, shop, tech, clean, features",
  ),
  of(
    "event-promo",
    "Event promo",
    TALL,
    [15, 9.4],
    "Lights, big letters, who is on, where and when. Concerts, parties, openings.",
    "event, concert, music, party, festival, date, tickets, story",
  ),
  of(
    "quote",
    "Quote",
    [1080, 1080],
    [8, 4],
    "Calm words over one slow picture. A line from a talk, a review, a thought.",
    "quote, words, calm, review, testimonial, square, post",
  ),
  of(
    "three-tips",
    "Three tips",
    TALL,
    [18, 1.8],
    "A hook, three numbered steps and a last word. Advice, recipes, how-tos.",
    "listicle, list, tips, how to, tutorial, steps, vertical, short",
  ),
  of(
    "before-and-after",
    "Before and after",
    [1080, 1350],
    [9, 3.75],
    "A slow wipe from how it was to how it is now. Rooms, repairs, photo edits.",
    "before, after, compare, renovation, makeover, reveal, result",
  ),
  of(
    "photo-story",
    "Photo story",
    WIDE,
    [24, 6.2],
    "Six photos that drift and melt into each other, with short captions. Holidays, families.",
    "slideshow, photos, memories, travel, family, wedding, album, calm",
  ),
  of(
    "shop-visit",
    "Shop visit",
    TALL,
    [15, 1.8],
    "A walk through a small shop, and when it is open. Cafes, studios, gardens.",
    "shop, store, local, business, opening hours, cafe, plants, advert",
  ),
  of(
    "flash-sale",
    "Flash sale",
    [1080, 1080],
    [8, 2],
    "Two pictures, a big number and a last day. Sales and offers.",
    "sale, discount, offer, price, shop, promo, deal, square",
  ),
  of(
    "home-tour",
    "Home tour",
    TALL,
    [15, 2],
    "Rooms one after another, with the rent at the end. Flats, houses, holiday homes.",
    "real estate, apartment, house, rent, property, rooms, interior, hotel",
  ),
  of(
    "join-us",
    "Join us",
    TALL,
    [13, 2],
    "We need one more: what you get, and where to write. Jobs, clubs, helpers.",
    "hiring, job, recruiting, team, career, vacancy, volunteer, club",
  ),
  of(
    "year-in-numbers",
    "Year in numbers",
    WIDE,
    [15, 5.6],
    "Numbers that count up over your own pictures. Reports, clubs, thank-yous to givers.",
    "report, statistics, results, annual, review, charity, data, impact",
  ),
  of(
    "lesson-opener",
    "Lesson opener",
    WIDE,
    [10, 4],
    "Which lesson it is, its name and what comes in it. Courses, talks, tutorials.",
    "course, lesson, class, education, teacher, chapter, intro, webinar",
  ),
  of(
    "film-opening",
    "Film opening",
    WIDE,
    [16, 13],
    "Slow landscapes, black bars and a title that settles. Short films, trips, weddings.",
    "cinematic, movie, title, intro, trailer, landscape, documentary, credits",
  ),
  of(
    "birthday-wish",
    "Birthday wish",
    [1080, 1080],
    [12, 9.5],
    "Three pictures of somebody and their name in handwriting. Birthdays and other days.",
    "birthday, greeting, card, congratulations, friend, party, love, anniversary",
  ),
  of(
    "starting-soon",
    "Starting soon",
    WIDE,
    [12, 3],
    "A line that runs out, then three, two, one. Streams, shows, premieres.",
    "countdown, live, stream, waiting, webinar, premiere, timer, launch",
  ),
  of(
    "kind-words",
    "Kind words",
    TALL,
    [10, 2.5],
    "What two customers said, each on a card over a picture. Shops and services.",
    "testimonial, review, customer, quote, feedback, rating, trust",
  ),
  of(
    "end-card",
    "End card",
    WIDE,
    [8, 4],
    "Thanks, what comes next and where to follow, beside a picture. The end of any video.",
    "end screen, outro, subscribe, follow, channel, thanks",
  ),
];
