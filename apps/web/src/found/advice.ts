import type { Kind } from "@arture/templates/starters";

// what somebody who has written many of these would say, for the page of each template
export const ADVICE: Partial<Record<Kind, Record<string, string>>> = {
  doc: {
    meeting:
      "Write the decisions down while everybody is still in the room, and put a name and a day on every next step. What was said matters less than what was agreed.",
    brief:
      "Keep it to what would change somebody's work: the goal, what is left out on purpose, and who says yes. If the scope does not fit on half a page, it is two projects.",
    update:
      "Begin with whether you are on track, then ask for what you need. People who read only the first two lines should still know if they have to act.",
    decision:
      "Write down the choices you turned away and why. In a year nobody asks what you chose, they ask whether you thought of the other way.",
    spec: "Describe the problem so well that somebody could disagree with your answer. Then list what happens when things go wrong, since that is where the questions come from.",
    retro:
      "Three things to change is two too many. Choose one, give it to one person, and begin the next retrospective by asking how it went.",
    goals:
      "A goal with no number is a wish, and more than three are a list of everything. Write beside each one how you will know in the last week whether it was met.",
    report:
      "Open with the three numbers people will quote, good or bad. Say what did not work in the same plain voice as what did, because that is what makes the rest believable.",
    job: "Say what the person will do in the first three months, what it pays and how you choose. Keep the must-haves to five, since many good people do not apply when they miss one.",
    interview:
      "Ask everyone the same questions in the same order and write the score before you talk to the other interviewers. It is the easiest way to be fair.",
    onboarding:
      "Plan the first day down to lunch, then leave room. A small task that is really used by the end of week one does more than any tour.",
    resume:
      "Put what came of the work before the work itself, with a number where there is one. Cut anything you would not want to be asked about.",
    cover:
      "Name one thing the company is doing and one thing you have done that fits it. Half a page is enough, and the resume does not need repeating.",
    proposal:
      "Begin with the client's problem in the client's words. Give the price in plain sight, with what it covers, what it does not, and until when it holds.",
    casestudy:
      "The reader looks for a company like theirs, so say early who it was for and what was wrong. One honest number beats three adjectives.",
    letter:
      "Say what you want in the first paragraph and by when. Keep a copy with the date, since a letter is often needed again months later.",
    sorry:
      "Say what went wrong before you say why. Name what you have already done about it, and do not ask for anything in the same letter.",
    press:
      "The first sentence has to work as the whole story, because often it is all that gets printed. Put a name and a phone number that is answered at the end.",
    newsletter:
      "One thing to do, at most two things to know, and a date or two. Write it as if to one reader who likes you but is busy.",
    release:
      "Write what people can do now that they could not before, not what was changed inside. Put things that break or move at the very top.",
    lecture:
      "Leave the left column empty while you listen. Filling it with questions the same evening is what makes the notes worth reading before an exam.",
    essay:
      "Write the claim first, as a sentence somebody could say no to. Then find the best argument against it before you write a word of the middle.",
    lesson:
      "Decide what pupils should be able to do at the end, then plan backwards from there. Put a time on every part and mark the one you can drop.",
    reading:
      "Write in your own words with the book shut. If one idea is all that stays, that idea and its page number are a good note.",
    event:
      "Fix the day, the place and the number of people first, since all the costs hang on those three. Give every task one owner, not a team.",
    invitation:
      "Who, what day, what time, where, and until when to answer. Say what to wear and whether to bring anyone, and you save ten messages.",
    trip: "Put the booking numbers and addresses where you can find them with no signal. Leave one afternoon with nothing in it.",
    recipe:
      "List things in the order they are used and say how it should look, not only how long it takes. Ovens differ, golden brown does not.",
    moving:
      "Start with what takes other people: the van, the landlord, the internet. Pack one box you can live from for two days and write FIRST on it.",
    journal:
      "Keep it small enough to do on a bad day. Three lines every evening are read again more often than three pages once a month.",
  },
  resume: {
    office:
      "For most offices the safest page is one column, plain titles and dates on every job. Say how many people, rooms or orders you kept in order.",
    lawyer:
      "Lead with your bar admission and year, then matters by kind and size without naming clients. Publications go last unless the post is academic.",
    accountant:
      "Put your qualification beside your name. Say how large the books were, how many days the month end took, and what an audit found or did not find.",
    "project-manager":
      "Every project needs its size: budget, people, months, and whether it came in on time. One that went wrong and was rescued is worth a line.",
    marketing:
      "Give the number before the campaign, and say what it cost to get it. A link to one piece of work does more than a list of channels.",
    sales:
      "Show quota and what you reached, year by year. If you cannot give amounts, give per cent and your place in the team.",
    "software-engineer":
      "Name the thing you built, who used it and what got faster, cheaper or safer. Keep the list of tools to those you would be glad to be tested on.",
    "data-analyst":
      "Say which question was asked, and what was done differently because of your answer. A dashboard nobody acted on can be left out.",
    designer:
      "The link to your work is the most important line, so put it at the top and check it on a phone. Say what your part was in anything done by a team.",
    nurse:
      "Licence, number of beds and kind of ward are what a hospital looks for first. Put certificates with the year they run out.",
    teacher:
      "Give the ages, the subjects and the size of your classes. One thing that changed for the children says more than a teaching philosophy.",
    chef: "Covers a night, size of the team and the kind of kitchen tell most of it. Food cost and waste are numbers an owner remembers.",
    retail:
      "Say how busy it was: customers a day, tills, calls an hour. Trust counts, so mention keys, cash and opening or closing the shop.",
    student:
      "School work, clubs and a summer job are experience when you say what you did and what came of it. One page, with no excuses for its length.",
    "new-career":
      "Put what carries over first and prove each with something you have done. Then name the break or the change in one calm line, since leaving it out raises questions.",
    academic:
      "Length is fine here, order is not free: posts, degrees, publications, grants, teaching. Number the pages and set your own name apart in the lists of authors.",
  },
};
