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
import { siteConfig } from "@/lib/site";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: siteConfig.name,
  url: siteConfig.url,
  description: siteConfig.description,
  publisher: {
    "@type": "Organization",
    name: siteConfig.name,
    email: siteConfig.email,
  },
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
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
