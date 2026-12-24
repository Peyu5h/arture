import { localDocs } from "@/lib/local-docs";

// what the panel opens with, known before the design itself is read:
// a greeting for a new page, one for a made design, or the conversation so far
export type Start = "new" | "made" | "chat";

export function startOf(docId: string): Start {
  const d = localDocs.get(docId);
  if (d?.chat) return "chat";
  return d && !d.blank ? "made" : "new";
}

// runs before first paint: html is drawn for a new design, so anything else hides what differs
// until react knows better (in-data-[design=made] in the editor's classes)
export const startScript = `try{var i=location.pathname.split("/").pop(),d=JSON.parse(localStorage.getItem("arture:docs")||"[]").find(function(d){return d.id===i});if(d&&!d.blank)document.documentElement.dataset.design="made"}catch(e){}`;
