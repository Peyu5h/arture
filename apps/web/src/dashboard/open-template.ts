import type { Card } from "@/components/cards";
import { KEY } from "@/lib/local-docs";

// runs while the dashboard's html is read: a link to a template makes the design and goes to it
// at once, instead of waiting for the dashboard to wake up and then for the editor
export function openTemplate(cards: Card[]) {
  const all = Object.fromEntries(cards.map((c) => [c.slug, { title: c.title, w: c.w, h: c.h }]));
  return `try{var u=new URLSearchParams(location.search).get("template"),t=${JSON.stringify(all).replaceAll("<", "\\u003c")}[u];if(t){var d=JSON.parse(localStorage.getItem("${KEY}")||"[]");t.id=crypto.randomUUID();t.updatedAt=Date.now();t.starred=!1;t.template=u;d.unshift(t);localStorage.setItem("${KEY}",JSON.stringify(d));history.replaceState(null,"",location.pathname);document.documentElement.style.visibility="hidden";location.replace("/app/d/"+t.id)}}catch(e){}`;
}
