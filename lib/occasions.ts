import { celebrationImage } from "@/lib/site";
import type {
  ContentFieldKey,
  OccasionCategory,
  OccasionCategorySlug,
  SiteContent,
  SubOccasion,
} from "@/lib/types";

export const occasionCategories: OccasionCategory[] = [
  {
    slug: "weddings",
    title: "Weddings and Marriage",
    shortTitle: "Weddings",
    description: "White weddings, traditional ceremonies, engagements and anniversaries.",
    image: celebrationImage(
      "a joyful African wedding celebration, bride and groom laughing surrounded by guests, elegant decor with soft candlelight",
      "portrait_4_3",
    ),
    subOccasions: [
      { slug: "white-wedding", name: "White Wedding" },
      { slug: "traditional-wedding", name: "Traditional Wedding" },
      { slug: "engagement", name: "Engagement" },
      { slug: "introduction-ceremony", name: "Introduction Ceremony" },
      { slug: "wedding-reception", name: "Wedding Reception" },
      { slug: "marriage-anniversary", name: "Marriage Anniversary" },
    ],
    defaultSections: ["intro", "story", "countdown", "events", "venue", "dresscode", "gallery", "rsvp", "gifts"],
    contentFields: [
      "title",
      "brideName",
      "groomName",
      "story",
      "description",
      "date",
      "location",
      "heroImage",
      "dressCode",
      "venueName",
      "venueAddress",
      "venueUrl",
      "rsvpNote",
      "giftInfo",
      "thankYouMessage",
    ],
    hostLabel: "Couple or host name",
    dateLabel: "Wedding date",
  },
  {
    slug: "birthdays",
    title: "Birthdays",
    shortTitle: "Birthdays",
    description: "First birthdays, sweet sixteens, milestone birthdays and more.",
    image: celebrationImage(
      "a beautiful birthday table setting with pastel cake, candles and flowers, warm celebratory atmosphere",
      "portrait_4_3",
    ),
    subOccasions: [
      { slug: "birthday", name: "Birthday" },
      { slug: "childrens-birthday", name: "Children's Birthday" },
      { slug: "first-birthday", name: "First Birthday" },
      { slug: "sweet-sixteen", name: "Sweet Sixteen" },
      { slug: "18th-birthday", name: "18th Birthday" },
      { slug: "21st-birthday", name: "21st Birthday" },
      { slug: "30th-birthday", name: "30th Birthday" },
      { slug: "40th-birthday", name: "40th Birthday" },
      { slug: "50th-birthday", name: "50th Birthday" },
      { slug: "milestone-birthday", name: "Milestone Birthday" },
    ],
    defaultSections: ["intro", "message", "countdown", "events", "venue", "gallery", "rsvp"],
    contentFields: [
      "title",
      "hostName",
      "age",
      "birthdayMessage",
      "description",
      "date",
      "location",
      "heroImage",
      "dressCode",
      "venueName",
      "venueAddress",
      "venueUrl",
      "rsvpNote",
      "giftInfo",
      "thankYouMessage",
    ],
    hostLabel: "Celebrant's name",
    dateLabel: "Celebration date",
  },
  {
    slug: "family",
    title: "Family and Children",
    shortTitle: "Family & Children",
    description: "Naming ceremonies, baby dedications, christenings, aqiqah and reunions.",
    image: celebrationImage(
      "a tender naming ceremony for a baby, family gathered in soft warm light, elegant draping and flowers",
      "portrait_4_3",
    ),
    subOccasions: [
      { slug: "naming-ceremony", name: "Naming Ceremony" },
      { slug: "baby-dedication", name: "Baby Dedication" },
      { slug: "christening", name: "Christening" },
      { slug: "aqiqah", name: "Aqiqah" },
      { slug: "family-reunion", name: "Family Reunion" },
      { slug: "school-reunion", name: "School Reunion" },
      { slug: "class-reunion", name: "Class Reunion" },
      { slug: "friends-reunion", name: "Friends Reunion" },
    ],
    defaultSections: ["intro", "message", "countdown", "events", "venue", "gallery", "rsvp"],
    contentFields: [
      "title",
      "hostName",
      "babyName",
      "parentsNames",
      "message",
      "description",
      "date",
      "location",
      "heroImage",
      "dressCode",
      "venueName",
      "venueAddress",
      "venueUrl",
      "rsvpNote",
      "giftInfo",
      "thankYouMessage",
    ],
    hostLabel: "Host name",
    dateLabel: "Celebration date",
  },
  {
    slug: "education",
    title: "Education and Achievements",
    shortTitle: "Graduations & Awards",
    description: "Graduations, convocations, academic celebrations, awards and promotions.",
    image: celebrationImage(
      "a proud graduate in cap and gown smiling with family, campus backdrop, golden evening light",
      "portrait_4_3",
    ),
    subOccasions: [
      { slug: "graduation", name: "Graduation" },
      { slug: "convocation", name: "Convocation" },
      { slug: "academic-celebration", name: "Academic Celebration" },
      { slug: "award-ceremony", name: "Award Ceremony" },
      { slug: "promotion", name: "Promotion" },
    ],
    defaultSections: ["intro", "achievements", "countdown", "events", "venue", "gallery", "rsvp"],
    contentFields: [
      "title",
      "hostName",
      "institution",
      "course",
      "achievementMessage",
      "achievements",
      "description",
      "date",
      "location",
      "heroImage",
      "dressCode",
      "venueName",
      "venueAddress",
      "venueUrl",
      "rsvpNote",
      "giftInfo",
      "thankYouMessage",
    ],
    hostLabel: "Graduate's name",
    dateLabel: "Graduation date",
  },
  {
    slug: "academic-events",
    title: "Academic Events",
    shortTitle: "Academic Events",
    description:
      "Matriculation ceremonies, academic conferences, symposiums, workshops, award ceremonies and institutional anniversaries.",
    image: celebrationImage(
      "a keynote lecture at an academic conference, professor speaking at a wooden lectern before a seated audience in a university auditorium, warm stage lighting, photorealistic photography, vertical composition",
      "portrait_4_3",
    ),
    subOccasions: [
      { slug: "academic-event", name: "Academic Event" },
      { slug: "matriculation", name: "Matriculation Ceremony" },
      { slug: "academic-conference", name: "Academic Conference" },
      { slug: "convocation-lecture", name: "Convocation Lecture & Reception" },
      { slug: "academic-award-ceremony", name: "Academic Award Ceremony" },
      { slug: "departmental-anniversary", name: "Departmental Anniversary" },
      { slug: "school-anniversary", name: "School Anniversary" },
      { slug: "academic-symposium", name: "Academic Symposium" },
      { slug: "research-exhibition", name: "Research Presentation & Exhibition" },
      { slug: "educational-workshop", name: "Educational Workshop & Seminar" },
      { slug: "institutional-celebration", name: "Institutional Celebration" },
    ],
    defaultSections: ["intro", "events", "speakers", "venue", "gallery", "rsvp"],
    contentFields: [
      "title",
      "hostName",
      "institution",
      "description",
      "date",
      "location",
      "heroImage",
      "dressCode",
      "venueName",
      "venueAddress",
      "venueUrl",
      "speakers",
      "sponsors",
      "achievements",
      "achievementMessage",
      "rsvpNote",
      "thankYouMessage",
    ],
    hostLabel: "Institution, department or host name",
    dateLabel: "Event date",
  },
  {
    slug: "student-events",
    title: "Student Events",
    shortTitle: "Student Events",
    description:
      "Departmental dinners, student award nights, inaugurations, inductions, farewells, reunions, campus socials and cultural nights.",
    image: celebrationImage(
      "a lively campus cultural night celebration, students in colourful Nigerian attire dancing under warm string lights, joyful, photorealistic photography, vertical composition",
      "portrait_4_3",
    ),
    subOccasions: [
      { slug: "student-event", name: "Student Event" },
      { slug: "departmental-dinner", name: "Departmental Dinner" },
      { slug: "student-association-anniversary", name: "Student Association Anniversary" },
      { slug: "student-award-night", name: "Student Award Night" },
      { slug: "association-inauguration", name: "Association Inauguration Ceremony" },
      { slug: "student-induction", name: "Student Induction Ceremony" },
      { slug: "student-farewell", name: "Farewell Party" },
      { slug: "student-reunion", name: "Student Reunion" },
      { slug: "campus-social", name: "Campus Social Event" },
      { slug: "cultural-night", name: "Cultural Night" },
      { slug: "student-leadership", name: "Student Leadership & Recognition Night" },
    ],
    defaultSections: ["intro", "countdown", "events", "venue", "gallery", "rsvp"],
    contentFields: [
      "title",
      "hostName",
      "institution",
      "description",
      "date",
      "location",
      "heroImage",
      "dressCode",
      "venueName",
      "venueAddress",
      "venueUrl",
      "speakers",
      "sponsors",
      "achievements",
      "achievementMessage",
      "rsvpNote",
      "giftInfo",
      "thankYouMessage",
    ],
    hostLabel: "Association, group or host name",
    dateLabel: "Event date",
  },
  {
    slug: "corporate",
    title: "Corporate and Professional",
    shortTitle: "Corporate",
    description: "Conferences, launches, corporate anniversaries, award nights and networking events.",
    image: celebrationImage(
      "a refined corporate gala interior with elegant table settings and warm ambient lighting",
      "portrait_4_3",
    ),
    subOccasions: [
      { slug: "corporate-event", name: "Corporate Event" },
      { slug: "conference", name: "Conference" },
      { slug: "company-launch", name: "Company Launch" },
      { slug: "product-launch", name: "Product Launch" },
      { slug: "corporate-anniversary", name: "Corporate Anniversary" },
      { slug: "business-award-night", name: "Business Award Night" },
      { slug: "networking-event", name: "Networking Event" },
    ],
    defaultSections: ["intro", "events", "speakers", "venue", "sponsors", "rsvp"],
    contentFields: [
      "title",
      "companyName",
      "description",
      "date",
      "location",
      "heroImage",
      "venueName",
      "venueAddress",
      "venueUrl",
      "speakers",
      "sponsors",
      "rsvpNote",
      "thankYouMessage",
    ],
    hostLabel: "Organisation or host name",
    dateLabel: "Event date",
  },
  {
    slug: "other",
    title: "Other Celebrations",
    shortTitle: "Other",
    description: "Retirements, farewells, housewarmings, religious, cultural and memorial events.",
    image: celebrationImage(
      "a warm celebration gathering with friends and family in an elegant softly lit venue, joyful atmosphere",
      "portrait_4_3",
    ),
    subOccasions: [
      { slug: "retirement", name: "Retirement" },
      { slug: "farewell-party", name: "Farewell Party" },
      { slug: "housewarming", name: "Housewarming" },
      { slug: "religious-celebration", name: "Religious Celebration" },
      { slug: "cultural-celebration", name: "Cultural Celebration" },
      { slug: "memorial-remembrance", name: "Memorial and Remembrance" },
    ],
    defaultSections: ["intro", "story", "countdown", "events", "venue", "gallery", "rsvp", "message"],
    contentFields: [
      "title",
      "hostName",
      "story",
      "message",
      "description",
      "date",
      "location",
      "heroImage",
      "dressCode",
      "venueName",
      "venueAddress",
      "venueUrl",
      "rsvpNote",
      "giftInfo",
      "thankYouMessage",
    ],
    hostLabel: "Host or honouree name",
    dateLabel: "Event date",
  },
];

export const CUSTOM_OCCASION_SUB: SubOccasion = { slug: "custom", name: "Custom Occasion" };

export function getOccasionCategory(slug: string | null | undefined): OccasionCategory {
  return occasionCategories.find((c) => c.slug === slug) ?? occasionCategories[0];
}

export function findSubOccasion(categorySlug: string, subSlug: string | null | undefined) {
  if (subSlug === "custom") return CUSTOM_OCCASION_SUB;
  const category = getOccasionCategory(categorySlug);
  return category.subOccasions.find((s) => s.slug === subSlug) ?? null;
}

export function occasionLabel(
  categorySlug: string,
  subSlug: string | null | undefined,
  customName?: string | null,
): string {
  if (subSlug === "custom") return customName?.trim() || "Custom Occasion";
  return findSubOccasion(categorySlug, subSlug)?.name ?? getOccasionCategory(categorySlug).shortTitle;
}

export function emptyContent(): SiteContent {
  return {
    title: "",
    hostName: "",
    tagline: "",
    description: "",
    date: "",
    location: "",
    heroImage: "",
    dressCode: "",
    venueName: "",
    venueAddress: "",
    venueUrl: "",
    rsvpNote: "",
    giftInfo: "",
    thankYouMessage: "",
    brideName: "",
    groomName: "",
    story: "",
    age: "",
    birthdayMessage: "",
    parentsNames: "",
    babyName: "",
    message: "",
    institution: "",
    course: "",
    achievementMessage: "",
    companyName: "",
    achievements: [],
    speakers: [],
    sponsors: [],
  };
}

/** Normalises a possibly partial/legacy JSON blob into a complete SiteContent. */
export function normaliseContent(input: unknown): SiteContent {
  const base = emptyContent();
  if (!input || typeof input !== "object") return base;
  const raw = input as Record<string, unknown>;
  for (const key of Object.keys(base) as (keyof SiteContent)[]) {
    const value = raw[key];
    if (Array.isArray(base[key])) {
      (base as unknown as Record<string, unknown>)[key] = Array.isArray(value) ? value : [];
    } else if (typeof value === "string") {
      (base as unknown as Record<string, unknown>)[key] = value;
    }
  }
  if (!Array.isArray(base.achievements)) base.achievements = [];
  if (!Array.isArray(base.speakers)) base.speakers = [];
  if (!Array.isArray(base.sponsors)) base.sponsors = [];
  return base;
}

export function defaultTitleForOccasion(
  categorySlug: string,
  subSlug: string | null | undefined,
  customName?: string | null,
): string {
  const label = occasionLabel(categorySlug, subSlug, customName);
  return label;
}

const FIELD_LABELS: Partial<Record<ContentFieldKey, string>> = {
  title: "Event title",
  description: "Event description",
  date: "Event date",
  location: "Event location",
  heroImage: "Main photograph",
  dressCode: "Dress code",
  venueName: "Venue name",
  venueAddress: "Venue address",
  venueUrl: "Map or directions link",
  rsvpNote: "RSVP note",
  giftInfo: "Gift or registry information",
  thankYouMessage: "Thank-you message",
};

export function contentFieldLabel(key: ContentFieldKey, category: OccasionCategory): string {
  if (key === "hostName") return category.hostLabel;
  if (key === "date") return category.dateLabel;
  switch (key) {
    case "brideName":
      return "Bride's name";
    case "groomName":
      return "Groom's name";
    case "story":
      return category.slug === "weddings" ? "Your story" : "Background or story";
    case "age":
      return "Age being celebrated";
    case "birthdayMessage":
      return "Birthday message";
    case "parentsNames":
      return "Parents' names";
    case "babyName":
      return "Baby's name";
    case "message":
      return "A message";
    case "institution":
      return "School or institution";
    case "course":
      return "Course or qualification";
    case "achievementMessage":
      return "Achievement message";
    case "companyName":
      return "Company or organisation";
    case "achievements":
      return "Academic achievements";
    case "speakers":
      return "Speakers";
    case "sponsors":
      return "Sponsors";
    default:
      return FIELD_LABELS[key] ?? key;
  }
}

export function categoryLabel(categorySlug: string): string {
  return getOccasionCategory(categorySlug).shortTitle;
}

export function isOccasionCategorySlug(value: string): value is OccasionCategorySlug {
  return occasionCategories.some((c) => c.slug === value);
}
