import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHeader } from "@/components/site/PageHeader";
import { Pricing } from "@/components/sections/Pricing";
import { Faq } from "@/components/sections/Faq";
import { CtaBand } from "@/components/sections/CtaBand";
import { getPlatformSettings } from "@/lib/packages-server";

export const metadata: Metadata = {
  title: "Pricing & Packages",
  description:
    "Celebration website packages from Celebora. Compare features, hosting and storage, then choose the experience that suits your celebration.",
};

export default function PricingPage() {
  return (
    <>
      <Suspense fallback={<PageHeader eyebrow="Packages" eyebrowIcon="sparkle" title="Packages & pricing" />}>
        <PricingHeader />
      </Suspense>
      <Pricing />
      <Faq />
      <CtaBand />
    </>
  );
}

async function PricingHeader() {
  await connection();
  const settings = await getPlatformSettings();
  return (
    <PageHeader
      eyebrow={settings.pricingEyebrow}
      eyebrowIcon="sparkle"
      title={settings.pricingHeading}
      description={settings.pricingDescription}
    />
  );
}
