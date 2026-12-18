import { mediaUrl } from "@/lib/media";
import { formatEventDate, isPastDate } from "@/lib/format";
import { resolveColors, type TemplateDef } from "@/lib/templates";
import type { ProjectEvent, SiteRenderData } from "@/lib/types";
import { monogramOf } from "@/components/templates/utils";
import {
  defaultTagline,
  isDarkColor,
  motifForTemplate,
  type CountdownDesign,
} from "@/lib/countdown-design";

function nextUpcomingEvent(events: ProjectEvent[]): ProjectEvent | null {
  for (const event of events) {
    if (!isPastDate(event.event_date)) return event;
  }
  return null;
}

function clean(value: string | null | undefined): string {
  return (value ?? "").trim();
}

function countdownPhoto(data: SiteRenderData, upcoming: ProjectEvent | null): string {
  const c = data.content;
  const hero = mediaUrl(c.heroImage, data.mediaUrls);
  if (hero) return hero;
  const eventImage = upcoming ? mediaUrl(upcoming.image_url, data.mediaUrls) : "";
  if (eventImage) return eventImage;
  const gallery = (data.albums ?? [])
    .flatMap((album) => album.media)
    .find((item) => item.kind === "image" && Boolean(item.url || item.thumbUrl));
  if (gallery) return gallery.url || gallery.thumbUrl || "";
  return mediaUrl(data.settings.backgroundImage, data.mediaUrls);
}

function venueLineOf(data: SiteRenderData, upcoming: ProjectEvent | null): string {
  const c = data.content;
  const name = clean(c.venueName) || clean(upcoming?.venue);
  const detail = clean(c.venueAddress) || clean(upcoming?.address);
  const location = clean(c.location);
  if (name && detail && name.toLowerCase() !== detail.toLowerCase()) return `${name}, ${detail}`;
  return name || detail || location;
}

/**
 * Builds the serialisable design brief for a celebration's downloadable countdown graphic.
 * Returns null when the celebration has no upcoming date (the countdown section is hidden then).
 */
export function buildCountdownDesign(data: SiteRenderData, template: TemplateDef): CountdownDesign | null {
  const c = data.content;
  const upcoming = nextUpcomingEvent(data.events ?? []);
  const date = upcoming?.event_date || clean(c.date);
  if (!date || isPastDate(date)) return null;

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
    date,
    time: upcoming?.start_time || null,
    dateText: formatEventDate(date),
    venue: venueLineOf(data, upcoming),
    photoUrl: countdownPhoto(data, upcoming),
    categorySlug: data.categorySlug ?? "",
  };
}
