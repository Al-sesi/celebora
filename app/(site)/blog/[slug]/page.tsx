import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BlogExplorer } from "@/components/blog/BlogExplorer";
import { Markdown } from "@/components/blog/Markdown";
import { JsonLd } from "@/components/seo/JsonLd";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { CtaBand } from "@/components/sections/CtaBand";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { SmartImage } from "@/components/ui/SmartImage";
import { articleDateLabel, estimateReadingMinutes } from "@/lib/blog";
import { getPublishedArticleBySlug, listPublishedArticles } from "@/lib/blog-server";
import { getSeoConfig } from "@/lib/seo-server";
import { articleJsonLd, breadcrumbJsonLd, seoMetadata } from "@/lib/seo";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(decodeURIComponent(slug).trim().toLowerCase());
  if (!article) return { title: "Article not found", robots: { index: false, follow: false } };
  const config = await getSeoConfig();
  return seoMetadata(
    {
      title: article.seoTitle || article.title,
      description: article.seoDescription || article.excerpt,
      path: `/blog/${article.slug}`,
      image: article.coverImage || undefined,
      imageAlt: article.coverAlt || article.title,
      type: "article",
      publishedTime: article.publishedAt ?? undefined,
      modifiedTime: article.updatedAt ?? article.publishedAt ?? undefined,
      authors: article.authorName ? [article.authorName] : undefined,
    },
    config,
  );
}

export default function BlogArticlePage({ params }: Params) {
  return (
    <Suspense fallback={<ArticleFallback />}>
      <ArticleContent params={params} />
    </Suspense>
  );
}

function ArticleFallback() {
  return (
    <div className="pt-28 sm:pt-32 lg:pt-36">
      <Container>
        <div className="mx-auto max-w-3xl">
          <div className="h-4 w-48 animate-pulse rounded-full bg-cream" />
          <div className="mt-8 h-10 w-4/5 animate-pulse rounded-xl bg-cream" />
          <div className="mt-4 h-10 w-3/5 animate-pulse rounded-xl bg-cream" />
          <div className="mt-8 h-5 w-full animate-pulse rounded-full bg-cream" />
        </div>
        <div className="mx-auto mt-10 h-[320px] max-w-5xl animate-pulse rounded-[1.8rem] bg-cream sm:h-[440px]" />
      </Container>
    </div>
  );
}

async function ArticleContent({ params }: Params) {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(decodeURIComponent(slug).trim().toLowerCase());
  if (!article) notFound();

  const [config, all] = await Promise.all([getSeoConfig(), listPublishedArticles()]);
  const related = all.filter((a) => a.slug !== article.slug).slice(0, 3);
  const relatedCategories = Array.from(
    new Map(all.filter((a) => a.category).map((a) => [a.category!.id, a.category!])).values(),
  );

  const publishedLabel = articleDateLabel(article.publishedAt);
  const updatedLabel = articleDateLabel(article.updatedAt);
  const showUpdated = Boolean(updatedLabel && publishedLabel && updatedLabel !== publishedLabel);
  const readingMinutes = estimateReadingMinutes(article.body);
  const description = article.seoDescription || article.excerpt;

  return (
    <>
      <JsonLd
        data={[
          articleJsonLd(
            {
              title: article.seoTitle || article.title,
              description,
              path: `/blog/${article.slug}`,
              image: article.coverImage || undefined,
              datePublished: article.publishedAt ?? article.createdAt ?? new Date().toISOString(),
              dateModified: article.updatedAt ?? article.publishedAt ?? new Date().toISOString(),
              authorName: article.authorName,
              authorRole: article.authorRole || undefined,
              section: article.category?.name,
            },
            config,
          ),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog" },
            { name: article.title, path: `/blog/${article.slug}` },
          ]),
        ]}
      />

      <article>
        <header className="relative overflow-hidden pt-28 pb-10 sm:pt-32 lg:pt-36">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -left-40 -top-24 h-[30rem] w-[30rem] rounded-full bg-blush/40 blur-[130px]" />
            <div className="absolute -right-32 top-0 h-[28rem] w-[28rem] rounded-full bg-champagne/50 blur-[130px]" />
          </div>
          <Container>
            <div className="mx-auto max-w-3xl">
              <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Blog", href: "/blog" }, { name: article.title }]} />
              {article.category ? (
                <Link
                  href="/blog"
                  className="mt-7 inline-block text-[0.66rem] font-semibold uppercase tracking-[0.2em] text-gold-deep transition-colors hover:text-ink"
                >
                  {article.category.name}
                </Link>
              ) : null}
              <h1 className="mt-3 font-display text-[2.2rem] leading-[1.08] text-ink sm:text-[2.9rem] lg:text-[3.2rem]">
                {article.title}
              </h1>
              <p className="mt-5 text-[1.08rem] leading-[1.75] text-muted">{article.excerpt}</p>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.84rem] text-charcoal/70">
                <span className="inline-flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-cream text-[0.7rem] font-semibold text-gold-deep">
                    {(article.authorName || "Celebora").slice(0, 1).toUpperCase()}
                  </span>
                  <span className="text-charcoal">{article.authorName || "Celebora Editorial"}</span>
                  {article.authorRole ? <span className="text-charcoal/55">· {article.authorRole}</span> : null}
                </span>
                {publishedLabel ? (
                  <span>
                    Published <time dateTime={article.publishedAt ?? undefined}>{publishedLabel}</time>
                  </span>
                ) : null}
                {showUpdated ? (
                  <span>
                    Updated <time dateTime={article.updatedAt ?? undefined}>{updatedLabel}</time>
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="clock" size={13} />
                  {readingMinutes} min read
                </span>
              </div>
            </div>
          </Container>
        </header>

        <div className="pb-12">
          <Container>
            <div className="mx-auto max-w-5xl">
              {article.coverImage ? (
                <SmartImage
                  src={article.coverImage}
                  alt={article.coverAlt || article.title}
                  className="aspect-[16/9] w-full rounded-[1.8rem] shadow-[var(--shadow-card)]"
                  sizes="(max-width: 1024px) 100vw, 1024px"
                  priority
                />
              ) : null}
              <div className="mx-auto mt-10 max-w-3xl">
                <Markdown source={article.body} />
              </div>
            </div>
          </Container>
        </div>
      </article>

      {related.length > 0 ? (
        <section className="border-t border-line bg-cream/40 py-16 lg:py-20">
          <Container>
            <div className="flex items-end justify-between gap-6">
              <div>
                <span className="eyebrow text-gold-deep">
                  <Icon name="file" size={14} />
                  Keep reading
                </span>
                <h2 className="mt-3 font-display text-[1.9rem] leading-tight text-ink sm:text-[2.3rem]">More celebration guides</h2>
              </div>
              <Link href="/blog" className="hidden shrink-0 text-sm text-charcoal underline-offset-4 hover:text-gold-deep hover:underline sm:inline-block">
                View all articles
              </Link>
            </div>
            <div className="mt-8">
              <BlogExplorer articles={related} categories={relatedCategories} />
            </div>
            <div className="mt-6 sm:hidden">
              <Link href="/blog" className="text-sm text-charcoal underline underline-offset-4">
                View all articles
              </Link>
            </div>
          </Container>
        </section>
      ) : null}

      <div className="cv-section">
        <CtaBand />
      </div>
    </>
  );
}
