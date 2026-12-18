import Image from "next/image";
import type { ReactNode } from "react";
import { localImageSrcSet } from "@/components/ui/SmartImage";
import type { CountdownDesign } from "@/lib/countdown-design";
import { formatEventDateShort, formatTimeRange, isPastDate } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import type { ResolvedSection } from "@/lib/sections";
import type { ProjectEvent, SiteRenderData } from "@/lib/types";
import { Countdown } from "./Countdown";
import { CountdownDownload } from "./CountdownDownload";
import { Gallery } from "./Gallery";
import { GalleryLockForm } from "./AccessForms";
import { RsvpForm } from "./RsvpForm";
import { hasText } from "./utils";

type SectionProps = {
  section: ResolvedSection;
  data: SiteRenderData;
  ornate: boolean;
  index: number;
  countdown?: CountdownDesign | null;
};

function Heading({
  title,
  eyebrow,
  ornate,
  index,
}: {
  title: string;
  eyebrow?: string;
  ornate: boolean;
  index: number;
}) {
  return (
    <div className={`mb-10 text-center ${index % 2 === 1 ? "reveal" : ""}`}>
      {eyebrow && (
        <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[var(--t-accent)]">{eyebrow}</p>
      )}
      <h2 className="t-display mt-2 font-[family-name:var(--t-display)] text-[1.9rem] leading-tight text-[var(--t-ink)] sm:text-4xl md:text-[2.6rem]">
        {title}
      </h2>
      <div className="mx-auto mt-4 flex items-center justify-center gap-2 text-[var(--t-accent)]">
        <span className="h-px w-10 bg-current opacity-40" />
        <span className="text-[10px]">{ornate ? "✦" : "●"}</span>
        <span className="h-px w-10 bg-current opacity-40" />
      </div>
    </div>
  );
}

function Paragraphs({ text, className = "" }: { text: string; className?: string }) {
  const blocks = text
    .split(/\n\s*\n|\r\n\s*\r\n/)
    .map((block) => block.trim())
    .filter(Boolean);
  return (
    <>
      {blocks.map((block, i) => (
        <p key={i} className={`whitespace-pre-line ${className}`}>
          {block}
        </p>
      ))}
    </>
  );
}

function Shell({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-5xl ${className}`}>{children}</div>;
}

function dateParts(value: string | null | undefined): { day: string; month: string; year: string; weekday: string } | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(date.getTime())) return null;
  return {
    day: String(date.getDate()).padStart(2, "0"),
    month: date.toLocaleString("en-US", { month: "short" }),
    year: String(date.getFullYear()),
    weekday: date.toLocaleString("en-US", { weekday: "long" }),
  };
}

function mapsHref(venueName?: string | null, venueAddress?: string | null): string {
  const query = [venueName, venueAddress].filter(Boolean).join(", ");
  return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : "";
}

function nextUpcomingEvent(events: ProjectEvent[]): ProjectEvent | null {
  for (const event of events) {
    if (!isPastDate(event.event_date)) return event;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Intro                                                               */
/* ------------------------------------------------------------------ */
function IntroSection({ data, section, ornate, index }: SectionProps) {
  const c = data.content;
  const memory = data.isPastEvent;
  const blocks: ReactNode[] = [];

  if (c.brideName.trim() || c.groomName.trim()) {
    blocks.push(
      <div key="couple" className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
        <div className="text-right">
          <p className="t-display font-[family-name:var(--t-display)] text-2xl text-[var(--t-ink)] sm:text-4xl">
            {c.brideName || "—"}
          </p>
        </div>
        <span className="t-script font-[family-name:var(--t-script)] text-3xl text-[var(--t-accent)] sm:text-5xl">&amp;</span>
        <div className="text-left">
          <p className="t-display font-[family-name:var(--t-display)] text-2xl text-[var(--t-ink)] sm:text-4xl">
            {c.groomName || "—"}
          </p>
        </div>
      </div>,
    );
  } else if (hasText(c.age) && hasText(c.hostName)) {
    blocks.push(
      <div key="age" className="flex flex-col items-center gap-1">
        <span className="t-display font-[family-name:var(--t-display)] text-6xl leading-none text-[var(--t-accent)] sm:text-8xl">
          {c.age}
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--t-muted)]">Years of {c.hostName.trim()}</span>
      </div>,
    );
  } else if (hasText(c.babyName)) {
    blocks.push(
      <div key="baby" className="text-center">
        <p className="t-script font-[family-name:var(--t-script)] text-4xl text-[var(--t-accent)] sm:text-5xl">{c.babyName}</p>
        {hasText(c.parentsNames) && (
          <p className="mt-2 text-sm text-[var(--t-muted)]">with {c.parentsNames}</p>
        )}
      </div>,
    );
  } else if (hasText(c.hostName) || hasText(c.companyName)) {
    blocks.push(
      <p key="host" className="t-display text-center font-[family-name:var(--t-display)] text-3xl text-[var(--t-ink)] sm:text-4xl">
        {c.hostName || c.companyName}
      </p>,
    );
  }

  if (hasText(c.institution) || hasText(c.course)) {
    blocks.push(
      <p key="edu" className="text-center text-[12px] font-semibold uppercase tracking-[0.24em] text-[var(--t-accent)]">
        {[c.course, c.institution].filter(Boolean).join("  ·  ")}
      </p>,
    );
  }

  if (hasText(c.description)) {
    blocks.push(
      <Paragraphs key="desc" text={c.description} className="mx-auto max-w-2xl text-center text-[15px] leading-relaxed text-[var(--t-muted)] sm:text-base" />,
    );
  }

  if (hasText(c.tagline)) {
    blocks.push(
      <p key="tag" className="t-display mx-auto max-w-xl text-center text-lg italic text-[var(--t-ink)]/85">
        {c.tagline}
      </p>,
    );
  }

  const meta = [formatEventDateShort(c.date), c.location.trim()].filter(Boolean);
  if (meta.length > 0) {
    blocks.push(
      <div key="meta" className="flex flex-wrap items-center justify-center gap-2">
        {formatEventDateShort(c.date) && (
          <span className="rounded-full bg-[var(--t-accent)] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--t-on-accent)]">
            {formatEventDateShort(c.date)}
          </span>
        )}
        {c.location.trim() && (
          <span className="rounded-full border border-[var(--t-line)] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--t-ink)]">
            {c.location.trim()}
          </span>
        )}
      </div>,
    );
  }

  if (blocks.length === 0) return null;

  return (
    <Shell>
      <Heading
        title={section.title}
        eyebrow={memory ? "Highlights" : data.occasionName || undefined}
        ornate={ornate}
        index={index}
      />
      <div className="flex flex-col items-center gap-5">{blocks}</div>
    </Shell>
  );
}

/* ------------------------------------------------------------------ */
/* Story                                                               */
/* ------------------------------------------------------------------ */
function StorySection({ data, section, ornate, index }: SectionProps) {
  const story = data.content.story.trim();
  if (!story) return null;
  return (
    <Shell className="max-w-3xl">
      <Heading title={section.title} ornate={ornate} index={index} />
      <div className="t-surface relative rounded-3xl border border-[var(--t-line)] px-6 py-9 sm:px-12 sm:py-12">
        <span className="t-display absolute left-5 top-3 font-[family-name:var(--t-display)] text-6xl leading-none text-[var(--t-accent)]/25">
          &ldquo;
        </span>
        <Paragraphs
          text={story}
          className="relative text-center text-[15px] leading-[1.9] text-[var(--t-ink)]/85 sm:text-base"
        />
      </div>
    </Shell>
  );
}

/* ------------------------------------------------------------------ */
/* Countdown                                                           */
/* ------------------------------------------------------------------ */
function CountdownSection({ data, section, ornate, index, countdown }: SectionProps) {
  const upcoming = nextUpcomingEvent(data.events);
  const date = upcoming?.event_date || data.content.date;
  if (!date || isPastDate(date)) return null;
  const time = upcoming?.start_time || null;
  return (
    <Shell className="max-w-3xl">
      <Heading title={section.title} eyebrow={upcoming?.name || undefined} ornate={ornate} index={index} />
      <Countdown date={date} time={time} label={upcoming?.name ? `Counting down to ${upcoming.name}` : "Counting down to the celebration"} />
      {countdown && <CountdownDownload design={countdown} />}
    </Shell>
  );
}

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */
function EventsSection({ data, section, ornate, index }: SectionProps) {
  const c = data.content;
  const events = data.events;
  if (events.length === 0) {
    if (!c.date) return null;
    const parts = dateParts(c.date);
    return (
      <Shell className="max-w-3xl">
        <Heading title={section.title} ornate={ornate} index={index} />
        <div className="t-surface mx-auto flex max-w-lg items-center gap-5 rounded-3xl border border-[var(--t-line)] px-6 py-6">
          {parts && (
            <div className="t-accent-bg t-on-accent flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl">
              <span className="t-display font-[family-name:var(--t-display)] text-3xl leading-none">{parts.day}</span>
              <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em]">{parts.month}</span>
            </div>
          )}
          <div>
            <p className="t-display font-[family-name:var(--t-display)] text-xl text-[var(--t-ink)]">{c.title || "The Celebration"}</p>
            <p className="mt-1 text-sm text-[var(--t-muted)]">{[parts?.weekday, formatEventDateShort(c.date)].filter(Boolean).join(", ")}</p>
            {c.location.trim() && <p className="mt-1 text-sm text-[var(--t-muted)]">{c.location.trim()}</p>}
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell className="max-w-4xl">
      <Heading title={section.title} eyebrow={data.occasionName || undefined} ornate={ornate} index={index} />
      <ol className="relative space-y-6 border-l-2 border-[var(--t-line)] pl-5 sm:pl-8">
        {events.map((event, i) => {
          const past = isPastDate(event.event_date);
          const parts = dateParts(event.event_date);
          const image = mediaUrl(event.image_url, data.mediaUrls);
          const localImage = localImageSrcSet(image);
          const directions =
            mapsHref(event.venue, event.address) ||
            (event.venue ? mapsHref(event.venue, null) : "");
          const timeText = formatTimeRange(event.start_time, event.end_time);
          return (
            <li key={event.id || i} className={`relative pl-1 ${past ? "opacity-80" : ""}`}>
              <span
                className={`absolute -left-[1.95rem] top-6 flex h-5 w-5 items-center justify-center rounded-full border-2 sm:-left-[2.95rem] ${
                  past
                    ? "border-[var(--t-line)] bg-[var(--t-bg)] text-[var(--t-muted)]"
                    : "border-[var(--t-accent)] bg-[var(--t-accent)] text-[var(--t-on-accent)]"
                }`}
              >
                {past ? (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m5 12.5 4.5 4.5L19 7" />
                  </svg>
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                )}
              </span>
              <article
                className={`t-surface overflow-hidden rounded-3xl border border-[var(--t-line)] shadow-[0_22px_50px_-38px_rgba(0,0,0,0.45)] ${
                  image ? "grid sm:grid-cols-[220px_1fr]" : ""
                }`}
              >
                {image && (
                  <div className="relative min-h-[160px] sm:min-h-full">
                    {localImage ? (
                      <picture>
                        <source type="image/avif" srcSet={localImage.srcSet} sizes="(max-width: 640px) 100vw, 220px" />
                        <img
                          src={image}
                          width={localImage.w}
                          height={localImage.h}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      </picture>
                    ) : (
                      <Image src={image} alt="" fill sizes="(max-width: 640px) 100vw, 220px" className="object-cover" />
                    )}
                  </div>
                )}
                <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:p-7">
                  {parts && (
                    <div
                      className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl ${
                        past
                          ? "border border-[var(--t-line)] text-[var(--t-muted)]"
                          : "t-accent-bg t-on-accent"
                      }`}
                    >
                      <span className="t-display font-[family-name:var(--t-display)] text-3xl leading-none">{parts.day}</span>
                      <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em]">{parts.month}</span>
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="t-display font-[family-name:var(--t-display)] text-2xl text-[var(--t-ink)]">{event.name}</h3>
                      {past && (
                        <span className="rounded-full border border-[var(--t-line)] px-3 py-1 text-[9px] font-bold uppercase tracking-[0.2em] text-[var(--t-muted)]">
                          Celebrated
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-[var(--t-muted)]">
                      {event.event_date && (
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarGlyph />
                          {[parts?.weekday, formatEventDateShort(event.event_date), parts?.year].filter(Boolean).join(", ")}
                        </span>
                      )}
                      {timeText && (
                        <span className="inline-flex items-center gap-1.5">
                          <ClockGlyph />
                          {timeText}
                        </span>
                      )}
                    </div>
                    {hasText(event.description) && (
                      <p className="mt-3 text-sm leading-relaxed text-[var(--t-ink)]/80">{event.description}</p>
                    )}
                    {(hasText(event.venue) || hasText(event.address)) && (
                      <div className="mt-4 flex flex-wrap items-start justify-between gap-3 rounded-2xl bg-[var(--t-bg)] px-4 py-3">
                        <div className="min-w-0 text-sm">
                          {hasText(event.venue) && <p className="font-semibold text-[var(--t-ink)]">{event.venue}</p>}
                          {hasText(event.address) && <p className="mt-0.5 text-[var(--t-muted)]">{event.address}</p>}
                        </div>
                        {directions && (
                          <a
                            href={directions}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--t-accent)] px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--t-accent)] transition hover:bg-[var(--t-accent)] hover:text-[var(--t-on-accent)]"
                          >
                            Directions
                          </a>
                        )}
                      </div>
                    )}
                    {hasText(event.dress_code) && (
                      <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-[var(--t-accent)]/10 px-4 py-2 text-xs font-medium text-[var(--t-ink)]">
                        <SparkGlyph />
                        Dress code: {event.dress_code}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ol>
    </Shell>
  );
}

function CalendarGlyph() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" />
    </svg>
  );
}
function ClockGlyph() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}
function SparkGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-[var(--t-accent)]" aria-hidden="true">
      <path d="M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9 12 3.5Z" />
    </svg>
  );
}
function PinGlyph() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
      <path d="M12 21s6.5-5.4 6.5-10.5a6.5 6.5 0 1 0-13 0C5.5 15.6 12 21 12 21Z" />
      <circle cx="12" cy="10.5" r="2.3" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Venue                                                               */
/* ------------------------------------------------------------------ */
function VenueSection({ data, section, ornate, index }: SectionProps) {
  const c = data.content;
  const upcoming = nextUpcomingEvent(data.events);
  const venueName = c.venueName.trim() || upcoming?.venue?.trim() || "";
  const venueAddress = c.venueAddress.trim() || upcoming?.address?.trim() || "";
  if (!venueName && !venueAddress) return null;
  const href = c.venueUrl.trim() || mapsHref(venueName, venueAddress);
  return (
    <Shell className="max-w-4xl">
      <Heading title={section.title} ornate={ornate} index={index} />
      <div className="t-surface relative overflow-hidden rounded-3xl border border-[var(--t-line)] p-7 sm:p-10">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[var(--t-accent)]/10" />
        <div className="relative grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
          <div className="flex items-start gap-4">
            <span className="t-accent-bg t-on-accent flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
              <PinGlyph />
            </span>
            <div>
              {venueName && (
                <p className="t-display font-[family-name:var(--t-display)] text-2xl text-[var(--t-ink)] sm:text-3xl">{venueName}</p>
              )}
              {venueAddress && <p className="mt-2 text-sm leading-relaxed text-[var(--t-muted)]">{venueAddress}</p>}
              {c.location.trim() && venueName + venueAddress === "" && (
                <p className="text-sm text-[var(--t-muted)]">{c.location}</p>
              )}
            </div>
          </div>
          {href && (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-2 rounded-full bg-[var(--t-accent)] px-6 py-3 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--t-on-accent)] transition hover:opacity-90"
            >
              Open in Maps
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M7 17 17 7M9 7h8v8" />
              </svg>
            </a>
          )}
        </div>
      </div>
    </Shell>
  );
}

/* ------------------------------------------------------------------ */
/* Dress code & gifts & message & thank you                            */
/* ------------------------------------------------------------------ */
function DressCodeSection({ data, section, ornate, index }: SectionProps) {
  const c = data.content;
  const codes = new Set<string>();
  if (c.dressCode.trim()) codes.add(c.dressCode.trim());
  for (const event of data.events) {
    if (event.dress_code?.trim()) codes.add(event.dress_code.trim());
  }
  if (codes.size === 0) return null;
  const list = Array.from(codes);
  return (
    <Shell className="max-w-3xl">
      <Heading title={section.title} ornate={ornate} index={index} />
      <div className="t-surface rounded-3xl border border-[var(--t-line)] px-6 py-8 text-center sm:px-10">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--t-accent)]/10 text-[var(--t-accent)]">
          <SparkGlyph />
        </span>
        <Paragraphs text={list[0]} className="text-base leading-relaxed text-[var(--t-ink)]/85" />
        {list.length > 1 && (
          <ul className="mx-auto mt-5 max-w-md space-y-2 text-sm text-[var(--t-muted)]">
            {list.slice(1).map((code, i) => (
              <li key={i} className="rounded-2xl bg-[var(--t-bg)] px-4 py-2.5">{code}</li>
            ))}
          </ul>
        )}
      </div>
    </Shell>
  );
}

function MessageSection({ data, section, ornate, index }: SectionProps) {
  const c = data.content;
  const body = c.message.trim() || c.birthdayMessage.trim() || c.achievementMessage.trim();
  if (!body) return null;
  return (
    <Shell className="max-w-3xl">
      <Heading title={section.title} ornate={ornate} index={index} />
      <div className="relative rounded-3xl border border-[var(--t-accent)]/30 bg-[var(--t-accent)]/5 px-6 py-9 text-center sm:px-12 sm:py-11">
        <span className="t-script font-[family-name:var(--t-script)] text-5xl leading-none text-[var(--t-accent)]">&ldquo;</span>
        <Paragraphs text={body} className="mt-2 text-lg italic leading-[1.85] text-[var(--t-ink)] sm:text-xl" />
        {c.hostName.trim() && (
          <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--t-muted)]">— {c.hostName.trim()}</p>
        )}
      </div>
    </Shell>
  );
}

function AchievementsSection({ data, section, ornate, index }: SectionProps) {
  const c = data.content;
  const items = c.achievements.map((a) => a.trim()).filter(Boolean);
  if (items.length === 0 && !c.achievementMessage.trim()) return null;
  return (
    <Shell className="max-w-3xl">
      <Heading title={section.title} ornate={ornate} index={index} />
      {c.achievementMessage.trim() && (
        <Paragraphs text={c.achievementMessage} className="mx-auto mb-8 max-w-2xl text-center text-[15px] leading-relaxed text-[var(--t-muted)]" />
      )}
      {items.length > 0 && (
        <ul className="mx-auto grid max-w-2xl gap-3">
          {items.map((item, i) => (
            <li
              key={i}
              className="t-surface flex items-center gap-4 rounded-2xl border border-[var(--t-line)] px-5 py-4"
            >
              <span className="t-accent-bg t-on-accent flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="m12 3.8 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8L12 3.8Z" />
                </svg>
              </span>
              <span className="text-sm font-medium text-[var(--t-ink)] sm:text-base">{item}</span>
            </li>
          ))}
        </ul>
      )}
    </Shell>
  );
}

function SpeakersSection({ data, section, ornate, index }: SectionProps) {
  const speakers = data.content.speakers.filter((s) => s.name.trim());
  if (speakers.length === 0) return null;
  return (
    <Shell>
      <Heading title={section.title} ornate={ornate} index={index} />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {speakers.map((speaker) => (
          <article key={speaker.id} className="t-surface rounded-3xl border border-[var(--t-line)] p-6">
            <div className="t-accent-soft-bg flex h-14 w-14 items-center justify-center rounded-2xl font-[family-name:var(--t-display)] text-lg text-white">
              {speaker.name
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase())
                .join("")}
            </div>
            <h3 className="t-display mt-4 font-[family-name:var(--t-display)] text-xl text-[var(--t-ink)]">{speaker.name}</h3>
            {hasText(speaker.role) && (
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--t-accent)]">{speaker.role}</p>
            )}
            {hasText(speaker.bio) && <p className="mt-3 text-sm leading-relaxed text-[var(--t-muted)]">{speaker.bio}</p>}
          </article>
        ))}
      </div>
    </Shell>
  );
}

function SponsorsSection({ data, section, ornate, index }: SectionProps) {
  const sponsors = data.content.sponsors.map((s) => s.trim()).filter(Boolean);
  if (sponsors.length === 0) return null;
  return (
    <Shell className="max-w-4xl">
      <Heading title={section.title} ornate={ornate} index={index} />
      <div className="flex flex-wrap items-center justify-center gap-3">
        {sponsors.map((sponsor, i) => (
          <span
            key={`${sponsor}-${i}`}
            className="t-surface rounded-2xl border border-[var(--t-line)] px-6 py-4 font-[family-name:var(--t-display)] text-lg text-[var(--t-ink)]"
          >
            {sponsor}
          </span>
        ))}
      </div>
    </Shell>
  );
}

function GiftsSection({ data, section, ornate, index }: SectionProps) {
  const info = data.content.giftInfo.trim();
  if (!info) return null;
  return (
    <Shell className="max-w-3xl">
      <Heading title={section.title} ornate={ornate} index={index} />
      <div className="t-surface mx-auto max-w-2xl rounded-3xl border border-[var(--t-line)] px-6 py-9 text-center sm:px-10">
        <span className="t-accent-text mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--t-accent)]/10">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="4" y="9.5" width="16" height="11" rx="1.8" />
            <path d="M3.5 9.5h17M12 9.5V20.5M12 9.5C10.8 6.8 9.8 5.5 8.3 5.5a2 2 0 0 0 0 4M12 9.5c1.2-2.7 2.2-4 3.7-4a2 2 0 0 1 0 4" />
          </svg>
        </span>
        <Paragraphs text={info} className="text-[15px] leading-relaxed text-[var(--t-ink)]/85" />
      </div>
    </Shell>
  );
}

function ThankYouSection({ data, section }: SectionProps) {
  const text = data.content.thankYouMessage.trim();
  if (!text) return null;
  return (
    <Shell className="max-w-3xl">
      <div className="relative overflow-hidden rounded-[2rem] bg-[var(--t-accent)] px-6 py-12 text-center text-[var(--t-on-accent)] sm:px-12 sm:py-16">
        <div className="t-dot-grid pointer-events-none absolute inset-0 text-[var(--t-on-accent)] opacity-10" />
        <div className="relative">
          <p className="text-[10px] font-semibold uppercase tracking-[0.34em] opacity-75">With love</p>
          <h2 className="t-display mt-2 font-[family-name:var(--t-display)] text-3xl sm:text-5xl">{section.title}</h2>
          <Paragraphs text={text} className="mx-auto mt-5 max-w-xl text-base leading-relaxed opacity-90 sm:text-lg" />
          <div className="mx-auto mt-6 flex items-center justify-center gap-3 opacity-70">
            <span className="h-px w-12 bg-current" />
            <span className="text-xs">✦</span>
            <span className="h-px w-12 bg-current" />
          </div>
        </div>
      </div>
    </Shell>
  );
}

/* ------------------------------------------------------------------ */
/* Gallery                                                             */
/* ------------------------------------------------------------------ */
function GallerySection({ data, section, ornate, index }: SectionProps) {
  const privacy = data.settings.privacy;
  const locked = privacy.galleryAccess === "private" && !data.galleryUnlocked;
  return (
    <div className="mx-auto max-w-6xl">
      <Heading
        title={section.title}
        eyebrow={data.isPastEvent ? "Memories" : undefined}
        ornate={ornate}
        index={index}
      />
      {locked ? (
        data.slug ? (
          <GalleryLockForm slug={data.slug} />
        ) : (
          <div className="mx-auto max-w-md rounded-3xl border border-[var(--t-line)] bg-[var(--t-surface)] px-6 py-9 text-center">
            <p className="t-display font-[family-name:var(--t-display)] text-2xl text-[var(--t-ink)]">This gallery is private</p>
            <p className="mt-2 text-sm text-[var(--t-muted)]">Visitors will unlock the photographs with the gallery password you set.</p>
          </div>
        )
      ) : data.albums.length > 0 ? (
        <Gallery
          albums={data.albums}
          slug={data.slug}
          mode={data.mode}
          downloadsEnabled={privacy.downloadsEnabled}
          memories={data.isPastEvent}
        />
      ) : (
        <div className="t-surface mx-auto max-w-lg rounded-3xl border border-dashed border-[var(--t-line)] px-6 py-12 text-center">
          <span className="t-accent-text mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--t-accent)]/10">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 8.5h2.6l1.2-2h8.4l1.2 2H20a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 20 18.5H4A1.5 1.5 0 0 1 2.5 17v-7A1.5 1.5 0 0 1 4 8.5Z" />
              <circle cx="12" cy="13" r="3.2" />
            </svg>
          </span>
          <p className="t-display font-[family-name:var(--t-display)] text-2xl text-[var(--t-ink)]">Photographs are on their way</p>
          <p className="mt-2 text-sm text-[var(--t-muted)]">
            {data.isPastEvent
              ? "Memories from the celebration will appear here soon."
              : "Snapshots from the celebration will be shared here."}
          </p>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* RSVP                                                                */
/* ------------------------------------------------------------------ */
function RsvpSection({ data, section, ornate, index }: SectionProps) {
  const rsvp = data.settings.rsvp;
  if (!rsvp.enabled) return null;
  return (
    <Shell className="max-w-3xl">
      <Heading
        title={section.title}
        eyebrow={data.occasionName || undefined}
        ornate={ornate}
        index={index}
      />
      <RsvpForm slug={data.slug} mode={data.mode} rsvp={rsvp} note={data.content.rsvpNote.trim() || undefined} />
    </Shell>
  );
}

/* ------------------------------------------------------------------ */
/* Custom sections                                                     */
/* ------------------------------------------------------------------ */
function CustomSection({ section, ornate, index }: SectionProps) {
  const custom = section.custom;
  if (!custom || !custom.body.trim()) return null;
  return (
    <Shell className="max-w-3xl">
      <Heading title={section.title} ornate={ornate} index={index} />
      <div className="t-surface rounded-3xl border border-[var(--t-line)] px-6 py-9 sm:px-10">
        <Paragraphs text={custom.body} className="text-center text-[15px] leading-[1.9] text-[var(--t-ink)]/85" />
      </div>
    </Shell>
  );
}

/* ------------------------------------------------------------------ */
/* Dispatcher                                                          */
/* ------------------------------------------------------------------ */

/** Mirrors each renderer's early return so a section without content leaves no empty band. */
export function sectionHasContent(section: ResolvedSection, data: SiteRenderData): boolean {
  const c = data.content;
  const upcoming = nextUpcomingEvent(data.events);
  switch (section.builtin) {
    case "intro":
      return [
        c.brideName,
        c.groomName,
        c.babyName,
        c.hostName,
        c.companyName,
        c.institution,
        c.course,
        c.description,
        c.tagline,
        c.date,
        c.location,
      ].some(hasText);
    case "story":
      return hasText(c.story);
    case "countdown": {
      const date = upcoming?.event_date || c.date;
      return Boolean(date) && !isPastDate(date);
    }
    case "events":
      return data.events.length > 0 || Boolean(c.date);
    case "venue":
      return Boolean(c.venueName.trim() || upcoming?.venue?.trim() || c.venueAddress.trim() || upcoming?.address?.trim());
    case "dresscode":
      return Boolean(c.dressCode.trim()) || data.events.some((event) => Boolean(event.dress_code?.trim()));
    case "message":
      return Boolean(c.message.trim() || c.birthdayMessage.trim() || c.achievementMessage.trim());
    case "achievements":
      return c.achievements.some((item) => item.trim()) || Boolean(c.achievementMessage.trim());
    case "speakers":
      return c.speakers.some((speaker) => speaker.name.trim());
    case "sponsors":
      return c.sponsors.some((sponsor) => sponsor.trim());
    case "gifts":
      return hasText(c.giftInfo);
    case "thankyou":
      return hasText(c.thankYouMessage);
    case "rsvp":
      return data.settings.rsvp.enabled;
    case "gallery":
      return true;
    default:
      return Boolean(section.custom?.body.trim());
  }
}

export function SectionBody(props: SectionProps) {
  const id = props.section.builtin;
  switch (id) {
    case "intro":
      return <IntroSection {...props} />;
    case "story":
      return <StorySection {...props} />;
    case "countdown":
      return <CountdownSection {...props} />;
    case "events":
      return <EventsSection {...props} />;
    case "venue":
      return <VenueSection {...props} />;
    case "dresscode":
      return <DressCodeSection {...props} />;
    case "message":
      return <MessageSection {...props} />;
    case "achievements":
      return <AchievementsSection {...props} />;
    case "speakers":
      return <SpeakersSection {...props} />;
    case "sponsors":
      return <SponsorsSection {...props} />;
    case "gifts":
      return <GiftsSection {...props} />;
    case "thankyou":
      return <ThankYouSection {...props} />;
    case "gallery":
      return <GallerySection {...props} />;
    case "rsvp":
      return <RsvpSection {...props} />;
    default:
      return <CustomSection {...props} />;
  }
}
