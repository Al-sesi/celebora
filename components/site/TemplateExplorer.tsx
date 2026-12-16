"use client";

import { useMemo, useState } from "react";
import { Reveal } from "@/components/ui/Reveal";
import { TemplateCard } from "@/components/site/TemplateCard";
import type { Template } from "@/lib/site";
import type { OccasionCategorySlug } from "@/lib/types";

export type CelebrationFilter = {
  slug: OccasionCategorySlug;
  label: string;
  description: string;
};

/** Template catalogue with a celebration filter, used on /templates. */
export function TemplateExplorer({
  items,
  celebrations,
}: {
  items: Template[];
  celebrations: CelebrationFilter[];
}) {
  const [active, setActive] = useState<OccasionCategorySlug | "all">("all");

  const shown = useMemo(
    () => (active === "all" ? items : items.filter((item) => item.categories?.includes(active))),
    [active, items],
  );
  const current = celebrations.find((celebration) => celebration.slug === active);

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter designs by celebration">
        <FilterChip
          label="All celebrations"
          count={items.length}
          selected={active === "all"}
          onClick={() => setActive("all")}
        />
        {celebrations.map((celebration) => (
          <FilterChip
            key={celebration.slug}
            label={celebration.label}
            count={items.filter((item) => item.categories?.includes(celebration.slug)).length}
            selected={active === celebration.slug}
            onClick={() => setActive(celebration.slug)}
          />
        ))}
      </div>

      <p aria-live="polite" className="mt-4 text-[0.9rem] text-muted">
        {current
          ? `${shown.length} ${shown.length === 1 ? "design" : "designs"} — ${current.description}`
          : `Showing all ${items.length} designs.`}
      </p>

      {shown.length === 0 ? (
        <p className="mt-8 rounded-[1.4rem] border border-line bg-white px-5 py-12 text-center text-[0.95rem] text-muted">
          No designs for this celebration yet. Try another filter.
        </p>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:gap-8">
          {shown.map((template, index) => (
            <Reveal key={template.slug} delay={((index % 3) + 1) as 1 | 2 | 3}>
              <TemplateCard template={template} />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}

function FilterChip({
  label,
  count,
  selected,
  onClick,
}: {
  label: string;
  count: number;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[0.85rem] font-medium transition ${
        selected ? "border-ink bg-ink text-ivory" : "border-line bg-white text-ink hover:border-ink"
      }`}
    >
      {label}
      <span className={`text-[0.75rem] ${selected ? "text-ivory/70" : "text-muted"}`}>{count}</span>
    </button>
  );
}
