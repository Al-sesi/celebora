import type { Metadata } from "next";
import { Hero } from "@/components/sections/Hero";
import { Occasions } from "@/components/sections/Occasions";
import { Templates } from "@/components/sections/Templates";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { Benefits } from "@/components/sections/Benefits";
import { Previews } from "@/components/sections/Previews";
import { Pricing } from "@/components/sections/Pricing";
import { Craft } from "@/components/sections/Craft";
import { Faq } from "@/components/sections/Faq";
import { CtaBand } from "@/components/sections/CtaBand";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqJsonLd, seoMetadata, softwareApplicationJsonLd } from "@/lib/seo";
import { DEFAULT_HOMEPAGE_DESCRIPTION, DEFAULT_SITE_TITLE } from "@/lib/seo-config";
import { getSeoConfig } from "@/lib/seo-server";
import { faqs, siteConfig } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const config = await getSeoConfig();
  const title = config.homepageTitle || DEFAULT_SITE_TITLE;
  const description = config.homepageDescription || DEFAULT_HOMEPAGE_DESCRIPTION;
  return seoMetadata(
    {
      title: { absolute: title },
      description,
      path: "/",
      imageAlt: `${config.organisationName || siteConfig.name} — celebration websites`,
    },
    config,
  );
}

export default async function HomePage() {
  const config = await getSeoConfig();
  return (
    <>
      <JsonLd data={[softwareApplicationJsonLd(config), faqJsonLd(faqs)]} />
      <Hero />
      <div className="cv-section"><Occasions /></div>
      <div className="cv-section"><Templates /></div>
      <div className="cv-section"><HowItWorks /></div>
      <div className="cv-section"><Benefits /></div>
      <div className="cv-section"><Previews /></div>
      <div className="cv-section"><Pricing /></div>
      <div className="cv-section"><Craft /></div>
      <div className="cv-section"><Faq /></div>
      <div className="cv-section"><CtaBand /></div>
    </>
  );
}
