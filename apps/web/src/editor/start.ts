import { KEY, localDocs } from "@/lib/local-docs";

// what the panel opens with, known before the design itself is read:
// a greeting for a new page, one for a made design, or the conversation so far
export type Start = "new" | "made" | "chat";

export function startOf(docId: string): Start {
  const d = localDocs.get(docId);
  if (d?.chat || d?.showcase) return "chat";
  return d && !d.blank ? "made" : "new";
}

const before = (then: string) =>
  `try{var i=location.pathname.split("/").pop(),d=JSON.parse(localStorage.getItem("${KEY}")||"[]").find(function(d){return d.id===i});if(d){${then}}}catch(e){}`;
// people who close the settings keep them closed
export const SETTINGS = "arture:settings";
const shut = `if(localStorage.getItem("${SETTINGS}")==="closed")document.documentElement.dataset.settings="closed";`;
// both run before first paint. html is drawn for a new design, so anything else hides what
// differs until react knows better (in-data-[design=made] in the editor's classes). a starter
// tapped before that is kept for ask-shell.tsx
export const startScript = `try{${shut}}catch(e){}${before(`if(!d.blank)document.documentElement.dataset.design="made"`)}addEventListener("click",function(e){var b=e.target.closest("[data-asleep] button");if(b)document.documentElement.dataset.tap=b.textContent});`;
export const titleScript = (field: string) =>
  before(`document.getElementById("${field}").value=d.title`);
