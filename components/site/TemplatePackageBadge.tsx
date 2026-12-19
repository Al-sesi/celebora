import { templateTierLabel, type TemplateTier } from "@/lib/templates";

const TIER_STYLES: Record<TemplateTier, { shell: string; dot: string }> = {
  classic: {
    shell: "border-ivory/70 bg-ivory/90 text-charcoal shadow-[0_2px_10px_-4px_rgba(28,22,12,0.45)]",
    dot: "bg-gold-deep",
  },
  premium: {
    shell: "border-gold-soft/55 bg-ink/80 text-gold-soft shadow-[0_2px_10px_-4px_rgba(0,0,0,0.55)]",
    dot: "bg-gold-soft",
  },
  luxury: {
    shell:
      "border-gold-soft/80 bg-[linear-gradient(105deg,#efdcb2,#c9a763_52%,#a9853f)] text-ink shadow-[0_2px_12px_-4px_rgba(0,0,0,0.5)]",
    dot: "bg-ink/70",
  },
};

const SIZES = {
  sm: "gap-1.5 px-2.5 py-1 text-[0.56rem] tracking-[0.2em]",
  xs: "gap-1 px-1.5 py-[0.22rem] text-[0.5rem] tracking-[0.14em]",
} as const;

/** Catalogue package badge (CLASSIC · PREMIUM · LUXURY) shown on template cards and previews. */
export function TemplatePackageBadge({
  tier,
  size = "sm",
  className = "",
}: {
  tier: TemplateTier | string | null | undefined;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const key: TemplateTier = tier === "premium" || tier === "luxury" ? tier : "classic";
  const style = TIER_STYLES[key];
  return (
    <span
      data-package-tier={key}
      className={`pointer-events-none inline-flex select-none items-center whitespace-nowrap rounded-full border font-semibold uppercase leading-none backdrop-blur-md ${style.shell} ${SIZES[size]} ${className}`}
    >
      <span aria-hidden className={`h-1 w-1 shrink-0 rounded-full ${style.dot}`} />
      {templateTierLabel(key)}
    </span>
  );
}
