import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SmartImage } from "@/components/ui/SmartImage";
import { BrowserFrame } from "@/components/ui/BrowserFrame";
import type { Template } from "@/lib/site";

export function TemplateCard({ template }: { template: Template }) {
  return (
    <article className="group flex h-full flex-col rounded-[1.6rem] border border-line bg-white p-3 shadow-[var(--shadow-soft)] transition-all duration-500 ease-[var(--ease-lux)] hover:-translate-y-1 hover:shadow-[var(--shadow-card)] sm:p-4">
      <BrowserFrame url={`celebora.link/${template.slug}`}>
        <div className="relative aspect-[16/11] overflow-hidden">
          <SmartImage
            src={template.image}
            alt={`${template.name} — ${template.style} template preview`}
            className="h-full w-full"
            imgClassName="transition-transform duration-[1.4s] ease-[var(--ease-lux)] group-hover:scale-[1.05]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-ink/15" />
          <div className="absolute inset-x-0 top-4 flex justify-center">
            <span className="rounded-full bg-ivory/20 px-3 py-1 text-[0.58rem] font-semibold uppercase tracking-[0.22em] text-ivory backdrop-blur">
              {template.occasion}
            </span>
          </div>
          {(template.isNew || template.tier === "luxury") && (
            <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
              {template.isNew && (
                <span className="rounded-full bg-gold-soft px-2.5 py-0.5 text-[0.55rem] font-bold uppercase tracking-[0.18em] text-ink">
                  New
                </span>
              )}
              {template.tier === "luxury" && (
                <span className="rounded-full border border-gold-soft/60 bg-ink/70 px-2.5 py-0.5 text-[0.55rem] font-bold uppercase tracking-[0.18em] text-gold-soft backdrop-blur">
                  Luxury
                </span>
              )}
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 p-4 text-center">
            <p className="font-display text-[1.35rem] leading-none text-ivory">
              {template.name}
            </p>
            <span className="mx-auto mt-2 block h-px w-10 bg-gold-soft/80" />
          </div>
        </div>
      </BrowserFrame>

      <div className="flex flex-1 flex-col px-1 pb-1 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-[1.4rem] leading-tight text-ink">
              {template.name}
            </h3>
            <p className="mt-1 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-gold-deep">
              {template.style}
            </p>
          </div>
          <span
            aria-hidden
            className="mt-1 h-4 w-4 shrink-0 rounded-full ring-1 ring-line"
            style={{ backgroundColor: template.accent }}
          />
        </div>

        <p className="mt-3 flex-1 text-[0.9rem] leading-relaxed text-muted">
          {template.description}
        </p>

        <Button
          href={`/templates/${template.slug}`}
          variant="soft"
          size="sm"
          className="mt-5 self-start"
        >
          Preview Template
          <Icon
            name="arrow-up-right"
            size={15}
            className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </Button>
      </div>
    </article>
  );
}
