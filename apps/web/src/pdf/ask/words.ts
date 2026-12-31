import { labelled } from "@/components/ask/words";

// the agent's work on a file, in the words a person would use
export const PDF = labelled({
  thing: "file",
  writes: ["edit_pdf"],
  tools: {
    read: ["Reading the file", "Read the file"],
    look: ["Looking at a page", "Looked at a page"],
    edit_pdf: ["Working on the file", "Changed the file"],
  },
});
