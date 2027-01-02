import { CATEGORIES, templatesOn } from "@arture/templates";
import type { Metadata } from "next";
import { cardOf } from "@/components/cards";
import { InlineScript } from "@/components/inline-script";
import { Dashboard } from "@/dashboard/dashboard";
import { openTemplate } from "@/dashboard/open-template";

export const metadata: Metadata = { title: "Home" };

// made again each day, as the coming festivals are shown first
export const revalidate = 86400;

export default function AppHome() {
  const cards = templatesOn(new Date()).map(cardOf);
  return (
    <>
      <InlineScript html={openTemplate(cards)} />
      <Dashboard cards={cards} filters={CATEGORIES} />
    </>
  );
}
