"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { SmartImage } from "@/components/ui/SmartImage";
import { WizardProgress } from "@/components/forms/WizardProgress";
import {
  CUSTOM_SUB_SLUG,
  OTHER_CELEBRATION_ID,
  celebrationChoices,
  celebrationImage,
  celebrationSubLabel,
  celebrationSubOptions,
  defaultSubForChoice,
  getCelebrationChoice,
  isValidCelebrationSub,
} from "@/lib/celebrations";
import {
  CUSTOM_OCCASION_MAX,
  buildCreateHref,
  cleanCustomOccasion,
  clearPendingProject,
  clearStoredDraft,
  loadPendingProject,
  loadStoredDraft,
  occasionIsComplete,
  pendingFromSelection,
  pendingMatches,
  resolveDraft,
  savePendingProject,
  saveStoredDraft,
  selectionFromDraft,
  type CreateDraft,
} from "@/lib/create-flow";
import { createProjectDraft } from "@/lib/actions/projects";
import type { TemplateDef } from "@/lib/templates";

type Stage = "occasion" | "design";

export function CreateFlow({
  stage,
  templates,
  allowedSlugs,
  requiredLabels,
  unlockHref,
}: {
  stage: Stage;
  templates: TemplateDef[];
  allowedSlugs: string[];
  requiredLabels: Record<string, string>;
  unlockHref: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [draft, setDraft] = useState<CreateDraft>(() => resolveDraft(searchParams, null).draft);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [style, setStyle] = useState<string>("All");
  const submittingRef = useRef(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Restore progress once on mount: URL params win, then any draft saved in this tab.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const resetRequested = searchParams.get("reset") === "1";
      if (resetRequested) {
        clearStoredDraft();
        clearPendingProject();
        if (window.location.search) window.history.replaceState(null, "", "/create");
      }
      const stored = resetRequested ? null : loadStoredDraft();
      const resolved = resolveDraft(searchParams, stored);
      const rawTemplate = searchParams.get("template");
      const missingTemplate = Boolean(resolved.draft.template) && !templates.some((t) => t.slug === resolved.draft.template);
      const cleanDraft: CreateDraft = missingTemplate ? { ...resolved.draft, template: "" } : resolved.draft;
      setDraft(cleanDraft);
      if (!resetRequested) saveStoredDraft(cleanDraft);
      const notices: string[] = [];
      if (resolved.invalidTemplate || (rawTemplate !== null && !resolved.draft.template)) {
        notices.push("The design you picked isn't available anymore. Pick your occasion and choose another design.");
      } else if (missingTemplate) {
        notices.push("The design you picked isn't available anymore. Pick your occasion and choose another design.");
      }
      if (resolved.invalidOccasion) {
        notices.push("We couldn't find that occasion. Choose what you're celebrating below.");
      }
      setNotice(notices[0] ?? "");
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choice = useMemo(() => getCelebrationChoice(draft.occasion), [draft.occasion]);
  const subOptions = useMemo(() => (choice ? celebrationSubOptions(choice) : []), [choice]);
  const templateDef = useMemo(
    () => (draft.template ? templates.find((t) => t.slug === draft.template) ?? null : null),
    [draft.template, templates],
  );
  const templateLocked = templateDef ? !allowedSlugs.includes(templateDef.slug) : false;
  const canSkipDesign = Boolean(templateDef && !templateLocked);
  const complete = occasionIsComplete(choice, draft);
  const busy = submitting !== null;

  // The design stage needs a chosen celebration; otherwise send the user back to step 1.
  useEffect(() => {
    if (stage === "design" && ready && !choice) {
      router.replace(buildCreateHref("/create", draft));
    }
  }, [stage, ready, choice, router, draft]);

  const categoryPool = useMemo(() => {
    const categorySlug = choice?.category ?? null;
    const matching = categorySlug ? templates.filter((t) => t.categories.includes(categorySlug)) : templates;
    return categorySlug && matching.length > 0 ? matching : templates;
  }, [choice, templates]);
  const styles = useMemo(() => Array.from(new Set(categoryPool.map((t) => t.style))), [categoryPool]);
  const activeStyle = style !== "All" && styles.includes(style) ? style : "All";
  const categoryTemplates = useMemo(
    () => (activeStyle === "All" ? categoryPool : categoryPool.filter((t) => t.style === activeStyle)),
    [activeStyle, categoryPool],
  );

  function applyDraft(next: CreateDraft, syncUrl = stage === "occasion") {
    setDraft(next);
    saveStoredDraft(next);
    if (syncUrl && typeof window !== "undefined") {
      window.history.replaceState(null, "", buildCreateHref("/create", next));
    }
  }

  function chooseCelebration(id: string) {
    const picked = getCelebrationChoice(id);
    if (!picked) return;
    const next: CreateDraft = {
      ...draft,
      occasion: picked.id,
      sub: defaultSubForChoice(picked),
      custom: picked.id === OTHER_CELEBRATION_ID ? draft.custom : "",
    };
    setError("");
    applyDraft(next);
    // Bring the next controls into view when the grid is long (especially on phones).
    window.setTimeout(() => panelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 80);
  }

  function chooseSub(sub: string) {
    if (!choice) return;
    setError("");
    applyDraft({ ...draft, sub });
  }

  function handleCustomChange(value: string) {
    const next: CreateDraft = { ...draft, custom: value.slice(0, CUSTOM_OCCASION_MAX) };
    setDraft(next);
    saveStoredDraft(next);
    setError("");
  }

  function handleCustomBlur() {
    if (!choice) return;
    applyDraft({ ...draft, custom: cleanCustomOccasion(draft.custom) });
  }

  async function startProject(templateSlug: string, current: CreateDraft) {
    if (submittingRef.current) return;
    const selection = selectionFromDraft({ ...current, template: templateSlug });
    if (!selection) {
      setError("Choose what you're celebrating to continue.");
      return;
    }
    submittingRef.current = true;
    setError("");
    setSubmitting(templateSlug);
    const pending = loadPendingProject();
    const reuseId = pendingMatches(pending, selection) ? pending?.id : undefined;
    try {
      const result = await createProjectDraft({
        category: selection.category,
        occasionSlug: selection.occasionSlug,
        customOccasion: selection.customOccasion || undefined,
        templateSlug: selection.template,
        reuseId,
      });
      if (!result.ok || !result.id) {
        submittingRef.current = false;
        setSubmitting(null);
        setError(result.error || "Your website could not be created. Please try again.");
        return;
      }
      savePendingProject(pendingFromSelection(result.id, selection));
      clearStoredDraft();
      if (current.plan) {
        const query = new URLSearchParams({ project: result.id, package: current.plan, next: `/dashboard/websites/${result.id}` });
        router.push(`/dashboard/billing?${query.toString()}`);
        return;
      }
      router.push(`/create/${result.id}`);
    } catch {
      submittingRef.current = false;
      setSubmitting(null);
      setError("Your website could not be created right now. Please try again.");
    }
  }

  async function handleContinue() {
    if (busy || submittingRef.current) return;
    if (!choice) {
      setError("Choose what you are celebrating to continue.");
      return;
    }
    if (!occasionIsComplete(choice, draft)) {
      setError(choice.id === OTHER_CELEBRATION_ID ? "Give your celebration a name to continue." : "Choose an option to continue.");
      return;
    }
    setError("");
    const normalized: CreateDraft = {
      ...draft,
      occasion: choice.id,
      sub: choice.id === OTHER_CELEBRATION_ID ? CUSTOM_SUB_SLUG : isValidCelebrationSub(choice, draft.sub) ? draft.sub : choice.defaultSub,
      custom: choice.id === OTHER_CELEBRATION_ID ? cleanCustomOccasion(draft.custom) : "",
    };
    if (canSkipDesign && templateDef) {
      await startProject(templateDef.slug, normalized);
      return;
    }
    saveStoredDraft(normalized);
    setDraft(normalized);
    submittingRef.current = true;
    setSubmitting("navigate");
    router.push(buildCreateHref("/create/design", normalized));
  }

  if (stage === "design" && (!ready || !choice)) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <div className="h-16 animate-pulse rounded-[1.5rem] bg-cream" />
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-[380px] animate-pulse rounded-[1.5rem] bg-cream" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <div className="rounded-[1.5rem] border border-line bg-white/80 px-5 py-4 sm:px-7">
        <WizardProgress step={stage === "occasion" ? 1 : 2} />
      </div>

      {notice ? (
        <p role="status" className="rounded-2xl border border-gold/40 bg-champagne/30 px-4 py-3 text-[0.86rem] text-charcoal">
          {notice}
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[0.88rem] text-red-700">
          {error}
        </p>
      ) : null}

      {stage === "occasion" ? (
        <section className="flex flex-col gap-6 sm:gap-8" aria-labelledby="celebration-heading">
          {templateDef ? (
            <DesignConfirmation
              template={templateDef}
              locked={templateLocked}
              lockLabel={requiredLabels[templateDef.slug] ?? "a higher package"}
              unlockHref={unlockHref}
              changeHref={complete ? buildCreateHref("/create/design", draft) : undefined}
              description={
                templateLocked
                  ? "This design is not part of your current package yet. Unlock it, or change to another design after choosing your occasion."
                  : "This design will be used for your website. You won't need to pick it again."
              }
            />
          ) : null}

          <div>
            <h2 id="celebration-heading" className="font-display text-[1.7rem] leading-tight text-ink sm:text-[2rem]">
              What are you celebrating?
            </h2>
            <p className="mt-2 text-[0.95rem] text-muted">Choose one. If it isn&apos;t listed, pick Other and name it yourself.</p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {celebrationChoices.map((item) => {
              const active = draft.occasion === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => chooseCelebration(item.id)}
                  aria-pressed={active}
                  className={`group overflow-hidden rounded-[1.25rem] border text-left transition-all duration-300 ease-[var(--ease-lux)] sm:rounded-[1.4rem] ${
                    active
                      ? "border-gold bg-white shadow-[var(--shadow-card)] ring-2 ring-gold/30"
                      : "border-line bg-white/70 hover:-translate-y-0.5 hover:bg-white hover:shadow-[var(--shadow-soft)]"
                  }`}
                >
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <SmartImage
                      src={celebrationImage(item)}
                      alt={`${item.label} celebration`}
                      className="h-full w-full"
                      imgClassName="transition-transform duration-700 group-hover:scale-105"
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    />
                    {active ? (
                      <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-ink text-ivory sm:right-3 sm:top-3 sm:h-7 sm:w-7">
                        <Icon name="check" size={13} />
                      </span>
                    ) : null}
                  </div>
                  <div className="p-3 sm:p-4">
                    <h3 className="font-display text-[1.05rem] leading-tight text-ink sm:text-[1.2rem]">{item.label}</h3>
                    <p className="mt-1 hidden text-[0.8rem] leading-snug text-muted sm:block">{item.description}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {choice ? (
            <div ref={panelRef} className="scroll-mt-24 rounded-[1.5rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)] sm:p-7">
              <div className="flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
                <Icon name="sparkle" size={13} />
                {choice.label}
              </div>

              {subOptions.length > 1 ? (
                <>
                  <h3 className="mt-2 font-display text-[1.4rem] leading-tight text-ink">Tell us a little more</h3>
                  <p className="mt-1.5 text-[0.88rem] text-muted">Pick the option that fits best. You can change this later.</p>
                  <div className="mt-4 flex flex-wrap gap-2 sm:gap-2.5">
                    {subOptions.map((sub) => {
                      const active = draft.sub === sub.slug;
                      return (
                        <button
                          key={sub.slug}
                          type="button"
                          onClick={() => chooseSub(sub.slug)}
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
                </>
              ) : null}

              {choice.id === OTHER_CELEBRATION_ID ? (
                <label className="mt-4 flex max-w-md flex-col gap-2">
                  <span className="text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-muted">Name your celebration</span>
                  <input
                    value={draft.custom}
                    onChange={(event) => handleCustomChange(event.target.value)}
                    onBlur={handleCustomBlur}
                    maxLength={CUSTOM_OCCASION_MAX}
                    placeholder="e.g. Baby Shower, Album Listening, Charity Gala"
                    autoComplete="off"
                    className="w-full rounded-2xl border border-line bg-white px-4 py-3 text-[0.92rem] text-ink outline-none transition placeholder:text-muted/70 focus:border-gold"
                  />
                  <span className="text-[0.78rem] text-muted">This becomes the working title of your website.</span>
                </label>
              ) : null}

              <div className="mt-6 flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[0.88rem] text-muted">
                  <span className="font-medium text-ink">{choice.label}</span>
                  {subOptions.length > 1
                    ? ` · ${celebrationSubLabel(choice, draft.sub, draft.custom)}`
                    : choice.id === OTHER_CELEBRATION_ID
                      ? cleanCustomOccasion(draft.custom)
                        ? ` · ${cleanCustomOccasion(draft.custom)}`
                        : " · Not named yet"
                      : ""}
                  {canSkipDesign ? " · Design selected" : ""}
                </p>
                <button
                  type="button"
                  onClick={() => void handleContinue()}
                  disabled={!complete || busy}
                  aria-busy={busy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-medium text-ivory shadow-[var(--shadow-soft)] transition hover:-translate-y-0.5 hover:bg-charcoal disabled:pointer-events-none disabled:opacity-40 sm:w-auto"
                >
                  {busy ? (canSkipDesign ? "Creating your website…" : "Opening designs…") : canSkipDesign ? "Continue to details" : "Continue to design"}
                  {busy ? (
                    <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  ) : (
                    <Icon name="arrow-right" size={16} />
                  )}
                </button>
              </div>
              {!complete ? (
                <p className="mt-3 text-[0.8rem] text-muted">
                  {choice.id === OTHER_CELEBRATION_ID
                    ? "Enter a name above to continue."
                    : subOptions.length > 1
                      ? "Choose an option above to continue."
                      : "Complete this step to continue."}
                </p>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : (
        <section className="flex flex-col gap-6" aria-labelledby="design-heading">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Link
                href={buildCreateHref("/create", draft)}
                className="inline-flex items-center gap-1.5 text-[0.82rem] text-muted transition hover:text-ink"
              >
                <Icon name="arrow-left" size={14} />
                Back to occasion
              </Link>
              <h2 id="design-heading" className="mt-2 font-display text-[1.7rem] leading-tight text-ink sm:text-[2rem]">
                Choose a design
              </h2>
              <p className="mt-1.5 text-[0.93rem] text-muted">
                {choice
                  ? choice.id === OTHER_CELEBRATION_ID
                    ? cleanCustomOccasion(draft.custom) || choice.label
                    : subOptions.length > 1
                      ? `${choice.label} · ${celebrationSubLabel(choice, draft.sub, draft.custom)}`
                      : choice.label
                  : ""}
                . Preview any design, then use it for your website.
              </p>
            </div>
          </div>

          {templateDef ? (
            <DesignConfirmation
              template={templateDef}
              locked={templateLocked}
              lockLabel={requiredLabels[templateDef.slug] ?? "a higher package"}
              unlockHref={unlockHref}
              description={
                templateLocked
                  ? "This design is not part of your current package yet. Unlock it, or pick another design below."
                  : "Your chosen design carries over. Continue to details, or pick a different design below."
              }
              continuing={submitting === templateDef.slug}
              continueDisabled={busy || !complete}
              onContinue={templateLocked ? undefined : () => void startProject(templateDef.slug, draft)}
            />
          ) : null}

          <div className="flex flex-wrap gap-2" aria-label="Filter templates by style">
            {["All", ...styles].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setStyle(item)}
                aria-pressed={activeStyle === item}
                className={`rounded-full border px-4 py-2 text-[0.8rem] transition ${
                  activeStyle === item ? "border-transparent bg-ink text-ivory" : "border-line bg-white text-charcoal/80 hover:border-gold/60"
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
                const cardBusy = submitting === template.slug;
                const selected = draft.template === template.slug;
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
                          rel="noopener noreferrer"
                          className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border border-line px-4 py-2.5 text-[0.82rem] font-medium text-ink transition hover:border-ink"
                        >
                          <Icon name="eye" size={14} />
                          Preview
                        </Link>
                        {locked ? (
                          <Link
                            href={unlockHref}
                            className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[0.82rem] font-medium text-ivory transition hover:bg-charcoal"
                          >
                            <Icon name="lock" size={13} />
                            Unlock templates
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void startProject(template.slug, draft)}
                            disabled={busy}
                            aria-busy={cardBusy}
                            className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[0.82rem] font-medium text-ivory transition hover:bg-charcoal disabled:opacity-50"
                          >
                            {cardBusy ? (
                              <>
                                Creating…
                                <span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                              </>
                            ) : (
                              <>
                                Use this template
                                <Icon name="arrow-right" size={14} />
                              </>
                            )}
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

function DesignConfirmation({
  template,
  locked,
  lockLabel,
  unlockHref,
  description,
  changeHref,
  onContinue,
  continuing = false,
  continueDisabled = false,
}: {
  template: TemplateDef;
  locked: boolean;
  lockLabel: string;
  unlockHref: string;
  description: string;
  changeHref?: string;
  onContinue?: () => void;
  continuing?: boolean;
  continueDisabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-[1.5rem] border border-gold/40 bg-white p-4 shadow-[var(--shadow-soft)] sm:flex-row sm:items-center sm:gap-5 sm:p-5">
      <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-2xl bg-cream sm:h-20 sm:w-32">
        <SmartImage src={template.image} alt={`${template.name} design preview`} className="h-full w-full" sizes="(max-width: 640px) 100vw, 128px" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
          <Icon name={locked ? "lock" : "check-circle"} size={13} />
          {locked ? "Selected design · locked" : "Selected design"}
        </p>
        <p className="mt-1 font-display text-[1.35rem] leading-tight text-ink">
          {template.name}
          <span className="ml-2 font-sans text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-muted">{template.style}</span>
        </p>
        <p className="mt-1 text-[0.84rem] leading-relaxed text-muted">
          {locked ? `Included with ${lockLabel}. ${description}` : description}
        </p>
      </div>
      <div className="flex flex-col gap-2.5 sm:shrink-0 sm:flex-row sm:items-center">
        {locked ? (
          <Link
            href={unlockHref}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-[0.82rem] font-medium text-ivory transition hover:bg-charcoal"
          >
            <Icon name="lock" size={13} />
            Unlock templates
          </Link>
        ) : null}
        {onContinue ? (
          <button
            type="button"
            onClick={onContinue}
            disabled={continueDisabled}
            aria-busy={continuing}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-5 py-2.5 text-[0.82rem] font-semibold text-ink shadow-[var(--shadow-gold)] transition hover:-translate-y-0.5 hover:brightness-[1.04] disabled:pointer-events-none disabled:opacity-50"
          >
            {continuing ? (
              <>
                Creating…
                <span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
              </>
            ) : (
              <>
                Continue to details
                <Icon name="arrow-right" size={14} />
              </>
            )}
          </button>
        ) : null}
        {changeHref ? (
          <Link
            href={changeHref}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-line px-5 py-2.5 text-[0.82rem] font-medium text-ink transition hover:border-ink"
          >
            <Icon name="layout" size={14} />
            Change design
          </Link>
        ) : null}
      </div>
    </div>
  );
}
