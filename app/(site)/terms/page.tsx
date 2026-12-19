import type { Metadata } from "next";
import { LegalPage } from "@/components/site/LegalPage";
import { pageMetadata } from "@/lib/seo-server";
import { TERMS_BODY, TERMS_EFFECTIVE_DATE, TERMS_LAST_UPDATED } from "@/lib/terms";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Terms and Conditions",
    description:
      "The Terms and Conditions that govern access to and use of Celebora — accounts, packages, payments, storage allowances, draft expiry, published websites and user content.",
    path: "/terms",
    imageAlt: "Celebora Terms and Conditions",
  });
}

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms and Conditions"
      path="/terms"
      intro="The agreement between you and Celebora when you use the platform, create an account, purchase a package or publish a celebration website."
      effectiveDate={TERMS_EFFECTIVE_DATE}
      lastUpdated={TERMS_LAST_UPDATED}
      body={TERMS_BODY}
    />
  );
}
