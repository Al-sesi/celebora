import { mediaUrl } from "@/lib/media";
import { formatEventDate, formatTimeRange } from "@/lib/format";
import { resolveColors, type TemplateDef } from "@/lib/templates";
import type { ProjectEvent, SiteRenderData } from "@/lib/types";
import { monogramOf } from "@/components/templates/utils";
import {
  defaultTagline,
  isDarkColor,
  motifForTemplate,
  type CountdownBaseDesign,
  type CountdownDesign,
} from "@/lib/countdown-design";
import {
  CELEBRATION_TIME_ZONE,
  celebrationMs,
  resolveCountdown,
  type CountdownEvent,
  type CountdownSchedule,
  type CountdownSelection,
} from "@/lib/countdown-schedule";

export type CountdownBrief = {
  base: CountdownBaseDesign;
  schedule: CountdownSchedule;
};

function clean(value: string | null | undefined): string {
  return (value ?? "").trim();
}

function normaliseTime(value: string | null | undefined): string | null {
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?/.exec(clean(value));
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return `${String(hours).padStart(2, "0")}:${match[2]}`;
}

function joinVenue(name: string, detail: string, location: string): string {
  if (name && detail && name.toLowerCase() !== detail.toLowerCase()) {
    const n = name.toLowerCase();
    const d = detail.toLowerCase();
    if (d.includes(n)) return detail;
    if (n.includes(d)) return name;
    return `${name}, ${detail}`;
  }
  return name || detail || location;
}

function contentVenueLine(data: SiteRenderData): string {
  const c = data.content;
  return joinVenue(clean(c.venueName), clean(c.venueAddress), clean(c.location));
}

function eventVenueLine(event: ProjectEvent, data: SiteRenderData): string {
  const name = clean(event.venue);
  const detail = clean(event.address);
  if (name || detail) return joinVenue(name, detail, "");
  return contentVenueLine(data);
}

function celebrationPhotos(data: SiteRenderData): CountdownSchedule["photos"] {
  const gallery = (data.albums ?? [])
    .flatMap((album) => album.media)
    .find((item) => item.kind === "image" && Boolean(item.url || item.thumbUrl));
  return {
    hero: mediaUrl(data.content.heroImage, data.mediaUrls),
    gallery: gallery ? gallery.url || gallery.thumbUrl || "" : "",
    background: mediaUrl(data.settings.backgroundImage, data.mediaUrls),
  };
}

/** Event-independent design fields shared by every countdown graphic for this celebration. */
export function buildCountdownBase(data: SiteRenderData, template: TemplateDef): CountdownBaseDesign {
  const c = data.content;
  const bride = clean(c.brideName);
  const groom = clean(c.groomName);
  const isCouple = Boolean(bride || groom);
  let names: { primary: string; secondary: string };
  if (isCouple) {
    names = { primary: bride || groom, secondary: bride && groom ? groom : "" };
  } else {
    names = {
      primary: clean(c.title) || clean(c.hostName) || clean(c.companyName) || "A Celebration",
      secondary: "",
    };
  }
  const colors = resolveColors(data.settings.colors, template);
  const tagline = clean(c.tagline) || defaultTagline(isCouple, data.categorySlug);
  return {
    templateSlug: template.slug,
    templateName: template.name,
    templateStyle: template.style,
    motif: motifForTemplate(template),
    colors,
    dark: isDarkColor(colors.background),
    isCouple,
    names,
    monogram: monogramOf(names.secondary ? `${names.primary} ${names.secondary}` : names.primary),
    eyebrow: clean(data.occasionName),
    tagline,
    categorySlug: data.categorySlug ?? "",
  };
}

/** Serialisable schedule of every dated event plus the single-date fallback for the countdown. */
export function buildCountdownSchedule(data: SiteRenderData): CountdownSchedule {
  const events: CountdownEvent[] = (data.events ?? [])
    .map((event, index) => ({
      id: event.id || `event-${index}`,
      name: clean(event.name) || "Celebration Event",
      date: clean(event.event_date),
      startTime: normaliseTime(event.start_time),
      endTime: normaliseTime(event.end_time),
      venue: eventVenueLine(event, data),
      imageUrl: mediaUrl(event.image_url, data.mediaUrls),
      sortOrder: typeof event.sort_order === "number" ? event.sort_order : index,
    }))
    .filter((event) => celebrationMs(event.date, null) !== null);

  return {
    timeZone: CELEBRATION_TIME_ZONE,
    events,
    fallback: {
      date: clean(data.content.date) || null,
      venueLine: contentVenueLine(data),
    },
    photos: celebrationPhotos(data),
  };
}

export function buildCountdownBrief(data: SiteRenderData, template: TemplateDef): CountdownBrief {
  return { base: buildCountdownBase(data, template), schedule: buildCountdownSchedule(data) };
}

/** Builds the downloadable graphic's design for whatever the schedule resolves to at `selection`. */
export function countdownDesignForSelection(
  base: CountdownBaseDesign,
  schedule: CountdownSchedule,
  selection: CountdownSelection,
): CountdownDesign | null {
  if (selection.status === "complete" || selection.status === "none") return null;
  const { photos } = schedule;
  if (selection.status === "event") {
    const event = selection.event;
    return {
      ...base,
      date: event.date,
      time: event.startTime,
      dateText: formatEventDate(event.date),
      timeText: formatTimeRange(event.startTime, event.endTime),
      eventName: event.name,
      venue: event.venue,
      photoUrl: photos.hero || event.imageUrl || photos.gallery || photos.background,
    };
  }
  return {
    ...base,
    date: selection.date,
    time: null,
    dateText: formatEventDate(selection.date),
    timeText: "",
    eventName: "",
    venue: schedule.fallback.venueLine,
    photoUrl: photos.hero || photos.gallery || photos.background,
  };
}

/** Convenience: the active countdown design at `nowMs`, or null when nothing is scheduled or everything ended. */
export function countdownDesignAt(brief: CountdownBrief, nowMs: number): CountdownDesign | null {
  const selection = resolveCountdown(brief.schedule, nowMs);
  return countdownDesignForSelection(brief.base, brief.schedule, selection);
}

/**
 * Builds the serialisable design brief for a celebration's downloadable countdown graphic.
 * Returns null when the celebration has no scheduled date left (nothing to count down to).
 */
export function buildCountdownDesign(data: SiteRenderData, template: TemplateDef, nowMs: number = Date.now()): CountdownDesign | null {
  return countdownDesignAt(buildCountdownBrief(data, template), nowMs);
}
