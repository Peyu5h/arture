import type { Kind } from "@arture/templates/starters";

// a page for each thing people look for by name. say only what the editor on main really does
export type Tool = {
  slug: string;
  name: string;
  // the line under the name in a list, and what a search engine shows
  note: string;
  lead: string;
  begin?: Kind;
  does: [title: string, text: string][];
  asked: [question: string, answer: string][];
};

const FREE: Tool["asked"][number] = [
  "Is it free?",
  "Yes. Everything in the preview is free, with no card and no account.",
];
const KEPT: Tool["asked"][number] = [
  "Where is my work kept?",
  "In your browser, on your device, and it is saved as you type. Clearing the browser's data removes it, so export what matters.",
];

export const TOOLS: Tool[] = [
  {
    slug: "resume-builder",
    name: "Resume builder",
    note: "Fill it in once, change the design as often as you like, and take it as PDF or Word.",
    lead: "Write on one side and see the finished page on the other. Ten designs share the same words, so nothing is lost when you change your mind.",
    begin: "resume",
    does: [
      [
        "Begin with what you have",
        "Open your old resume from PDF, Word or plain text. Jobs, schools and dates go to their fields, and you check what was understood before it replaces anything.",
      ],
      [
        "Made for scanners too",
        "The PDF holds real text in reading order, with plain titles for the parts. A check tells you what scanning software will get to see and what is missing.",
      ],
      [
        "Held next to a job",
        "Paste a job advert and see which of its words your resume already has and which it does not. You decide what is true for you.",
      ],
      [
        "Order by dragging",
        "Move parts, jobs and points with a finger, the mouse or the keys. Hide one for this application and keep it for the next.",
      ],
    ],
    asked: [
      FREE,
      [
        "Will applicant tracking software read it?",
        "The one column designs are the safe choice: real text, common titles, dates beside each job. The Sidebar design is for people, since some scanners mix up two columns, and the builder says so.",
      ],
      [
        "Can I change the template later?",
        "Yes. The design is kept apart from your words, so you can switch at any time and back.",
      ],
      [
        "PDF or Word?",
        "Send PDF unless the advert asks for Word. Both are made from the same resume, and the PDF looks the same on every device.",
      ],
      KEPT,
    ],
  },
  {
    slug: "document-editor",
    name: "Document editor",
    note: "Write notes, letters and reports in the browser, and open and save Word files.",
    lead: "A calm page with what you need for real documents: tables, columns, formulas, comments and a history you can go back to.",
    begin: "doc",
    does: [
      [
        "Type a slash",
        "Headings, tables, lists, notes, columns and formulas are one key away, and the menu finds them by what you call them.",
      ],
      [
        "Word and Markdown, both ways",
        "Open a .docx or .md file, go on writing, and save it as either. Printing gives you a clean PDF.",
      ],
      [
        "Styles for the whole page",
        "Change the type and the rhythm of the whole document at once, and change it back with one undo.",
      ],
      [
        "Nothing gets lost",
        "Every pause in your typing is saved, and earlier versions stay in the history of the document.",
      ],
    ],
    asked: [
      FREE,
      [
        "Can it open my Word files?",
        "Yes, .docx files. Text, headings, lists, tables and pictures come along. Very unusual layouts may look simpler than in Word.",
      ],
      [
        "Do I need to be online?",
        "You need the connection to open the page. What you write is kept on your device.",
      ],
      KEPT,
    ],
  },
  {
    slug: "presentation-maker",
    name: "Presentation maker",
    note: "Design slides on a free canvas, present with notes, and take the PowerPoint file.",
    lead: "Slides are made on the same canvas as posters, so you can place anything anywhere. When you present, your notes and the clock stay with you.",
    does: [
      [
        "Begin with a finished deck",
        "Talks, lessons, reports and pitches come with pages and speaker notes already written, so you change the words and not the layout.",
      ],
      [
        "Present from the browser",
        "The audience sees the slide. You see your notes, the next slide and the time.",
      ],
      [
        "PowerPoint and PDF",
        "Take the deck along as a .pptx file that stays editable, or as a PDF with text that can be searched.",
      ],
      [
        "Colours that fit",
        "Keep your colours and fonts once and put them on any deck, with one undo if you do not like it.",
      ],
    ],
    asked: [
      FREE,
      [
        "Does the PowerPoint file stay editable?",
        "Yes. Text stays text and shapes stay shapes, so others can go on with it in PowerPoint.",
      ],
      KEPT,
    ],
  },
  {
    slug: "video-editor",
    name: "Video editor",
    note: "Trim, title, caption and export short videos in the browser. Nothing is uploaded to edit.",
    lead: "Press anything on the picture to change it. Clips, titles, captions and music sit on a timeline below, and the finished MP4 is made on your own device.",
    does: [
      [
        "Cut on the timeline",
        "Split, trim and move clips, with pictures of what is in them and the shape of the sound.",
      ],
      [
        "Titles and captions",
        "Animated titles, transitions and stickers, and captions you can correct word by word.",
      ],
      [
        "The right shape",
        "Wide, square or upright for phones. Change the shape later and the clips stay in place.",
      ],
      ["No upload", "Your footage stays in the browser while you edit and while it is exported."],
    ],
    asked: [
      FREE,
      [
        "Is there a watermark?",
        "No. The file you export has nothing on it that you did not put there.",
      ],
      KEPT,
    ],
  },
];
export const toolAt = (slug: string) => TOOLS.find((t) => t.slug === slug);
