"use client";

import { useMemo, useState } from "react";
import { Reveal } from "@/components/ui/Reveal";
import { TemplateCard } from "@/components/site/TemplateCard";
import type { Template } from "@/lib/site";
import type { OccasionCategorySlug } from "@/lib/types";

export type CelebrationFilter = {
  id: string;
  label: string;
  description: string;
  category: OccasionCategorySlug;
};

type Collection = "all" | "featured" | "new" | "popular" | "luxury";
type PackageFilter = "all" | "classic" | "premium" | "luxury";

const COLLECTIONS: { id: Collection; label: string }[] = [
  { id: "all", label: "All designs" },
  { id: "featured", label: "Featured" },
  { id: "new", label: "New arrivals" },
  { id: "popular", label: "Popular" },
  { id: "luxury", label: "Luxury collection" },
];

const PACKAGES: { id: PackageFilter; label: string }[] = [
  { id: "all", label: "All packages" },
  { id: "classic", label: "Classic" },
  { id: "premium", label: "Premium" },
  { id: "luxury", label: "Luxury" },
];

function tierOf(item: Template): Exclude<PackageFilter, "all"> {
  return item.tier === "premium" || item.tier === "luxury" ? item.tier : "classic";
}

function matchesCollection(item: Template, collection: Collection): boolean {
  if (collection === "featured") return Boolean(item.featured);
  if (collection === "new") return Boolean(item.isNew);
  if (collection === "popular") return Boolean(item.popular);
  if (collection === "luxury") return item.tier === "luxury";
  return true;
}

/** 2 = built for this celebration, 1 = any-occasion design, 0 = not recommended for it. */
function occasionRank(item: Template, celebrationId: string): number {
  const occasions = item.occasions ?? [];
  if (occasions.includes(celebrationId) && !item.versatile) return 2;
  if (item.versatile) return 1;
  return 0;
}

/** Template catalogue with collection tabs, celebration filters and search, used on /templates. */
export function TemplateExplorer({
  items,
  celebrations,
}: {
  items: Template[];
  celebrations: CelebrationFilter[];
}) {
  const [collection, setCollection] = useState<Collection>("all");
  const [pkg, setPkg] = useState<PackageFilter>("all");
  const [active, setActive] = useState<string>("all");
  const [query, setQuery] = useState("");

  const occasionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const celebration of celebrations) {
      counts[celebration.id] = items.filter((item) => occasionRank(item, celebration.id) > 0).length;
    }
    return counts;
  }, [celebrations, items]);

  const collectionCounts = useMemo(() => {
    const counts: Record<Collection, number> = { all: items.length, featured: 0, new: 0, popular: 0, luxury: 0 };
    for (const item of items) {
      for (const c of COLLECTIONS) {
        if (c.id !== "all" && matchesCollection(item, c.id)) counts[c.id] += 1;
      }
    }
    return counts;
  }, [items]);

  const packageCounts = useMemo(() => {
    const counts: Record<PackageFilter, number> = { all: 0, classic: 0, premium: 0, luxury: 0 };
    for (const item of items) {
      if (!matchesCollection(item, collection)) continue;
      if (active !== "all" && occasionRank(item, active) === 0) continue;
      counts.all += 1;
      counts[tierOf(item)] += 1;
    }
    return counts;
  }, [active, collection, items]);

  const term = query.trim().toLowerCase();

  const shown = useMemo(() => {
    const celebration = active === "all" ? null : celebrations.find((c) => c.id === active) ?? null;
    const rows: { item: Template; rank: number; order: number }[] = [];
    items.forEach((item, order) => {
      if (!matchesCollection(item, collection)) return;
      if (pkg !== "all" && tierOf(item) !== pkg) return;
      let rank = 0;
      if (celebration) {
        rank = occasionRank(item, celebration.id);
        if (rank === 0) return;
      }
      if (term) {
        const labels = celebrations
          .filter((c) => item.occasions?.includes(c.id) || item.versatile)
          .map((c) => c.label)
          .join(" ");
        const haystack = `${item.name} ${item.style} ${item.occasion} ${item.description} ${labels} ${item.versatile ? "any celebration" : ""}`.toLowerCase();
        if (!haystack.includes(term)) return;
      }
      rows.push({ item, rank, order });
    });
    if (active === "all") return rows.map((row) => row.item);
    return rows.sort((a, b) => b.rank - a.rank || a.order - b.order).map((row) => row.item);
  }, [active, celebrations, collection, items, pkg, term]);

  const current = active === "all" ? null : celebrations.find((c) => c.id === active) ?? null;
  const packageLabel = pkg === "all" ? "" : `${PACKAGES.find((p) => p.id === pkg)?.label ?? pkg} package`;

  const summary = current
    ? `${shown.length} ${shown.length === 1 ? "design" : "designs"} for ${current.label}${packageLabel ? ` · ${packageLabel}` : ""}${term ? ` matching “${query.trim()}”` : ""} — ${current.description}`
    : term
      ? `${shown.length} ${shown.length === 1 ? "design" : "designs"}${packageLabel ? ` · ${packageLabel}` : ""} matching “${query.trim()}”.`
      : packageLabel
        ? `Showing ${shown.length} ${packageLabel} ${shown.length === 1 ? "design" : "designs"}.`
        : `Showing all ${shown.length} designs.`;

  const hasFilters = active !== "all" || collection !== "all" || pkg !== "all" || term.length > 0;
  const clearAll = () => {
    setActive("all");
    setCollection("all");
    setPkg("all");
    setQuery("");
  };

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Template collections">
          {COLLECTIONS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCollection(c.id)}
              aria-pressed={collection === c.id}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[0.82rem] font-semibold transition ${
                collection === c.id
                  ? "bg-ink text-ivory"
                  : "border border-line bg-white text-ink hover:border-ink"
              }`}
            >
              {c.label}
              <span className={`text-[0.72rem] ${collection === c.id ? "text-ivory/70" : "text-muted"}`}>
                {collectionCounts[c.id]}
              </span>
            </button>
          ))}
        </div>

        <label className="relative block w-full lg:max-w-xs">
          <span className="sr-only">Search templates</span>
          <svg
            viewBox="0 0 24 24"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or celebration…"
            className="w-full rounded-full border border-line bg-white py-2.5 pl-10 pr-4 text-[0.88rem] text-ink outline-none transition placeholder:text-muted focus:border-ink"
          />
        </label>
      </div>

      <div className="mt-5 border-t border-line pt-5">
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-muted">Browse by celebration</p>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter designs by celebration">
          <FilterChip label="All celebrations" count={items.length} selected={active === "all"} onClick={() => setActive("all")} />
          {celebrations.map((celebration) => (
            <FilterChip
              key={celebration.id}
              label={celebration.label}
              count={occasionCounts[celebration.id] ?? 0}
              selected={active === celebration.id}
              onClick={() => setActive(celebration.id)}
            />
          ))}
        </div>
      </div>

      <div className="mt-5 border-t border-line pt-5">
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-muted">Filter by package</p>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter designs by package">
          {PACKAGES.map((option) => (
            <FilterChip
              key={option.id}
              label={option.label}
              count={packageCounts[option.id]}
              selected={pkg === option.id}
              onClick={() => setPkg(option.id)}
            />
          ))}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-[0.9rem] text-muted">
          {summary}
        </p>
        {hasFilters && (
          <button
            type="button"
            onClick={clearAll}
            className="text-[0.78rem] font-semibold uppercase tracking-[0.16em] text-gold-deep underline-offset-4 hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="mt-8 rounded-[1.4rem] border border-line bg-white px-5 py-12 text-center">
          <p className="text-[0.95rem] text-muted">
            {term
              ? `No designs match “${query.trim()}”. Try another name or celebration.`
              : "No designs for this combination yet. Try another celebration or collection."}
          </p>
          <button
            type="button"
            onClick={clearAll}
            className="mt-5 inline-flex items-center justify-center rounded-full border border-ink px-5 py-2.5 text-[0.8rem] font-semibold text-ink transition hover:bg-ink hover:text-ivory"
          >
            Show all designs
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3 xl:gap-7">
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
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[0.82rem] font-medium transition ${
        selected ? "border-ink bg-ink text-ivory" : "border-line bg-white text-ink hover:border-ink"
      }`}
    >
      {label}
      <span className={`text-[0.72rem] ${selected ? "text-ivory/70" : "text-muted"}`}>{count}</span>
    </button>
  );
}
