import type { IconName } from "@/components/ui/Icon";
import type { CustomSection, SiteSettings } from "@/lib/types";

export const BUILTIN_SECTION_IDS = [
  "intro",
  "story",
  "countdown",
  "events",
  "venue",
  "dresscode",
  "gallery",
  "rsvp",
  "message",
  "achievements",
  "speakers",
  "sponsors",
  "gifts",
  "thankyou",
] as const;

export type BuiltinSectionId = (typeof BUILTIN_SECTION_IDS)[number];

export const SECTION_META: Record<
  BuiltinSectionId,
  { label: string; description: string; icon: IconName }
> = {
  intro: {
    label: "Introduction",
    description: "Names, welcome and the headline details",
    icon: "heart",
  },
  story: {
    label: "Story",
    description: "How it began and the journey so far",
    icon: "quote",
  },
  countdown: {
    label: "Countdown",
    description: "Live countdown to the celebration",
    icon: "clock",
  },
  events: {
    label: "Events",
    description: "Schedule of events with times and venues",
    icon: "calendar",
  },
  venue: {
    label: "Venue",
    description: "Where it happens and how to get there",
    icon: "map-pin",
  },
  dresscode: {
    label: "Dress Code",
    description: "What guests should wear",
    icon: "sparkle",
  },
  gallery: {
    label: "Gallery",
    description: "Albums of photographs and videos",
    icon: "camera",
  },
  rsvp: {
    label: "RSVP",
    description: "Guest response form",
    icon: "mail",
  },
  message: {
    label: "Message",
    description: "A personal note from the host or celebrant",
    icon: "quote",
  },
  achievements: {
    label: "Achievements",
    description: "Academic or professional achievements",
    icon: "star",
  },
  speakers: {
    label: "Speakers",
    description: "Speaker profiles for conferences and events",
    icon: "users",
  },
  sponsors: {
    label: "Sponsors",
    description: "Sponsor and partner names",
    icon: "sparkle",
  },
  gifts: {
    label: "Gifts",
    description: "Gift or registry information for guests",
    icon: "gift",
  },
  thankyou: {
    label: "Thank You",
    description: "A thank-you note shown after the event",
    icon: "heart",
  },
};

export function defaultSectionTitle(categorySlug: string, id: BuiltinSectionId): string {
  switch (id) {
    case "intro":
      switch (categorySlug) {
        case "weddings":
          return "The Couple";
        case "birthdays":
          return "Meet the Celebrant";
        case "family":
          return "Our Family";
        case "education":
          return "The Graduate";
        case "academic-events":
          return "Host Institution";
        case "student-events":
          return "Hosted By";
        case "corporate":
          return "Event Introduction";
        default:
          return "Introduction";
      }
    case "story":
      return "Our Story";
    case "countdown":
      return "Countdown";
    case "events":
      switch (categorySlug) {
        case "weddings":
          return "Wedding Events";
        case "birthdays":
          return "Party Programme";
        case "education":
          return "Celebration Programme";
        case "academic-events":
          return "Programme of Events";
        case "student-events":
          return "Event Programme";
        case "corporate":
          return "Agenda";
        case "family":
          return "Celebration Programme";
        default:
          return "Schedule";
      }
    case "venue":
      return "Venue";
    case "dresscode":
      return "Dress Code";
    case "gallery":
      return "Gallery";
    case "rsvp":
      return categorySlug === "corporate" || categorySlug === "academic-events" ? "Registration" : "RSVP";
    case "message":
      switch (categorySlug) {
        case "birthdays":
          return "Birthday Message";
        case "family":
          return "A Blessing";
        default:
          return "A Message";
      }
    case "achievements":
      return "Academic Achievements";
    case "speakers":
      return "Speakers";
    case "sponsors":
      return "Sponsors";
    case "gifts":
      return "Gifts";
    case "thankyou":
      return "Thank You";
  }
}

export function isCustomSectionRef(id: string): boolean {
  return id.startsWith("custom:");
}

export function customSectionId(id: string): string {
  return id.replace(/^custom:/, "");
}

export function getCustomSection(
  settings: SiteSettings,
  ref: string,
): CustomSection | undefined {
  if (!isCustomSectionRef(ref)) return undefined;
  const id = customSectionId(ref);
  return settings.customSections.find((section) => section.id === id);
}

export function sectionTitle(
  settings: SiteSettings,
  categorySlug: string,
  ref: string,
): string {
  const explicit = settings.sectionTitles?.[ref]?.trim();
  if (explicit) return explicit;
  if (isCustomSectionRef(ref)) {
    return getCustomSection(settings, ref)?.title?.trim() || "A Note";
  }
  const builtin = ref as BuiltinSectionId;
  if (builtin in SECTION_META) return defaultSectionTitle(categorySlug, builtin);
  return "Section";
}

export type ResolvedSection = {
  ref: string;
  title: string;
  builtin?: BuiltinSectionId;
  custom?: CustomSection;
};

/** Sections to render, in order, excluding hidden ones and dangling custom refs. */
export function resolveVisibleSections(settings: SiteSettings, categorySlug: string): ResolvedSection[] {
  const hidden = new Set(settings.hiddenSections ?? []);
  const order = settings.sectionOrder ?? [];
  const resolved: ResolvedSection[] = [];
  for (const ref of order) {
    if (hidden.has(ref)) continue;
    if (isCustomSectionRef(ref)) {
      const custom = getCustomSection(settings, ref);
      if (!custom) continue;
      resolved.push({
        ref,
        title: sectionTitle(settings, categorySlug, ref),
        custom,
      });
    } else if (ref in SECTION_META) {
      resolved.push({
        ref,
        title: sectionTitle(settings, categorySlug, ref),
        builtin: ref as BuiltinSectionId,
      });
    }
  }
  return resolved;
}
