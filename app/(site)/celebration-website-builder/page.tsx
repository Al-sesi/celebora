import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeoLandingPage } from "@/components/site/SeoLandingPage";
import { getSeoLanding } from "@/lib/seo-landings";
import { landingMetadataInput, seoMetadata } from "@/lib/seo";
import { getSeoConfig } from "@/lib/seo-server";

const SLUG = "celebration-website-builder";
const landing = getSeoLanding(SLUG);

export async function generateMetadata(): Promise<Metadata> {
  if (!landing) return {};
  const config = await getSeoConfig();
  return seoMetadata(landingMetadataInput(landing, config), config);
}

export default function Page() {
  if (!landing) notFound();
  return <SeoLandingPage landing={landing} />;
}
