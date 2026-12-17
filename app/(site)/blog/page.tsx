import type { Metadata } from "next";
import Link from "next/link";
import { BlogExplorer } from "@/components/blog/BlogExplorer";
import { JsonLd } from "@/components/seo/JsonLd";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { CtaBand } from "@/components/sections/CtaBand";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { listPublishedArticles } from "@/lib/blog-server";
import { pageMetadata } from "@/lib/seo-server";
import { breadcrumbJsonLd } from "@/lib/seo";
import { FOOTER_LANDINGS } from "@/lib/seo-landings";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Celebration Planning Guides & Ideas",
    description:
      "Practical, human-written guides for celebration websites, digital invitations, guest photo sharing and preserving the memories from your big day.",
    path: "/blog",
  });
}

export default async function BlogPage() {
  const articles = await listPublishedArticles();
  const categories = Array.from(
    new Map(articles.filter((a) => a.category).map((a) => [a.category!.id, a.category!])).values(),
  );

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Blog", path: "/blog" }])} />

      <section className="relative overflow-hidden pt-28 pb-10 sm:pt-32 lg:pt-36">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -left-40 -top-24 h-[30rem] w-[30rem] rounded-full bg-blush/40 blur-[130px]" />
          <div className="absolute -right-32 top-0 h-[28rem] w-[28rem] rounded-full bg-champagne/50 blur-[130px]" />
        </div>
        <Container>
          <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Blog" }]} />
          <div className="mt-7 max-w-3xl">
            <span className="eyebrow text-gold-deep">
              <Icon name="file" size={14} />
              The Celebora journal
            </span>
            <h1 className="mt-5 font-display text-[2.4rem] leading-[1.06] text-ink sm:text-[3.1rem] lg:text-[3.6rem]">
              Guides for celebrations worth remembering.
            </h1>
            <p className="mt-5 max-w-2xl text-[1.0625rem] leading-[1.75] text-muted">
              Clear, practical advice on wedding websites, digital invitations, guest photo sharing and keeping the
              memories long after the last dance. Written by our editorial team, with no filler.
            </p>
          </div>
        </Container>
      </section>

      <section className="pb-16 lg:pb-24">
        <Container>
          <BlogExplorer articles={articles} categories={categories} />
        </Container>
      </section>

      <section className="border-t border-line bg-cream/40 py-14">
        <Container>
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-gold-deep">Popular ways to celebrate</p>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[0.94rem]">
            {FOOTER_LANDINGS.map((item) => (
              <li key={item.slug}>
                <Link href={`/${item.slug}`} className="text-charcoal underline-offset-4 transition-colors hover:text-gold-deep hover:underline">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/pricing" className="text-charcoal underline-offset-4 transition-colors hover:text-gold-deep hover:underline">
                Pricing
              </Link>
            </li>
          </ul>
        </Container>
      </section>

      <div className="cv-section">
        <CtaBand />
      </div>
    </>
  );
}
