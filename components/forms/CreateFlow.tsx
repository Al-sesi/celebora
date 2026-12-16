"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { SmartImage } from "@/components/ui/SmartImage";
import { WizardProgress } from "@/components/forms/WizardProgress";
import { occasionCategories } from "@/lib/occasions";
import { createProjectDraft } from "@/lib/actions/projects";
import type { TemplateDef } from "@/lib/templates";
import type { OccasionCategorySlug } from "@/lib/types";

export function CreateFlow({
  templates,
  allowedSlugs,
  requiredLabels,
  unlockHref,
}: {
  templates: TemplateDef[];
  allowedSlugs: string[];
  requiredLabels: Record<string, string>;
  unlockHref: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const planParam = params.get("plan");
  const styles = useMemo(() => Array.from(new Set(templates.map((t) => t.style))), [templates]);

  const initialTemplate = templates.find((t) => t.slug === params.get("template"))?.slug ?? null;
  const initialOccasion = params.get("occasion") ?? "";
  const initialCategory = occasionCategories.find(
    (c) => c.slug === initialOccasion || c.subOccasions.some((s) => s.slug === initialOccasion),
  );
  const initialSub =
    initialCategory?.subOccasions.find((s) => s.slug === initialOccasion)?.slug ?? null;

  const [step, setStep] = useState<1 | 2>(initialCategory ? 2 : 1);
  const [categorySlug, setCategorySlug] = useState<OccasionCategorySlug | null>(initialCategory?.slug ?? null);
  const [subSlug, setSubSlug] = useState<string | null>(initialSub);
  const [customName, setCustomName] = useState("");
  const [style, setStyle] = useState<string>(params.get("style") ?? "All");
  const selectedTemplate = initialTemplate;
  const [busyTemplate, setBusyTemplate] = useState<string | null>(null);
  const [error, setError] = useState("");

  const category = useMemo(
    () => occasionCategories.find((c) => c.slug === categorySlug) ?? null,
    [categorySlug],
  );

  const categoryTemplates = useMemo(() => {
    const matching = categorySlug ? templates.filter((t) => t.categories.includes(categorySlug)) : templates;
    const list = categorySlug && matching.length > 0 ? matching : templates;
    return style === "All" ? list : list.filter((t) => t.style === style);
  }, [categorySlug, style, templates]);

  function chooseCategory(slug: OccasionCategorySlug) {
    setCategorySlug(slug);
    setSubSlug(null);
    setCustomName("");
    setError("");
  }

  function goToTemplates() {
    setError("");
    if (!categorySlug || !subSlug) {
      setError("Choose what you are celebrating to continue.");
      return;
    }
    if (subSlug === "custom" && customName.trim().length < 2) {
      setError("Give your occasion a name to continue.");
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function selectTemplate(templateSlug: string) {
    if (!categorySlug || !subSlug) {
      setStep(1);
      return;
    }
    setError("");
    setBusyTemplate(templateSlug);
    const result = await createProjectDraft({
      category: categorySlug,
      occasionSlug: subSlug,
      customOccasion: subSlug === "custom" ? customName.trim() : undefined,
      templateSlug,
    });
    if (!result.ok || !result.id) {
      setBusyTemplate(null);
      setError(result.error || "Your website could not be created. Please try again.");
      return;
    }
    if (planParam) {
      const query = new URLSearchParams({ project: result.id, package: planParam, next: `/dashboard/websites/${result.id}` });
      router.push(`/dashboard/billing?${query.toString()}`);
      return;
    }
    router.push(`/create/${result.id}`);
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="rounded-[1.5rem] border border-line bg-white/80 px-5 py-4 sm:px-7">
        <WizardProgress step={step} />
      </div>

      {error ? (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[0.88rem] text-red-700">
          {error}
        </p>
      ) : null}

      {step === 1 ? (
        <section className="flex flex-col gap-8">
          <div>
            <h2 className="font-display text-[1.7rem] leading-tight text-ink sm:text-[2rem]">What are you celebrating?</h2>
            <p className="mt-2 text-[0.95rem] text-muted">Pick a category, then the occasion that fits best.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {occasionCategories.map((item) => {
              const active = categorySlug === item.slug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => chooseCategory(item.slug)}
                  aria-pressed={active}
                  className={`group overflow-hidden rounded-[1.4rem] border text-left transition-all duration-300 ease-[var(--ease-lux)] ${
                    active
                      ? "border-gold bg-white shadow-[var(--shadow-card)] ring-2 ring-gold/30"
                      : "border-line bg-white/70 hover:-translate-y-0.5 hover:bg-white hover:shadow-[var(--shadow-soft)]"
                  }`}
                >
                  <div className="relative aspect-[16/9] overflow-hidden">
                    <SmartImage
                      src={item.image}
                      alt={item.title}
                      className="h-full w-full"
                      imgClassName="transition-transform duration-700 group-hover:scale-105"
                    />
                    {active ? (
                      <span className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-ink text-ivory">
                        <Icon name="check" size={14} />
                      </span>
                    ) : null}
                  </div>
                  <div className="p-4">
                    <h3 className="font-display text-[1.25rem] leading-tight text-ink">{item.title}</h3>
                    <p className="mt-1.5 text-[0.85rem] leading-relaxed text-muted">{item.description}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {category ? (
            <div className="rounded-[1.5rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)] sm:p-7">
              <div className="flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
                <Icon name="sparkle" size={13} />
                {category.title}
              </div>
              <h3 className="mt-2 font-display text-[1.4rem] leading-tight text-ink">Choose your occasion</h3>
              <div className="mt-5 flex flex-wrap gap-2.5">
                {[...category.subOccasions, { slug: "custom", name: "Custom Occasion" }].map((sub) => {
                  const active = subSlug === sub.slug;
                  return (
                    <button
                      key={sub.slug}
                      type="button"
                      onClick={() => {
                        setSubSlug(sub.slug);
                        setError("");
                      }}
                      aria-pressed={active}
                      className={`rounded-full border px-4 py-2.5 text-[0.86rem] transition ${
                        active
                          ? "border-transparent bg-ink text-ivory shadow-[var(--shadow-soft)]"
                          : "border-line bg-white text-charcoal/80 hover:border-gold/60 hover:text-ink"
                      }`}
                    >
                      {sub.name}
                    </button>
                  );
                })}
              </div>

              {subSlug === "custom" ? (
                <label className="mt-5 flex max-w-md flex-col gap-2">
                  <span className="text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-muted">
                    Name your occasion
                  </span>
                  <input
                    value={customName}
                    onChange={(event) => setCustomName(event.target.value)}
                    maxLength={60}
                    placeholder="e.g. Baby Shower, Album Listening, Charity Gala"
                    className="w-full rounded-2xl border border-line bg-white px-4 py-3 text-[0.92rem] text-ink outline-none transition placeholder:text-muted/70 focus:border-gold"
                  />
                </label>
              ) : null}

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[0.85rem] text-muted">
                  {subSlug
                    ? subSlug === "custom"
                      ? customName.trim() || "Custom Occasion"
                      : category.subOccasions.find((s) => s.slug === subSlug)?.name
                    : "Select an occasion above."}
                </p>
                <button
                  type="button"
                  onClick={goToTemplates}
                  disabled={!subSlug}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-medium text-ivory shadow-[var(--shadow-soft)] transition hover:-translate-y-0.5 hover:bg-charcoal disabled:pointer-events-none disabled:opacity-40"
                >
                  Continue to designs
                  <Icon name="arrow-right" size={16} />
                </button>
              </div>
            </div>
          ) : null}
        </section>
      ) : (
        <section className="flex flex-col gap-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 text-[0.82rem] text-muted transition hover:text-ink"
              >
                <Icon name="arrow-left" size={14} />
                Back to occasion
              </button>
              <h2 className="mt-2 font-display text-[1.7rem] leading-tight text-ink sm:text-[2rem]">
                Choose a design
              </h2>
              <p className="mt-1.5 text-[0.93rem] text-muted">
                {category ? `${category.title} · ` : ""}
                {subSlug === "custom" ? customName.trim() || "Custom Occasion" : category?.subOccasions.find((s) => s.slug === subSlug)?.name}
                . Every detail can be changed later.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2" aria-label="Filter templates by style">
            {["All", ...styles].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setStyle(item)}
                aria-pressed={style === item}
                className={`rounded-full border px-4 py-2 text-[0.8rem] transition ${
                  style === item
                    ? "border-transparent bg-ink text-ivory"
                    : "border-line bg-white text-charcoal/80 hover:border-gold/60"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {categoryTemplates.length === 0 ? (
            <p className="rounded-2xl border border-line bg-white/70 px-5 py-10 text-center text-[0.9rem] text-muted">
              No designs in this style yet. Choose another style to see all templates.
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {categoryTemplates.map((template) => {
                const busy = busyTemplate === template.slug;
                const selected = selectedTemplate === template.slug;
                const locked = !allowedSlugs.includes(template.slug);
                return (
                  <article
                    key={template.slug}
                    className={`flex flex-col overflow-hidden rounded-[1.5rem] border bg-white transition-all duration-300 ${
                      selected ? "border-gold shadow-[var(--shadow-card)] ring-2 ring-gold/25" : "border-line shadow-[var(--shadow-soft)]"
                    }`}
                  >
                    <div className="relative aspect-[16/10] overflow-hidden">
                      <SmartImage src={template.image} alt={template.name} className="h-full w-full" />
                      <span className="absolute left-3 top-3 rounded-full bg-ivory/95 px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-gold-deep">
                        {template.style}
                      </span>
                      {locked ? (
                        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-ink/90 px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-ivory">
                          <Icon name="lock" size={11} />
                          {requiredLabels[template.slug] ?? "Higher package"}
                        </span>
                      ) : selected ? (
                        <span className="absolute right-3 top-3 rounded-full bg-ink px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-ivory">
                          Selected
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="font-display text-[1.3rem] leading-tight text-ink">{template.name}</h3>
                        <span className="shrink-0 text-[0.68rem] uppercase tracking-[0.12em] text-muted">
                          {template.occasionLabel}
                        </span>
                      </div>
                      <p className="mt-2 text-[0.86rem] leading-relaxed text-muted">{template.description}</p>
                      <ul className="mt-3 grid gap-1.5">
                        {template.features.slice(0, 4).map((feature) => (
                          <li key={feature} className="flex items-start gap-2 text-[0.8rem] text-charcoal/80">
                            <Icon name="check" size={13} className="mt-0.5 shrink-0 text-gold-deep" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                      <div className="mt-auto flex items-center gap-2.5 pt-5">
                        <Link
                          href={`/template-preview/${template.slug}`}
                          target="_blank"
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-line px-4 py-2.5 text-[0.82rem] font-medium text-ink transition hover:border-ink"
                        >
                          <Icon name="eye" size={14} />
                          Preview
                        </Link>
                        {locked ? (
                          <Link
                            href={unlockHref}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[0.82rem] font-medium text-ivory transition hover:bg-charcoal"
                          >
                            <Icon name="lock" size={13} />
                            Unlock templates
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void selectTemplate(template.slug)}
                            disabled={busyTemplate !== null}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[0.82rem] font-medium text-ivory transition hover:bg-charcoal disabled:opacity-50"
                          >
                            {busy ? "Creating…" : "Select Template"}
                            {!busy && <Icon name="arrow-right" size={14} />}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
