import { serializeJsonLd } from "@/lib/seo";

/** Renders JSON-LD structured data safely (escapes `<` to prevent script breakout). */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
