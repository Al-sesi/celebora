"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { SmartImage } from "@/components/ui/SmartImage";
import { Field, Notice, Panel } from "@/components/editor/ui";
import { uploadOwnerFile } from "@/components/editor/upload";
import { FONT_PAIRS, FONT_STACKS, getTemplate, resolveColors, type TemplateDef } from "@/lib/templates";
import type { ColorSettings, SiteSettings } from "@/lib/types";

const COLOR_FIELDS: { key: keyof ColorSettings; label: string }[] = [
  { key: "background", label: "Background" },
  { key: "surface", label: "Cards & panels" },
  { key: "ink", label: "Headings" },
  { key: "muted", label: "Body text" },
  { key: "accent", label: "Accent" },
  { key: "accentSoft", label: "Soft accent" },
  { key: "onAccent", label: "Text on accent" },
  { key: "line", label: "Lines & borders" },
];

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function DesignTab({
  projectId,
  settings,
  templateSlug,
  templates,
  allowedSlugs,
  mediaUrls,
  onChange,
  onTemplateChange,
  onAsset,
}: {
  projectId: string;
  settings: SiteSettings;
  templateSlug: string;
  templates: TemplateDef[];
  allowedSlugs: string[];
  mediaUrls: Record<string, string>;
  onChange: (next: SiteSettings) => void;
  onTemplateChange: (slug: string) => void;
  onAsset: (path: string, url: string) => void;
}) {
  const template = templates.find((t) => t.slug === templateSlug) ?? getTemplate(templateSlug);
  const hasLocked = templates.some((item) => item.slug !== templateSlug && !allowedSlugs.includes(item.slug));
  const unlockHref = `/dashboard/billing?next=${encodeURIComponent(`/dashboard/websites/${projectId}`)}`;
  const bgRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  function setColors(patch: Partial<ColorSettings>) {
    onChange({ ...settings, colors: { ...settings.colors, ...patch } });
  }

  async function handleBackground(file: File | undefined) {
    if (!file) return;
    setError("");
    setUploading(true);
    const result = await uploadOwnerFile({ projectId, purpose: "background", file });
    setUploading(false);
    if (bgRef.current) bgRef.current.value = "";
    if (!result.ok || !result.path || !result.url) {
      setError(result.error || "The background could not be uploaded.");
      return;
    }
    onAsset(result.path, result.url);
    onChange({ ...settings, backgroundImage: result.path });
  }

  const bgUrl = settings.backgroundImage
    ? /^https?:\/\//i.test(settings.backgroundImage)
      ? settings.backgroundImage
      : mediaUrls[settings.backgroundImage] ?? ""
    : "";

  return (
    <div className="flex flex-col gap-4">
      {error ? <Notice ok={false} text={error} /> : null}

      <Panel title="Template" description="Switch the overall layout. Your words and photos stay the same.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {templates.map((item) => {
            const active = item.slug === templateSlug;
            const locked = !active && !allowedSlugs.includes(item.slug);
            const cardClass = `overflow-hidden rounded-[1.1rem] border text-left transition ${
              active
                ? "border-gold ring-2 ring-gold/30"
                : locked
                  ? "border-line opacity-75 hover:border-gold/60"
                  : "border-line hover:border-gold/60"
            }`;
            const cardBody = (
              <>
                <div className="relative aspect-[16/10]">
                  <SmartImage src={item.image} alt={item.name} className="h-full w-full" />
                  {active ? (
                    <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-ink text-ivory">
                      <Icon name="check" size={12} />
                    </span>
                  ) : locked ? (
                    <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-ink/85 text-ivory">
                      <Icon name="lock" size={12} />
                    </span>
                  ) : null}
                </div>
                <div className="p-2.5">
                  <p className="font-display text-[0.98rem] leading-tight text-ink">{item.name}</p>
                  <p className="mt-0.5 text-[0.64rem] uppercase tracking-[0.12em] text-gold-deep">
                    {locked ? "Unlock templates" : item.style}
                  </p>
                </div>
              </>
            );
            return locked ? (
              <Link key={item.slug} href={unlockHref} title={`Unlock ${item.name}`} className={cardClass}>
                {cardBody}
              </Link>
            ) : (
              <button
                key={item.slug}
                type="button"
                onClick={() => onTemplateChange(item.slug)}
                aria-pressed={active}
                title={item.name}
                className={cardClass}
              >
                {cardBody}
              </button>
            );
          })}
        </div>
        {hasLocked ? (
          <p className="mt-3 text-[0.78rem] leading-relaxed text-muted">
            Locked designs belong to our higher packages.{" "}
            <Link href={unlockHref} className="font-medium text-ink underline underline-offset-4">
              Unlock templates
            </Link>
          </p>
        ) : null}
      </Panel>

      <Panel
        title="Colours"
        description="Fine-tune the palette for your celebration."
        actions={
          <button
            type="button"
            onClick={() => setColors({ ...template.colors })}
            className="inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-[0.75rem] font-medium text-ink transition hover:border-ink"
          >
            <Icon name="refresh" size={13} />
            Reset to {template.name}
          </button>
        }
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {COLOR_FIELDS.map((item) => (
            <Field key={item.key} label={item.label}>
              <span className="flex items-center gap-2 rounded-2xl border border-line bg-white p-1.5 pr-3">
                <input
                  type="color"
                  value={HEX_RE.test(settings.colors[item.key]) ? settings.colors[item.key] : "#000000"}
                  onChange={(e) => setColors({ [item.key]: e.target.value } as Partial<ColorSettings>)}
                  aria-label={`${item.label} colour`}
                  className="h-8 w-9 cursor-pointer rounded-xl border-0 bg-transparent p-0"
                />
                <input
                  value={settings.colors[item.key]}
                  onChange={(e) => {
                    const value = e.target.value;
                    setColors({ [item.key]: value } as Partial<ColorSettings>);
                  }}
                  onBlur={(e) => {
                    if (!HEX_RE.test(e.target.value)) setColors({ [item.key]: template.colors[item.key] } as Partial<ColorSettings>);
                  }}
                  maxLength={7}
                  className="w-full bg-transparent text-[0.78rem] uppercase text-charcoal outline-none"
                  aria-label={`${item.label} hex value`}
                />
              </span>
            </Field>
          ))}
        </div>
      </Panel>

      <Panel title="Typography" description="Display and body font pairing.">
        <div className="grid gap-2.5 sm:grid-cols-2">
          {FONT_PAIRS.map((pair) => {
            const active = settings.fontPair === pair.id;
            return (
              <button
                key={pair.id}
                type="button"
                onClick={() => onChange({ ...settings, fontPair: pair.id })}
                aria-pressed={active}
                className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                  active ? "border-gold bg-white ring-2 ring-gold/25" : "border-line bg-white/70 hover:border-gold/50"
                }`}
              >
                <span>
                  <span className="block text-[0.86rem] font-medium text-ink">{pair.name}</span>
                  <span className="mt-0.5 block text-[0.72rem] text-muted">{pair.hint}</span>
                </span>
                <span className="shrink-0 text-[1.5rem] leading-none text-ink" style={{ fontFamily: FONT_STACKS[pair.display] }}>
                  Aa
                </span>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel title="Background image" description="An optional full-page backdrop behind your sections.">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative h-28 w-full overflow-hidden rounded-2xl bg-cream sm:w-44">
            {bgUrl ? (
              <Image src={bgUrl} alt="" fill sizes="(max-width: 640px) 100vw, 176px" className="object-cover" />
            ) : (
              <span className="grid h-full w-full place-items-center text-muted">
                <Icon name="image" size={22} />
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2.5">
            <input ref={bgRef} type="file" accept="image/*" className="hidden" onChange={(e) => void handleBackground(e.target.files?.[0])} />
            <button
              type="button"
              onClick={() => bgRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink disabled:opacity-50"
            >
              <Icon name="upload" size={14} />
              {uploading ? "Uploading…" : bgUrl ? "Replace background" : "Upload background"}
            </button>
            {bgUrl ? (
              <button
                type="button"
                onClick={() => onChange({ ...settings, backgroundImage: "" })}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[0.8rem] text-muted transition hover:text-ink"
              >
                Remove
              </button>
            ) : null}
          </div>
        </div>
      </Panel>

      <div className="rounded-[1.4rem] border border-line bg-white p-4">
        <p className="text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-muted">Palette preview</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(Object.keys(settings.colors) as (keyof ColorSettings)[]).map((key) => {
            const colors = resolveColors(settings.colors, template);
            return (
              <span
                key={key}
                title={`${key}: ${colors[key]}`}
                className="h-8 w-8 rounded-full border border-line"
                style={{ background: colors[key] }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
