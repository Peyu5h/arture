import { BentoScene } from "@/marketing/bento";
import { Changelog } from "@/marketing/changelog";
import { Closing, Faq } from "@/marketing/faq";
import { FeaturesScene } from "@/marketing/features";
import { Hero } from "@/marketing/hero";
import { DesignScene, PromptScene } from "@/marketing/scenes-make";
import { SuiteScene } from "@/marketing/suite";

export default function Home() {
  return (
    <>
      <Hero />
      <Changelog />
      <DesignScene />
      <PromptScene />
      <BentoScene />
      <SuiteScene />
      <FeaturesScene />
      <Faq />
      <Closing />
    </>
  );
}
