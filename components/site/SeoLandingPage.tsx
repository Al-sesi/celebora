import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { TemplateCard } from "@/components/site/TemplateCard";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { SmartImage } from "@/components/ui/SmartImage";
import { getSeoLanding, type SeoLanding } from "@/lib/seo-landings";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";
import { templates as builtInTemplates, type Template } from "@/lib/site";
import { listPublicTemplateCards } from "@/lib/template-catalog";

export async function SeoLandingPage({ landing }: { landing: SeoLanding }) {
  const cards = await listPublicTemplateCards();
  const bySlug = new Map(cards.map((card) => [card.slug, card]));
  const picked = landing.templateSlugs
    .map((slug) => bySlug.get(slug) ?? builtInTemplates.find((t) => t.slug === slug))
    .filter((t): t is Template => Boolean(t));

  const crumbs = [
    { name: "Home", path: "/" },
    { name: landing.navLabel, path: `/${landing.slug}` },
  ];
  const related = landing.related
    .map((slug) => getSeoLanding(slug))
    .filter((item): item is SeoLanding => Boolean(item));

  return (
    <>
      <JsonLd data={[breadcrumbJsonLd(crumbs), faqJsonLd(landing.faqs)]} />

      <section className="relative overflow-hidden pt-28 pb-14 sm:pt-32 lg:pt-36 lg:pb-20">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -left-40 -top-24 h-[30rem] w-[30rem] rounded-full bg-blush/40 blur-[130px]" />
          <div className="absolute -right-32 top-0 h-[28rem] w-[28rem] rounded-full bg-champagne/50 blur-[130px]" />
        </div>
        <Container>
          <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: landing.navLabel }]} />
          <div className="mt-8 grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
            <div>
              <span className="eyebrow text-gold-deep">
                <Icon name="sparkle" size={14} />
                {landing.eyebrow}
              </span>
              <h1 className="mt-5 font-display text-[2.35rem] leading-[1.07] text-ink sm:text-[3rem] lg:text-[3.5rem]">
                {landing.h1}
              </h1>
              <p className="mt-5 max-w-2xl text-[1.0625rem] leading-[1.75] text-muted">{landing.intro}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button href={landing.createHref} variant="gold" size="lg">
                  Start your website
                  <Icon name="arrow-right" size={18} className="transition-transform duration-300 group-hover:translate-x-1" />
                </Button>
                <Button href="/templates" variant="outline" size="lg">
                  Browse templates
                </Button>
              </div>
              <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.82rem] text-charcoal/65">
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="check" size={14} className="text-gold-deep" /> One-time payment
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="check" size={14} className="text-gold-deep" /> Set up in minutes
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="check" size={14} className="text-gold-deep" /> Built for sharing by link
                </span>
              </p>
            </div>
            <div className="relative">
              <div aria-hidden className="absolute -inset-3 -z-10 rounded-[2.2rem] border border-gold-soft/40" />
              <SmartImage
                src={landing.image}
                alt={landing.imageAlt}
                className="aspect-[4/3] w-full rounded-[1.8rem] shadow-[var(--shadow-card)]"
                sizes="(max-width: 1024px) 100vw, 45vw"
                priority
              />
            </div>
          </div>
        </Container>
      </section>

      <section className="relative bg-cream/50 py-16 lg:py-24">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <div>
              <span className="eyebrow text-gold-deep">
                <Icon name="help" size={14} />
                Why this is harder than it should be
              </span>
              <h2 className="mt-4 font-display text-[2rem] leading-[1.1] text-ink sm:text-[2.5rem]">{landing.problemTitle}</h2>
              <p className="mt-5 text-[1rem] leading-relaxed text-muted">{landing.problemBody}</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {landing.problemPoints.map((point) => (
                <li key={point} className="flex items-start gap-3 rounded-[1.3rem] border border-line bg-white p-5 text-[0.92rem] leading-relaxed text-charcoal shadow-[var(--shadow-soft)]">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gold-soft/25 text-gold-deep">
                    <Icon name="check" size={13} />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      <section className="py-16 lg:py-24">
        <Container>
          <div className="max-w-3xl">
            <span className="eyebrow text-gold-deep">
              <Icon name="sparkle" size={14} />
              What you get
            </span>
            <h2 className="mt-4 font-display text-[2rem] leading-[1.1] text-ink sm:text-[2.6rem]">{landing.featuresTitle}</h2>
            <p className="mt-5 text-[1.02rem] leading-relaxed text-muted">{landing.featuresIntro}</p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {landing.features.map((feature) => (
              <article key={feature.title} className="rounded-[1.5rem] border border-line bg-white p-6 shadow-[var(--shadow-soft)]">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-cream text-gold-deep">
                  <Icon name={feature.icon} size={19} />
                </span>
                <h3 className="mt-5 font-display text-[1.25rem] leading-snug text-ink">{feature.title}</h3>
                <p className="mt-2 text-[0.92rem] leading-relaxed text-muted">{feature.body}</p>
              </article>
            ))}
          </div>
        </Container>
      </section>

      <section className="relative bg-gradient-to-b from-blush-soft/50 via-ivory to-champagne/30 py-16 lg:py-24">
        <Container>
          <div className="max-w-3xl">
            <span className="eyebrow text-gold-deep">
              <Icon name="layout" size={14} />
              Design examples
            </span>
            <h2 className="mt-4 font-display text-[2rem] leading-[1.1] text-ink sm:text-[2.6rem]">{landing.templatesTitle}</h2>
            <p className="mt-5 text-[1.02rem] leading-relaxed text-muted">{landing.templatesIntro}</p>
          </div>

          {picked.length > 0 ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {picked.map((template) => (
                <TemplateCard key={template.slug} template={template} />
              ))}
            </div>
          ) : null}

          <div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-[1.6rem] border border-line bg-white p-6 shadow-[var(--shadow-soft)] sm:flex-row sm:items-center sm:p-8">
            <div className="max-w-2xl">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-gold-deep">{landing.demo.label}</p>
              <p className="mt-2 text-[0.98rem] leading-relaxed text-charcoal">{landing.demo.body}</p>
            </div>
            <Button href={`/template-preview/${landing.demo.templateSlug}`} variant="primary" size="md" className="shrink-0">
              Open the live demo
              <Icon name="arrow-up-right" size={16} />
            </Button>
          </div>
        </Container>
      </section>

      <section className="py-16 lg:py-24">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <div>
              <span className="eyebrow text-gold-deep">
                <Icon name="heart" size={14} />
                Why it works
              </span>
              <h2 className="mt-4 font-display text-[2rem] leading-[1.1] text-ink sm:text-[2.5rem]">{landing.benefitsTitle}</h2>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button href="/pricing" variant="outline" size="md">
                  See pricing
                </Button>
                <Button href="/blog" variant="ghost" size="md">
                  Read the guides
                  <Icon name="arrow-right" size={16} />
                </Button>
              </div>
            </div>
            <ol className="space-y-4">
              {landing.benefits.map((benefit, index) => (
                <li key={benefit.title} className="flex gap-5 rounded-[1.4rem] border border-line bg-white p-6 shadow-[var(--shadow-soft)]">
                  <span className="font-display text-[1.7rem] leading-none text-gold-deep">0{index + 1}</span>
                  <div>
                    <h3 className="font-display text-[1.22rem] leading-snug text-ink">{benefit.title}</h3>
                    <p className="mt-1.5 text-[0.93rem] leading-relaxed text-muted">{benefit.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </section>

      <section className="bg-cream/50 py-16 lg:py-24">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div>
              <span className="eyebrow text-gold-deep">
                <Icon name="message" size={14} />
                Common questions
              </span>
              <h2 className="mt-4 font-display text-[2rem] leading-[1.1] text-ink sm:text-[2.5rem]">
                {landing.navLabel}: questions, answered.
              </h2>
            </div>
            <div className="divide-y divide-line border-y border-line">
              {landing.faqs.map((faq) => (
                <details key={faq.question} className="group py-1">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5">
                    <h3 className="font-display text-[1.15rem] leading-snug text-ink sm:text-[1.3rem]">{faq.question}</h3>
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-white text-gold-deep transition-all duration-300 group-open:rotate-180 group-open:bg-ink group-open:text-ivory">
                      <Icon name="chevron-down" size={17} />
                    </span>
                  </summary>
                  <p className="-mt-1 max-w-2xl pb-6 pr-10 text-[0.95rem] leading-relaxed text-muted">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <section className="relative overflow-hidden py-20 lg:py-24">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-blush-soft/70 via-ivory to-champagne/50" />
        <Container>
          <div className="mx-auto max-w-3xl text-center">
            <span className="eyebrow justify-center text-gold-deep">
              <Icon name="sparkle" size={14} />
              Begin your celebration
            </span>
            <h2 className="mt-5 font-display text-[2.2rem] leading-[1.08] text-ink sm:text-[2.9rem]">{landing.cta.title}</h2>
            <p className="mx-auto mt-5 max-w-xl text-[1.02rem] leading-relaxed text-muted">{landing.cta.body}</p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button href={landing.createHref} variant="gold" size="lg">
                Create your website
                <Icon name="arrow-right" size={18} className="transition-transform duration-300 group-hover:translate-x-1" />
              </Button>
              <Button href="/templates" variant="outline" size="lg">
                Explore templates
              </Button>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-t border-line bg-white py-12">
        <Container>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-gold-deep">Related pages</p>
              <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[0.92rem]">
                {related.map((item) => (
                  <li key={item.slug}>
                    <Link href={`/${item.slug}`} className="text-charcoal underline-offset-4 transition-colors hover:text-gold-deep hover:underline">
                      {item.metaTitle.split(" — ")[0]}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/templates" className="text-charcoal underline-offset-4 transition-colors hover:text-gold-deep hover:underline">
                    All templates
                  </Link>
                </li>
                <li>
                  <Link href="/occasions" className="text-charcoal underline-offset-4 transition-colors hover:text-gold-deep hover:underline">
                    Occasions
                  </Link>
                </li>
                <li>
                  <Link href="/pricing" className="text-charcoal underline-offset-4 transition-colors hover:text-gold-deep hover:underline">
                    Pricing
                  </Link>
                </li>
                <li>
                  <Link href="/blog" className="text-charcoal underline-offset-4 transition-colors hover:text-gold-deep hover:underline">
                    Blog
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
