import type { Metadata } from "next";
import { Markdown } from "@/components/blog/Markdown";
import { JsonLd } from "@/components/seo/JsonLd";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { breadcrumbJsonLd } from "@/lib/seo";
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
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Terms and Conditions", path: "/terms" },
        ])}
      />

      <section className="relative overflow-hidden pt-28 pb-10 sm:pt-32 lg:pt-36">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -left-40 -top-24 h-[30rem] w-[30rem] rounded-full bg-blush/40 blur-[130px]" />
          <div className="absolute -right-32 top-0 h-[28rem] w-[28rem] rounded-full bg-champagne/50 blur-[130px]" />
        </div>
        <Container>
          <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Terms and Conditions" }]} />
          <div className="mt-7 max-w-3xl">
            <span className="eyebrow text-gold-deep">
              <Icon name="shield" size={14} />
              Legal
            </span>
            <h1 className="mt-5 font-display text-[2.4rem] leading-[1.06] text-ink sm:text-[3.1rem] lg:text-[3.6rem]">
              Terms and Conditions
            </h1>
            <p className="mt-5 max-w-2xl text-[1.0625rem] leading-[1.75] text-muted">
              The agreement between you and Celebora when you use the platform, create an account, purchase a package
              or publish a celebration website.
            </p>
            <div className="mt-6 flex flex-wrap gap-3 text-[0.78rem] text-muted">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/70 px-4 py-1.5">
                Effective <strong className="font-semibold text-ink">{TERMS_EFFECTIVE_DATE}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/70 px-4 py-1.5">
                Last updated <strong className="font-semibold text-ink">{TERMS_LAST_UPDATED}</strong>
              </span>
            </div>
          </div>
        </Container>
      </section>

      <section className="pb-24 lg:pb-32">
        <Container>
          <article className="mx-auto max-w-3xl rounded-[1.8rem] border border-line bg-white px-6 py-10 shadow-[var(--shadow-card)] sm:px-10 sm:py-12 lg:px-14 lg:py-16">
            <Markdown source={TERMS_BODY} />
          </article>
        </Container>
      </section>
    </>
  );
}
