import { Suspense } from "react";
import { connection } from "next/server";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PromotionPrice } from "@/components/sections/PromotionPrice";
import { formatDurationDays, formatStorageAllowance, priceLabelFor, type Package } from "@/lib/packages";
import { getPlatformSettings, listPublicPackages } from "@/lib/packages-server";
import { resolvePromotionsByPackage, type PublicPromotionPrice } from "@/lib/promotions";
import { listActivePromotions } from "@/lib/promotions-server";

/**
 * Pricing is read from the database on every request — admins change packages
 * and prices from the admin dashboard with no code edit or redeploy.
 */
export function Pricing() {
  return (
    <section id="pricing" className="relative bg-cream/60 py-20 lg:py-28">
      <Container>
        <Suspense fallback={<PricingSkeleton />}>
          <PricingContent />
        </Suspense>
      </Container>
    </section>
  );
}

function PricingSkeleton() {
  return (
    <div aria-hidden>
      <div className="mx-auto h-5 w-28 animate-pulse rounded-full bg-cream" />
      <div className="mx-auto mt-5 h-10 w-2/3 max-w-xl animate-pulse rounded-full bg-cream" />
      <div className="mx-auto mt-4 h-4 w-1/2 max-w-md animate-pulse rounded-full bg-cream" />
      <div className="mt-14 grid gap-6 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-[440px] animate-pulse rounded-[1.75rem] bg-white/70" />
        ))}
      </div>
    </div>
  );
}

async function PricingContent() {
  await connection();
  const now = new Date();
  const [packages, settings, activePromotions] = await Promise.all([
    listPublicPackages(),
    getPlatformSettings(),
    listActivePromotions(now),
  ]);
  const promotions = resolvePromotionsByPackage(activePromotions, packages, now);
  const serverNowMs = now.getTime();

  return (
    <>
      <SectionHeading
        eyebrow={settings.pricingEyebrow}
        eyebrowIcon="sparkle"
        title={settings.pricingHeading}
        description={settings.pricingDescription}
      />

      {packages.length === 0 ? (
        <p className="mx-auto mt-14 max-w-xl rounded-[1.5rem] border border-line bg-white px-6 py-8 text-center text-[0.95rem] text-muted shadow-[var(--shadow-soft)]">
          Packages are being updated right now. Please check back shortly.
        </p>
      ) : (
        <div
          className={`mt-14 grid gap-6 lg:items-center ${
            packages.length === 1 ? "mx-auto max-w-md lg:grid-cols-1" : packages.length === 2 ? "mx-auto max-w-3xl lg:grid-cols-2" : "lg:grid-cols-3"
          }`}
        >
          {packages.map((pkg, index) => (
            <Reveal key={pkg.id} delay={((index % 3) + 1) as 1 | 2 | 3} className="h-full">
              <PlanCard pkg={pkg} promo={promotions[pkg.slug] ?? null} serverNowMs={serverNowMs} />
            </Reveal>
          ))}
        </div>
      )}

      {settings.pricingNote ? (
        <p className="mx-auto mt-9 max-w-2xl text-center text-sm leading-relaxed text-muted">{settings.pricingNote}</p>
      ) : null}
    </>
  );
}

function PlanCard({ pkg, promo, serverNowMs }: { pkg: Package; promo: PublicPromotionPrice | null; serverNowMs: number }) {
  const dark = pkg.featured;
  const duration = formatDurationDays(pkg.hosting_duration_days);
  const subline = [pkg.billing_note, duration ? `${duration} online` : ""].filter(Boolean).join(" · ");
  const normalPriceLabel = priceLabelFor(pkg);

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
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gold/20 blur-[80px]" />
          <div className="relative mb-5 inline-flex w-fit items-center gap-2 rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-3.5 py-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-ink">
            <Icon name="star" size={12} />
            Recommended
          </div>
        </>
      ) : (
        <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full bg-cream px-3.5 py-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-gold-deep">
          <Icon name="heart" size={12} />
          {pkg.billing_note || "Package"}
        </div>
      )}

      <h3 className={`font-display text-[1.9rem] leading-none ${dark ? "text-ivory" : "text-ink"}`}>{pkg.name}</h3>
      <p className={`mt-3 text-[0.9rem] leading-relaxed ${dark ? "text-ivory/65" : "text-muted"}`}>{pkg.tagline}</p>

      {promo ? (
        <PromotionPrice promo={promo} normalPriceLabel={normalPriceLabel} subline={subline} serverNowMs={serverNowMs} dark={dark} />
      ) : (
        <div className="mt-7">
          <p className={`font-display text-[1.5rem] leading-tight ${dark ? "text-gold-soft" : "text-gold-deep"}`}>{normalPriceLabel}</p>
          <p className={`mt-1 text-[0.75rem] uppercase tracking-[0.16em] ${dark ? "text-ivory/45" : "text-muted/80"}`}>{subline}</p>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.72rem] font-semibold ${
            dark ? "bg-gold/15 text-gold-soft" : "bg-cream text-gold-deep"
          }`}
        >
          <Icon name="layers" size={13} />
          {formatStorageAllowance(pkg.storage_limit_bytes)} storage
        </span>
      </div>

      <div className={`my-7 h-px w-full ${dark ? "bg-ivory/12" : "bg-line"}`} />

      {pkg.description ? (
        <p className={`mb-5 text-[0.84rem] leading-relaxed ${dark ? "text-ivory/65" : "text-muted"}`}>{pkg.description}</p>
      ) : null}

      <ul className="flex flex-1 flex-col gap-3.5">
        {pkg.features.map((feature) => (
          <li key={feature} className="flex items-start gap-3">
            <span
              className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                dark ? "bg-gold/20 text-gold-soft" : "bg-blush-soft text-gold-deep"
              }`}
            >
              <Icon name="check" size={12} />
            </span>
            <span className={`text-[0.875rem] leading-relaxed ${dark ? "text-ivory/80" : "text-charcoal/80"}`}>{feature}</span>
          </li>
        ))}
      </ul>

      <Button href={`/create?plan=${encodeURIComponent(pkg.slug)}`} variant={dark ? "gold" : "primary"} size="lg" className="mt-9 w-full">
        {pkg.cta_label || "Create Your Website"}
        <Icon name="arrow-right" size={18} className="transition-transform duration-300 group-hover:translate-x-1" />
      </Button>
    </div>
  );
}
