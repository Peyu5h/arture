import { AgentsScene } from "@/marketing/agents/scene";
import { BeginScene } from "@/marketing/begin";
import { BentoScene } from "@/marketing/bento";
import { Changelog } from "@/marketing/changelog";
import { Closing } from "@/marketing/closing";
import { DesignScene } from "@/marketing/design";
import { Faq } from "@/marketing/faq";
import { Hero } from "@/marketing/hero";
import { SHOWCASE, showcase } from "@/marketing/showcase";
import { SuiteScene } from "@/marketing/suite";

export default function Home() {
  return (
    <>
      <Hero />
      <Changelog />
      <DesignScene />
      <AgentsScene />
      <BentoScene />
      <SuiteScene />
      <BeginScene cards={SHOWCASE.map(showcase)} />
      <Faq />
      <Closing />
    </>
  );
}
