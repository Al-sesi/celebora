import type { Metadata } from "next";
import { PageHeader } from "@/components/site/PageHeader";
import { Pricing } from "@/components/sections/Pricing";
import { Faq } from "@/components/sections/Faq";
import { CtaBand } from "@/components/sections/CtaBand";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Classic, Premium and Luxury celebration website packages. Every package begins with a website you will be proud to share.",
};

export default function PricingPage() {
  return (
    <>
      <PageHeader
        eyebrow="Packages"
        eyebrowIcon="sparkle"
        title="Three experiences, one beautiful celebration."
        description="Choose the level of detail that suits your day. Every package begins with a website you will be proud to share with everyone you love."
      />
      <Pricing />
      <Faq />
      <CtaBand />
    </>
  );
}
