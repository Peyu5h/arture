import { Closing, Faq } from "@/marketing/faq";
import { Hero } from "@/marketing/hero";
import { DesignScene, PromptScene } from "@/marketing/scenes-make";
import { ApproveScene, ResizeScene } from "@/marketing/scenes-review";
import { SuiteScene } from "@/marketing/suite";
import { TemplatesScene } from "@/marketing/templates";

export default function Home() {
  return (
    <>
      <Hero />
      <DesignScene />
      <PromptScene />
      <ApproveScene />
      <ResizeScene />
      <SuiteScene />
      <TemplatesScene />
      <Faq />
      <Closing />
    </>
  );
}
