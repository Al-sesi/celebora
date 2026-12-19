import type { Metadata } from "next";
import { LegalPage } from "@/components/site/LegalPage";
import { pageMetadata } from "@/lib/seo-server";
import { PRIVACY_BODY, PRIVACY_EFFECTIVE_DATE, PRIVACY_LAST_UPDATED } from "@/lib/privacy";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Privacy Policy",
    description:
      "How Celebora collects, uses, stores, shares and protects personal information across accounts, celebration websites, payments, guest contributions and cookies.",
    path: "/privacy",
    imageAlt: "Celebora Privacy Policy",
  });
}

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      path="/privacy"
      intro="How Celebora collects, uses, stores and protects personal information when you use the platform, build or publish a celebration website, or visit one."
      effectiveDate={PRIVACY_EFFECTIVE_DATE}
      lastUpdated={PRIVACY_LAST_UPDATED}
      body={PRIVACY_BODY}
    />
  );
}
