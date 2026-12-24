import { CATEGORIES, getTemplate, TEMPLATES } from "@arture/templates";
import type { Metadata } from "next";
import { cardOf } from "@/components/cards";
import { InlineScript } from "@/components/inline-script";
import { Dashboard } from "@/dashboard/dashboard";
import { openTemplate } from "@/dashboard/open-template";

export const metadata: Metadata = { title: "Home" };

export default function AppHome() {
  const cards = TEMPLATES.map(cardOf);
  return (
    <>
      <InlineScript html={openTemplate(cards)} />
      <Dashboard
        cards={cards}
        filters={CATEGORIES}
        featured={cardOf(getTemplate("open-studio")!)}
      />
    </>
  );
}
