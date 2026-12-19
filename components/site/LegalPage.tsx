import type { ReactNode } from "react";
import { Markdown } from "@/components/blog/Markdown";
import { JsonLd } from "@/components/seo/JsonLd";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { breadcrumbJsonLd } from "@/lib/seo";

export function LegalPage({
  title,
  path,
  intro,
  effectiveDate,
  lastUpdated,
  body,
}: {
  title: string;
  path: string;
  intro: ReactNode;
  effectiveDate: string;
  lastUpdated: string;
  body: string;
}) {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: title, path },
        ])}
      />

      <section className="relative overflow-hidden pt-28 pb-10 sm:pt-32 lg:pt-36">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -left-40 -top-24 h-[30rem] w-[30rem] rounded-full bg-blush/40 blur-[130px]" />
          <div className="absolute -right-32 top-0 h-[28rem] w-[28rem] rounded-full bg-champagne/50 blur-[130px]" />
        </div>
        <Container>
          <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: title }]} />
          <div className="mt-7 max-w-3xl">
            <span className="eyebrow text-gold-deep">
              <Icon name="shield" size={14} />
              Legal
            </span>
            <h1 className="mt-5 font-display text-[2.4rem] leading-[1.06] text-ink sm:text-[3.1rem] lg:text-[3.6rem]">
              {title}
            </h1>
            <p className="mt-5 max-w-2xl text-[1.0625rem] leading-[1.75] text-muted">{intro}</p>
            <div className="mt-6 flex flex-wrap gap-3 text-[0.78rem] text-muted">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/70 px-4 py-1.5">
                Effective <strong className="font-semibold text-ink">{effectiveDate}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/70 px-4 py-1.5">
                Last updated <strong className="font-semibold text-ink">{lastUpdated}</strong>
              </span>
            </div>
          </div>
        </Container>
      </section>

      <section className="pb-24 lg:pb-32">
        <Container>
          <article className="mx-auto max-w-3xl rounded-[1.8rem] border border-line bg-white px-6 py-10 shadow-[var(--shadow-card)] sm:px-10 sm:py-12 lg:px-14 lg:py-16">
            <Markdown source={body} />
          </article>
        </Container>
      </section>
    </>
  );
}
