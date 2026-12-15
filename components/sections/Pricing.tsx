import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { pricingPlans, pricingNote, type PricingPlan } from "@/lib/site";

export function Pricing() {
  return (
    <section id="pricing" className="relative bg-cream/60 py-20 lg:py-28">
      <Container>
        <SectionHeading
          eyebrow="Packages"
          eyebrowIcon="sparkle"
          title="Three experiences, one beautiful celebration."
          description="Choose the level of detail that suits your day. Every package begins with a website you will be proud to share."
        />

        <div className="mt-14 grid gap-6 lg:grid-cols-3 lg:items-center">
          {pricingPlans.map((plan, index) => (
            <Reveal
              key={plan.slug}
              delay={((index % 3) + 1) as 1 | 2 | 3}
              className="h-full"
            >
              <PlanCard plan={plan} />
            </Reveal>
          ))}
        </div>

        <p className="mx-auto mt-9 max-w-2xl text-center text-sm leading-relaxed text-muted">
          {pricingNote}
        </p>
      </Container>
    </section>
  );
}

function PlanCard({ plan }: { plan: PricingPlan }) {
  const dark = plan.highlighted;

  return (
    <div
      className={`relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border p-7 transition-all duration-500 ease-[var(--ease-lux)] sm:p-8 ${
        dark
          ? "border-transparent bg-ink text-ivory shadow-[var(--shadow-lift)] lg:-my-4 lg:py-12"
          : "border-line bg-white shadow-[var(--shadow-soft)] hover:-translate-y-1 hover:shadow-[var(--shadow-card)]"
      }`}
    >
      {dark ? (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gold/20 blur-[80px]"
          />
          <div className="relative mb-5 inline-flex w-fit items-center gap-2 rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-3.5 py-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-ink">
            <Icon name="sparkle" size={12} />
            Most popular
          </div>
        </>
      ) : (
        <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full bg-cream px-3.5 py-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-gold-deep">
          <Icon name="heart" size={12} />
          {plan.name === "Luxury" ? "Bespoke" : "Great start"}
        </div>
      )}

      <h3
        className={`font-display text-[1.9rem] leading-none ${
          dark ? "text-ivory" : "text-ink"
        }`}
      >
        {plan.name}
      </h3>
      <p
        className={`mt-3 text-[0.9rem] leading-relaxed ${
          dark ? "text-ivory/65" : "text-muted"
        }`}
      >
        {plan.tagline}
      </p>

      <div className="mt-7">
        <p
          className={`font-display text-[1.5rem] leading-tight ${
            dark ? "text-gold-soft" : "text-gold-deep"
          }`}
        >
          {plan.priceLabel}
        </p>
        <p className={`mt-1 text-[0.75rem] uppercase tracking-[0.16em] ${dark ? "text-ivory/45" : "text-muted/80"}`}>
          {plan.billingNote}
        </p>
      </div>

      <div className={`my-7 h-px w-full ${dark ? "bg-ivory/12" : "bg-line"}`} />

      <ul className="flex flex-1 flex-col gap-3.5">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-3">
            <span
              className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                dark ? "bg-gold/20 text-gold-soft" : "bg-blush-soft text-gold-deep"
              }`}
            >
              <Icon name="check" size={12} />
            </span>
            <span
              className={`text-[0.875rem] leading-relaxed ${
                dark ? "text-ivory/80" : "text-charcoal/80"
              }`}
            >
              {feature}
            </span>
          </li>
        ))}
      </ul>

      <Button
        href={plan.cta.href}
        variant={dark ? "gold" : "primary"}
        size="lg"
        className="mt-9 w-full"
      >
        {plan.cta.label}
        <Icon
          name="arrow-right"
          size={18}
          className="transition-transform duration-300 group-hover:translate-x-1"
        />
      </Button>
    </div>
  );
}
