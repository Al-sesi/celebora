import type { Metadata } from "next";
import { Suspense } from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageHeader } from "@/components/site/PageHeader";
import { Container } from "@/components/ui/Container";
import { Pricing } from "@/components/sections/Pricing";
import { PackageComparison } from "@/components/sections/PackageComparison";
import { Faq } from "@/components/sections/Faq";
import { CtaBand } from "@/components/sections/CtaBand";
import { getPlatformSettings } from "@/lib/packages-server";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";
import { pageMetadata } from "@/lib/seo-server";
import { faqs } from "@/lib/site";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Pricing & Packages",
    description:
      "Celebration website packages from Celebora. Compare features, hosting and storage, then choose the experience that suits your celebration.",
    path: "/pricing",
    imageAlt: "Celebora celebration website packages and pricing",
  });
}

export default function PricingPage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Pricing", path: "/pricing" }]),
          faqJsonLd(faqs),
        ]}
      />
      <Suspense fallback={<PricingHeaderFallback />}>
        <PricingHeader />
      </Suspense>
      <Pricing />
      <PackageComparison />
      <Faq />
      <CtaBand />
    </>
  );
}

function PricingHeaderFallback() {
  return (
    <section aria-hidden className="relative overflow-hidden pt-32 pb-12 sm:pt-36 lg:pt-40 lg:pb-16">
      <Container>
        <div className="max-w-3xl">
          <span className="block h-4 w-28 animate-pulse rounded-full bg-cream" />
          <span className="mt-5 block h-11 w-full max-w-xl animate-pulse rounded-full bg-cream sm:h-14" />
          <span className="mt-5 block h-4 w-3/4 animate-pulse rounded-full bg-cream" />
          <span className="mt-3 block h-4 w-1/2 animate-pulse rounded-full bg-cream" />
        </div>
      </Container>
    </section>
  );
}

async function PricingHeader() {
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
