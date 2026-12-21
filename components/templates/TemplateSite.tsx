import { formatEventDateShort } from "@/lib/format";
import { buildCountdownBrief } from "@/lib/countdown";
import { resolveVisibleSections, type ResolvedSection } from "@/lib/sections";
import { getSiteUrl } from "@/lib/supabase/env";
import { getTemplate, type TemplateDef } from "@/lib/templates";
import type { SiteRenderData } from "@/lib/types";
import { Hero } from "./Heroes";
import { SectionBody, sectionHasContent } from "./Sections";
import { TemplateRoot } from "./TemplateRoot";
import { monogramOf, templateStyle } from "./utils";

const ORNATE_HEROES = new Set([
  "aurelia", "rosalie", "monarch", "heirloom", "adaeze", "nocturne", "celeste", "soleil",
  // Occasion collection: decorative heroes that should carry ornamented section headings too.
  "reverie", "vows", "gilded", "evermore", "jubilee", "promise",
  "sprinkle", "oriki", "lullaby", "blossom", "halo", "nest", "grace", "sanctuary", "psalm", "barakah", "noor", "ameen",
  "scholar", "accolade", "emeritus", "legacy", "encore", "homecoming", "alumni", "gather", "hearth", "porch",
  "praise", "sanctum", "faith", "remembrance", "eternal",
  "quadrangle", "archway", "keynote", "chancellor", "rally", "guild", "afterglow", "limelight",
]);
const MEMORY_HIDDEN = new Set(["rsvp", "gifts"]);

function sectionsFor(data: SiteRenderData): ResolvedSection[] {
  const categorySlug = data.categorySlug ?? "other";
  const resolved = resolveVisibleSections(data.settings, categorySlug);
  if (!data.isPastEvent) return resolved;

  const filtered = resolved.filter((section) => !(section.builtin && MEMORY_HIDDEN.has(section.builtin)));
  const hasThankYou = filtered.some((section) => section.builtin === "thankyou");
  const thankYouHidden = data.settings.hiddenSections.includes("thankyou");
  if (!hasThankYou && !thankYouHidden && data.content.thankYouMessage.trim()) {
    filtered.push({ ref: "thankyou", title: "Thank You", builtin: "thankyou" });
  }
  return filtered;
}

function SiteFooter({ data, slug }: { data: SiteRenderData; slug?: string }) {
  const c = data.content;
  const title = c.title.trim() || c.hostName.trim() || "Our Celebration";
  const meta = [formatEventDateShort(c.date), c.location.trim()].filter(Boolean).join("  ·  ");
  return (
    <footer className="border-t border-[var(--t-line)] px-5 py-10 text-center sm:px-8">
      <div className="t-accent-text mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-current font-[family-name:var(--t-display)] text-sm">
        {monogramOf(title)}
      </div>
      <p className="t-display mt-3 font-[family-name:var(--t-display)] text-xl text-[var(--t-ink)]">{title}</p>
      {meta && <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--t-muted)]">{meta}</p>}
      {data.isPastEvent && c.thankYouMessage.trim() && (
        <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-[var(--t-muted)]">{c.thankYouMessage.trim()}</p>
      )}
      <p className="mt-7 text-base font-extrabold uppercase tracking-[0.26em] text-[var(--t-ink)] sm:text-lg">
        Made with{" "}
        <a
          href={getSiteUrl()}
          className="underline decoration-[var(--t-accent)] decoration-2 underline-offset-4 transition hover:text-[var(--t-accent)]"
        >
          Celebora
        </a>
      </p>
      {data.mode === "live" && slug && (
        <p className="mt-2 text-[10px] uppercase tracking-[0.26em] text-[var(--t-muted)]">
          <a href={`/w/${slug}/report`} className="transition hover:text-[var(--t-accent)]">
            Report this website
          </a>
        </p>
      )}
    </footer>
  );
}

function UploadCallout({ data, slug }: { data: SiteRenderData; slug: string }) {
  const uploadUrl = `${getSiteUrl()}/w/${slug}/upload`;
  const qrUrl = `/api/qr?data=${encodeURIComponent(uploadUrl)}&size=180`;
  return (
    <section id="share-photos" className="scroll-mt-6 px-5 py-14 sm:px-8 sm:py-20">
      <div className="mx-auto grid max-w-4xl items-center gap-8 rounded-[2rem] border border-[var(--t-line)] bg-[var(--t-surface)] p-7 text-center shadow-[0_25px_60px_-45px_rgba(0,0,0,0.4)] sm:grid-cols-[1fr_auto] sm:p-10 sm:text-left">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[var(--t-accent)]">Guest photographs</p>
          <h2 className="t-display mt-2 font-[family-name:var(--t-display)] text-3xl text-[var(--t-ink)] sm:text-4xl">
            Share the moments you captured
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--t-muted)]">
            {data.isPastEvent
              ? "Have photographs or videos from the celebration? Add them to the memories so everyone can enjoy them."
              : "Did you take a photograph or video? Upload it here so the host can add it to the gallery."}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
            <a
              href={`/w/${slug}/upload`}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--t-accent)] px-6 py-3 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--t-on-accent)] transition hover:opacity-90"
            >
              Upload photos
            </a>
          </div>
        </div>
        <div className="mx-auto flex flex-col items-center gap-2">
          <div className="rounded-2xl border border-[var(--t-line)] bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrUrl} alt="QR code to upload photographs" width={150} height={150} className="h-[150px] w-[150px]" loading="lazy" />
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--t-muted)]">Scan to upload</span>
        </div>
      </div>
    </section>
  );
}

export function TemplateSite({
  data,
  templateSlug,
  template: templateOverride,
  animate = true,
  countdownDownload,
}: {
  data: SiteRenderData;
  templateSlug: string;
  /** Resolved definition (from the admin-managed catalogue) for slugs not built in. */
  template?: TemplateDef;
  /** Motion layer; disabled inside the editor's scaled live preview. */
  animate?: boolean;
  /** Shows the "Download Countdown" action. Defaults to live sites only. */
  countdownDownload?: boolean;
}) {
  const template = templateOverride ?? getTemplate(templateSlug);
  const sections = sectionsFor(data).filter((section) => sectionHasContent(section, data));
  const memories = data.isPastEvent;
  const ornate = ORNATE_HEROES.has(template.hero);
  const showCountdownDownload = countdownDownload ?? (data.mode === "live" && Boolean(data.slug));
  const countdownBrief = buildCountdownBrief(data, template);

  const anchors = {
    events: sections.some((s) => s.builtin === "events"),
    gallery: sections.some((s) => s.builtin === "gallery") && !(data.settings.privacy.galleryAccess === "private" && !data.galleryUnlocked),
    rsvp:
      !memories &&
      sections.some((s) => s.builtin === "rsvp") &&
      data.settings.rsvp.enabled &&
      !data.settings.rsvp.closed,
  };

  const showUploadCallout =
    data.mode === "live" && Boolean(data.slug) && data.settings.privacy.guestUploadsEnabled;

  return (
    <TemplateRoot style={templateStyle(data, template)} templateSlug={template.slug} animate={animate}>
      <Hero data={data} template={template} memories={memories} anchors={anchors} />

      <main>
        {sections.map((section, index) => {
          const anchorId = section.builtin ?? section.ref.replace(/[^a-zA-Z0-9_-]/g, "-");
          const tinted = index % 2 === 1;
          return (
            <section
              key={section.ref}
              id={anchorId}
              className={`reveal scroll-mt-4 px-5 py-14 sm:px-8 sm:py-20 ${
                tinted ? "border-y border-[var(--t-line)]/70 bg-[var(--t-surface)]/50" : ""
              }`}
            >
              <SectionBody
                section={section}
                data={data}
                ornate={ornate}
                index={index}
                countdown={countdownBrief}
                countdownDownload={showCountdownDownload}
              />
            </section>
          );
        })}
      </main>

      {showUploadCallout && data.slug && <UploadCallout data={data} slug={data.slug} />}

      <SiteFooter data={data} slug={data.slug} />
    </TemplateRoot>
  );
}
