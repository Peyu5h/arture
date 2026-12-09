import { Agent } from "@/marketing/agent";
import { Bento } from "@/marketing/bento";
import { Closing, Faq } from "@/marketing/faq";
import { Demo, Hero } from "@/marketing/hero";
import { Product } from "@/marketing/product";
import { Showcase } from "@/marketing/showcase";

export default function Home() {
  return (
    <>
      <Hero />
      <Demo />
      <Product />
      <Showcase />
      <Agent />
      <Bento />
      <Faq />
      <Closing />
    </>
  );
}
