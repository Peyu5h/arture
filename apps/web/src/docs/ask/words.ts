import { labelled } from "@/components/ask/words";

// the agent's work on a page, in the words a person would use
export const DOC = labelled({
  thing: "page",
  writes: ["edit_doc", "comment"],
  tools: {
    edit_doc: ["Writing on the page", "Changed the page"],
    read_doc: ["Reading the page", "Read the page"],
    comment: ["Leaving comments", "Left comments"],
  },
});
