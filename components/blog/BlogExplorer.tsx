"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { articleDateLabel, type BlogArticleCard, type BlogCategory } from "@/lib/blog";
import { Icon } from "@/components/ui/Icon";
import { SmartImage } from "@/components/ui/SmartImage";

export function BlogExplorer({ articles, categories }: { articles: BlogArticleCard[]; categories: BlogCategory[] }) {
  const [active, setActive] = useState<string>("all");

  const used = useMemo(() => {
    const usedCategorySlugs = new Set(articles.map((a) => a.category?.slug).filter(Boolean));
    return categories.filter((c) => usedCategorySlugs.has(c.slug));
  }, [articles, categories]);

  const visible = active === "all" ? articles : articles.filter((a) => a.category?.slug === active);

  if (articles.length === 0) {
    return (
      <div className="rounded-[1.6rem] border border-line bg-white p-10 text-center shadow-[var(--shadow-soft)]">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-cream text-gold-deep">
          <Icon name="file" size={20} />
        </span>
        <p className="mt-4 font-display text-[1.4rem] text-ink">Guides are on the way</p>
        <p className="mx-auto mt-2 max-w-md text-[0.95rem] leading-relaxed text-muted">
          New celebration guides are being prepared and will appear here once published. In the meantime, you can
          explore templates or start building your website.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/templates" className="rounded-full bg-cream px-5 py-2.5 text-sm text-ink transition-colors hover:bg-champagne/70">
            Explore templates
          </Link>
          <Link href="/create" className="rounded-full bg-ink px-5 py-2.5 text-sm text-ivory transition-colors hover:bg-charcoal">
            Create your website
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {used.length > 0 ? (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Article categories">
          <button
            type="button"
            role="tab"
            aria-selected={active === "all"}
            onClick={() => setActive("all")}
            className={`rounded-full border px-4 py-2 text-[0.82rem] font-medium transition-colors ${
              active === "all"
                ? "border-ink bg-ink text-ivory"
                : "border-line bg-white text-charcoal hover:border-gold-soft hover:text-ink"
            }`}
          >
            All articles
          </button>
          {used.map((category) => (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={active === category.slug}
              onClick={() => setActive(category.slug)}
              className={`rounded-full border px-4 py-2 text-[0.82rem] font-medium transition-colors ${
                active === category.slug
                  ? "border-ink bg-ink text-ivory"
                  : "border-line bg-white text-charcoal hover:border-gold-soft hover:text-ink"
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>
      ) : null}

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((article) => (
          <article
            key={article.id}
            className="group flex h-full flex-col overflow-hidden rounded-[1.6rem] border border-line bg-white shadow-[var(--shadow-soft)] transition-all duration-500 ease-[var(--ease-lux)] hover:-translate-y-1 hover:shadow-[var(--shadow-card)]"
          >
            <Link href={`/blog/${article.slug}`} className="block" tabIndex={-1} aria-hidden="true">
              {article.coverImage ? (
                <SmartImage
                  src={article.coverImage}
                  alt={article.coverAlt || article.title}
                  className="aspect-[16/10] w-full"
                  imgClassName="transition-transform duration-[1.4s] ease-[var(--ease-lux)] group-hover:scale-[1.04]"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                />
              ) : (
                <div className="aspect-[16/10] w-full bg-gradient-to-br from-blush-soft via-cream to-champagne/60" />
              )}
            </Link>
            <div className="flex flex-1 flex-col p-6">
              {article.category ? (
                <span className="text-[0.64rem] font-semibold uppercase tracking-[0.2em] text-gold-deep">
                  {article.category.name}
                </span>
              ) : null}
              <h2 className="mt-2.5 font-display text-[1.4rem] leading-[1.2] text-ink">
                <Link href={`/blog/${article.slug}`} className="transition-colors hover:text-gold-deep">
                  {article.title}
                </Link>
              </h2>
              <p className="mt-3 flex-1 text-[0.93rem] leading-relaxed text-muted">{article.excerpt}</p>
              <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4 text-[0.76rem] text-charcoal/65">
                <span>{articleDateLabel(article.publishedAt)}</span>
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="clock" size={13} />
                  {article.readingMinutes} min read
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
