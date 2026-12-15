import { cacheLife } from "next/cache";

/**
 * The current year, cached at build time.
 *
 * Cache Components require dynamic values like `new Date()` to be either
 * computed later or cached — this wrapper does the latter, so the footer
 * copyright renders a stable, prerendered year.
 */
export async function getCopyrightYear(): Promise<number> {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}
