// what a slide can be: when to choose it, how to draw it, and a few ways to lay it out. shape is
// where its weight sits, so two slides next to each other can be told apart at a glance
export type Shape = "full" | "left" | "right" | "top" | "foot" | "split" | "type";
// photo: it is nothing without one
type Layout = { shape: Shape; how: string; photo?: true };
type Kind = { when: string; recipe: string; layouts: Record<string, Layout> };

export const KINDS = {
  cover: {
    when: "the first slide, only there",
    recipe:
      "The cover is a poster: the name of the deck enormous, one picture nobody else would have, at most one line beside them.",
    layouts: {
      horizon: {
        photo: true,
        shape: "full",
        how: "One photo to every edge, its subject off centre. The title is locked into its quiet part, at least two thirds as wide as the slide, low or in the sky, never in a box or on a band.",
      },
      giant: {
        shape: "type",
        how: "No photo. The title fills the slide from margin to margin, one or two words a line, each line fit to the full width, on the second ground. The recurring device cuts through it or grows out of a letter.",
      },
      object: {
        shape: "left",
        how: "One object of the subject, cut out or drawn, as tall as the slide or taller, running off the right edge on a flat ground. The title stands large at the left and the object stays 60px clear of it, or plainly covers part of its last letter.",
      },
    },
  },
  agenda: {
    when: "the parts ahead, only when a deck of 12 or more needs it",
    recipe:
      "The parts of the talk as large words, each one line with its number. No boxes, no descriptions.",
    layouts: {
      stack: {
        shape: "type",
        how: "The parts are the picture: set in the display face, one under the other from the top margin to the foot, as large as they fit, numbers hanging in the left margin column.",
      },
      stops: {
        shape: "top",
        how: "The recurring device becomes a route across the slide with the parts as stops on it, set at different heights.",
      },
    },
  },
  statement: {
    when: "one sentence the whole talk turns on",
    recipe:
      "One sentence and nothing that competes with it. The words that matter most are in the accent colour or at least twice as large as the rest; all others have one size.",
    layouts: {
      wall: {
        shape: "type",
        how: "The sentence fills the slide at 150px or more, broken by sense into 2 to 4 lines, flush left, hung from the top margin. A small line of support at the foot.",
      },
      low: {
        shape: "foot",
        how: "The sentence stands on the bottom margin across two thirds of the width; above it a wide quiet field with one precise drawn thing that proves the sentence.",
      },
      scene: {
        photo: true,
        shape: "full",
        how: "One photo to every edge in which the sentence is seen to be true, the words at 120px or more in its quiet half.",
      },
    },
  },
  number: {
    when: "one figure that surprises",
    recipe:
      "The figure is the picture, with its unit, and one line that says what it means. It stands on the slide once: when the title holds it, the title is set around the giant figure, the rest of its words beside or under it. Give the eye a way to feel its size.",
    layouts: {
      giant: {
        shape: "type",
        how: "The figure 480 to 700px tall from the left margin, almost touching the right one; the line under it at 44px or more.",
      },
      counted: {
        shape: "right",
        how: "The figure large at the left; the right half shows it with things that can be counted or compared: 100 marks of which 12 are lit, two shapes in true proportion, a bar that is nearly full. The proportion is exact.",
      },
      scene: {
        photo: true,
        shape: "full",
        how: "The figure at half the height of the slide over a dark or quiet photo of what is being counted, the line at the foot.",
      },
    },
  },
  chart: {
    when: "numbers that change over time or differ between things: 3 to 12 values",
    recipe:
      "The title says what the chart proves. Draw the data with draw_chart only, in the same turn as the rest, large, one part of it in the accent colour, and point at that part with a few words.",
    layouts: {
      wide: {
        shape: "top",
        how: "Title in two lines at the top left, the chart below it from margin to margin and over two thirds of the height. Low values lie under the title and high ones rise past it.",
      },
      ground: {
        shape: "foot",
        how: "The chart stands on the bottom edge of the slide like a landscape, as wide as the slide, 60 to 70% of its height; title and one line of context in the open sky above the low values.",
      },
      side: {
        shape: "right",
        how: "The chart over the right 60%, from the top margin to the bottom one. At the left the title, and at the foot of that column the one figure to remember at 160px or more.",
      },
    },
  },
  comparison: {
    when: "two things side by side: before and after, them and us, this or that",
    recipe:
      "The difference is seen before it is read: one side wins by size, colour or light. The same facts stand at the same height on both sides.",
    layouts: {
      halves: {
        shape: "split",
        how: "The slide is cut into two grounds, upright and not in the middle: the winning side takes 60%. Each side has its name large, its picture or figure, and its facts; the title runs across the seam or belongs to the winning side.",
      },
      scale: {
        shape: "right",
        how: "The two as shapes or objects in true proportion, small beside huge, standing on one line; names and facts right beside them, title at the top left.",
      },
      ladder: {
        shape: "top",
        how: "Title at the top. Below it 3 or 4 wide rows, one for each thing compared: the first value small and quiet at the left, the second large and in colour at the right.",
      },
    },
  },
  timeline: {
    when: "things in the order they happened or will",
    recipe:
      "The distance between points is the distance in time where the dates allow it. The one that matters is the largest. Dates in one style, events in two to six words.",
    layouts: {
      rise: {
        shape: "foot",
        how: "The points climb from the bottom left to the top right as steps, bars or a drawn hill, each with its date and words standing on it; the title sits in the open top left.",
      },
      line: {
        shape: "top",
        how: "One strong line or band made from the recurring device, from edge to edge at two thirds of the height. Dates large above it, words below it, the last or most important point several times larger. Title at the top left.",
      },
      column: {
        shape: "left",
        how: "Title and one large picture or date at the left 40%; at the right the dates run down the slide, large, with the words beside them.",
      },
    },
  },
  process: {
    when: "how something works, in 3 to 5 steps",
    recipe:
      "Show the thing itself doing it, not boxes with arrows. Each step has its number in the display face at 72px or more right beside its words, a verb first, at most twelve words at 34px or more.",
    layouts: {
      drawing: {
        shape: "full",
        how: "One drawing across the slide of how it works, cut open or seen from the side, made of paths and gradients; every number stands with its words at the part it belongs to, over or under the drawing.",
      },
      stages: {
        shape: "top",
        how: "Title at the top. Under it the same object three to five times, large, changing from stage to stage, standing on one line from margin to margin, with number and words under each.",
      },
      path: {
        shape: "right",
        how: "Title at the left. One thick path winds over the right two thirds and the steps sit at its bends, each number at 120px or more.",
      },
    },
  },
  picture: {
    when: "a place, a thing or people that must be seen",
    recipe:
      "The photo does the work and the words stay out of its way: a title and at most two lines.",
    layouts: {
      full: {
        photo: true,
        shape: "full",
        how: "The photo to every edge, the title large in its quiet part, one line under it.",
      },
      window: {
        photo: true,
        shape: "left",
        how: "The photo takes the right 60% of the slide and runs off three edges. The title starts at the left margin and stays in its column, unless the photo beside it is dark or bright enough all over for its last word to stand on it.",
      },
      cutout: {
        photo: true,
        shape: "right",
        how: "The subject cut out and huge at the left, running off the bottom or the left edge, on a flat ground of the deck; title and lines at the right.",
      },
    },
  },
  points: {
    when: "three to five things that belong together",
    recipe:
      "Never a bulleted list, never equal cards: one of them leads and is several times larger, or each has a figure, a picture or a colour of its own.",
    layouts: {
      lead: {
        shape: "split",
        how: "The first point owns the left 60%, on the second ground, with its picture or figure; the others stand at the right one under the other, divided by space, not by lines.",
      },
      rows: {
        shape: "type",
        how: "Each point is one row of the full width: two or three words at 90px or more at the left, its line of text at the right on the same baseline. A small title above.",
      },
      stairs: {
        shape: "top",
        how: "Title at the top left. The points stand side by side at different heights, each with its own drawn or photographed thing, 300px or more, and its words under it.",
      },
    },
  },
  quote: {
    when: "words somebody in the brief really said",
    recipe:
      "The words exactly as they were said, then who said them. No portrait unless one was given.",
    layouts: {
      wall: {
        shape: "type",
        how: "The words fill the slide at 100px or more in the display face, with a hanging opening quote mark; the name small at the foot.",
      },
      scene: {
        photo: true,
        shape: "full",
        how: "The words over a quiet, darkened photo of the place they are about, at the left two thirds.",
      },
    },
  },
  team: {
    when: "the people, only when the brief names them",
    recipe:
      "Names are the picture, large, each with what they do. No invented faces and no grey stand-ins.",
    layouts: {
      names: {
        shape: "type",
        how: "The names in the display face one under the other, as large as they fit; what each does beside the name on the same baseline.",
      },
      columns: {
        shape: "top",
        how: "Title at the top; the names in columns that start at different heights, each with its first letter 300px tall in a colour of the deck.",
      },
    },
  },
  table: {
    when: "facts that are looked up: 3 to 6 rows, 2 to 4 columns",
    recipe:
      "Rows on one strict grid, numbers flush right, the row or column that matters in the accent colour or larger. Thin lines between rows only.",
    layouts: {
      full: {
        shape: "top",
        how: "Title at the top, the table from margin to margin down to the foot, words at 34px or more.",
      },
      side: {
        shape: "left",
        how: "Title and what to take from it in the left third; the table fills the right two thirds, its winning row as a filled band.",
      },
    },
  },
  closing: {
    when: "the last slide: what should happen now",
    recipe:
      "One line to act on, from the brief, and where to go next only if the brief has it. It answers the cover: the same picture later, closer or finished.",
    layouts: {
      echo: {
        shape: "full",
        how: "The world of the cover seen again, closer or at another hour, to every edge; the line large where the cover had its title.",
      },
      wall: {
        shape: "type",
        how: "The line fills the slide on the second ground, two or three lines, each fit to the full width; contact or next step small at the foot.",
      },
      low: {
        shape: "foot",
        how: "An open field with the recurring device finished or arrived; the line stands large on the bottom margin.",
      },
    },
  },
} satisfies Record<string, Kind>;

export type SlideKind = keyof typeof KINDS;
export const SLIDE_KINDS = Object.keys(KINDS) as [SlideKind, ...SlideKind[]];
export const layoutsOf = (kind: SlideKind): Record<string, Layout> => KINDS[kind].layouts;
