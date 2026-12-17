import type { MetadataRoute } from "next";
import { robotsPolicy } from "@/lib/seo-config";
import { readSeoConfigFresh } from "@/lib/seo-server";
import { siteConfig } from "@/lib/site";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const config = await readSeoConfigFresh();
  return robotsPolicy(config, siteConfig.url);
}
