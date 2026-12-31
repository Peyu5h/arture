import { labelled } from "@/components/ask/words";

// the agent's work on a photo, in the words a person would use
export const PHOTO = labelled({
  thing: "photo",
  writes: ["edit_layers", "retouch"],
  tools: {
    look: ["Looking at the photo", "Looked at the photo"],
    edit_layers: ["Working on the photo", "Changed the photo"],
    retouch: ["Retouching the photo", "Retouched the photo"],
  },
});
