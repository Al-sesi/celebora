"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SmartImage } from "@/components/ui/SmartImage";
import { occasions, pricingPlans, templates } from "@/lib/site";

/**
 * The start of the website-building journey.
 *
 * INTEGRATION POINT: this flow collects the first choices (occasion, design,
 * package). Account creation and the actual builder are not connected yet, so
 * "Continue" leads to the sign-in step and the banner below explains clearly
 * what happens next. When the dashboard exists, branch from here into it.
 */
export function CreateFlow() {
  const [occasion, setOccasion] = useState<string | null>(null);
  const [template, setTemplate] = useState<string | null>(null);
  const [plan, setPlan] = useState<string | null>(null);

  // Prefill from the query string (e.g. ?occasion=weddings&template=aurelia&plan=premium)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setOccasion(params.get("occasion"));
    setTemplate(params.get("template"));
    setPlan(params.get("plan"));
  }, []);

  const chosenOccasion = occasions.find((item) => item.slug === occasion);
  const chosenTemplate = templates.find((item) => item.slug === template);
  const chosenPlan = pricingPlans.find((item) => item.slug === plan);

  const query = [
    occasion ? `occasion=${occasion}` : "",
    template ? `template=${template}` : "",
    plan ? `plan=${plan}` : "",
  ]
    .filter(Boolean)
    .join("&");

  const continueHref = query ? `/login?${query}` : "/login";

  return (
    <div className="flex flex-col gap-12 lg:gap-16">
      <p className="flex items-start gap-3 rounded-[1.25rem] border border-dashed border-gold/50 bg-blush-soft px-5 py-4 text-[0.85rem] leading-relaxed text-gold-deep">
        <Icon name="sparkle" size={17} className="mt-0.5 shrink-0" />
        <span>
          A preview of the setup journey. Accounts and the live website builder are being
          connected — everything below is ready to plug straight in.
        </span>
      </p>

      {/* Step 1 — occasion */}
      <Step
        number="01"
        title="What are you celebrating?"
        hint="Choose the occasion you are planning."
      >
        <div className="flex flex-wrap gap-2.5">
          {occasions.map((item) => {
            const isActive = item.slug === occasion;
            return (
              <button
                key={item.slug}
                type="button"
                onClick={() => setOccasion(item.slug)}
                aria-pressed={isActive}
                className={`rounded-full border px-4 py-2.5 text-sm transition-all duration-300 ${
                  isActive
                    ? "border-transparent bg-ink text-ivory shadow-[var(--shadow-soft)]"
                    : "border-line bg-white text-charcoal/80 hover:border-gold/50 hover:text-ink"
                }`}
              >
                {item.title}
              </button>
            );
          })}
        </div>
      </Step>

      {/* Step 2 — design */}
      <Step
        number="02"
        title="Choose a design"
        hint="Pick the template that feels right. You can change everything later."
      >
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {templates.map((item) => {
            const isActive = item.slug === template;
            return (
              <button
                key={item.slug}
                type="button"
                onClick={() => setTemplate(item.slug)}
                aria-pressed={isActive}
                className={`group overflow-hidden rounded-[1.25rem] border text-left transition-all duration-400 ease-[var(--ease-lux)] ${
                  isActive
                    ? "border-gold shadow-[var(--shadow-card)]"
                    : "border-line hover:-translate-y-0.5 hover:shadow-[var(--shadow-soft)]"
                }`}
              >
                <div className="relative aspect-[16/11] overflow-hidden">
                  <SmartImage
                    src={item.image}
                    alt={item.name}
                    className="h-full w-full"
                    imgClassName="transition-transform duration-700 group-hover:scale-105"
                  />
                  {isActive ? (
                    <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-ink text-ivory">
                      <Icon name="check" size={13} />
                    </span>
                  ) : null}
                </div>
                <div className="bg-white p-3">
                  <p className="font-display text-[1.05rem] leading-tight text-ink">
                    {item.name}
                  </p>
                  <p className="mt-0.5 text-[0.68rem] uppercase tracking-[0.14em] text-gold-deep">
                    {item.style}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </Step>

      {/* Step 3 — package */}
      <Step
        number="03"
        title="Choose a package"
        hint="You can decide later — this only helps us prepare."
      >
        <div className="grid gap-4 sm:grid-cols-3">
          {pricingPlans.map((item) => {
            const isActive = item.slug === plan;
            return (
              <button
                key={item.slug}
                type="button"
                onClick={() => setPlan(item.slug)}
                aria-pressed={isActive}
                className={`rounded-[1.25rem] border p-5 text-left transition-all duration-400 ease-[var(--ease-lux)] ${
                  isActive
                    ? "border-gold bg-white shadow-[var(--shadow-card)]"
                    : "border-line bg-white/60 hover:border-gold/40 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="font-display text-[1.3rem] leading-none text-ink">
                    {item.name}
                  </p>
                  {item.highlighted ? (
                    <span className="rounded-full bg-cream px-2.5 py-1 text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-gold-deep">
                      Popular
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 text-[0.85rem] leading-relaxed text-muted">
                  {item.tagline}
                </p>
                <p className="mt-3 text-[0.8rem] font-medium text-gold-deep">
                  {item.priceLabel}
                </p>
              </button>
            );
          })}
        </div>
      </Step>

      {/* Summary */}
      <div className="rounded-[1.75rem] border border-line bg-cream/70 p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="eyebrow text-gold-deep">
              <Icon name="sparkle" size={13} />
              Your celebration so far
            </span>
            <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
              <Summary label="Occasion" value={chosenOccasion?.title ?? "Not chosen yet"} />
              <Summary label="Design" value={chosenTemplate?.name ?? "Not chosen yet"} />
              <Summary label="Package" value={chosenPlan?.name ?? "Not chosen yet"} />
            </div>
          </div>

          <Button href={continueHref} variant="gold" size="lg" className="shrink-0">
            Continue
            <Icon
              name="arrow-right"
              size={18}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Button>
        </div>
      </div>
    </div>
  );
}

function Step({
  number,
  title,
  hint,
  children,
}: {
  number: string;
  title: string;
  hint: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline gap-3">
        <span className="font-display text-sm text-gold-deep">Step {number}</span>
        <h2 className="font-display text-[1.5rem] leading-tight text-ink sm:text-[1.8rem]">
          {title}
        </h2>
      </div>
      <p className="mt-1.5 text-[0.9rem] text-muted">{hint}</p>
      <div className="mt-6">{children}</div>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[0.68rem] uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className="mt-1 font-display text-[1.1rem] text-ink">{value}</p>
    </div>
  );
}
