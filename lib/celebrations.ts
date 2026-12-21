import { getOccasionCategory } from "@/lib/occasions";
import type { OccasionCategorySlug, SubOccasion } from "@/lib/types";

export type CelebrationChoice = {
  id: string;
  label: string;
  description: string;
  category: OccasionCategorySlug;
  defaultSub: string;
  /** Optional refinements shown after the choice is made; defaultSub is always valid. */
  refinements?: SubOccasion[];
};

export const OTHER_CELEBRATION_ID = "other";
export const CUSTOM_SUB_SLUG = "custom";

/** The celebration choices offered in step 1, in display order. */
export const celebrationChoices: CelebrationChoice[] = [
  {
    id: "wedding",
    label: "Wedding",
    description: "White weddings, traditional ceremonies and receptions.",
    category: "weddings",
    defaultSub: "white-wedding",
    refinements: [
      { slug: "white-wedding", name: "White Wedding" },
      { slug: "traditional-wedding", name: "Traditional Wedding" },
      { slug: "introduction-ceremony", name: "Introduction Ceremony" },
      { slug: "wedding-reception", name: "Wedding Reception" },
    ],
  },
  {
    id: "birthday",
    label: "Birthday",
    description: "First birthdays, sweet sixteens and milestones.",
    category: "birthdays",
    defaultSub: "birthday",
    refinements: [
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
  },
  {
    id: "anniversary",
    label: "Anniversary",
    description: "Wedding and marriage milestones worth celebrating.",
    category: "weddings",
    defaultSub: "marriage-anniversary",
  },
  {
    id: "graduation",
    label: "Graduation",
    description: "Graduations, convocations and academic milestones.",
    category: "education",
    defaultSub: "graduation",
    refinements: [
      { slug: "graduation", name: "Graduation" },
      { slug: "convocation", name: "Convocation" },
      { slug: "academic-celebration", name: "Academic Celebration" },
    ],
  },
  {
    id: "academic-event",
    label: "Academic Events",
    description: "Matriculation, conferences, symposiums, workshops and institutional ceremonies.",
    category: "academic-events",
    defaultSub: "academic-event",
    refinements: [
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
  },
  {
    id: "student-event",
    label: "Student Events",
    description: "Departmental dinners, award nights, inaugurations, socials and cultural nights.",
    category: "student-events",
    defaultSub: "student-event",
    refinements: [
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
  },
  {
    id: "naming-ceremony",
    label: "Naming Ceremony",
    description: "Welcome a new name into the family.",
    category: "family",
    defaultSub: "naming-ceremony",
  },
  {
    id: "engagement",
    label: "Engagement",
    description: "Mark the moment you said yes.",
    category: "weddings",
    defaultSub: "engagement",
  },
  {
    id: "baby-dedication",
    label: "Baby Dedication",
    description: "A gentle day of blessing for your little one.",
    category: "family",
    defaultSub: "baby-dedication",
  },
  {
    id: "christening",
    label: "Christening",
    description: "Gather family and friends for a christening.",
    category: "family",
    defaultSub: "christening",
  },
  {
    id: "aqiqah",
    label: "Aqiqah",
    description: "Celebrate a new arrival with an aqiqah.",
    category: "family",
    defaultSub: "aqiqah",
  },
  {
    id: "corporate-event",
    label: "Corporate Event",
    description: "Conferences, launches, award nights and galas.",
    category: "corporate",
    defaultSub: "corporate-event",
    refinements: [
      { slug: "corporate-event", name: "Corporate Event" },
      { slug: "conference", name: "Conference" },
      { slug: "company-launch", name: "Company Launch" },
      { slug: "product-launch", name: "Product Launch" },
      { slug: "corporate-anniversary", name: "Corporate Anniversary" },
      { slug: "business-award-night", name: "Business Award Night" },
      { slug: "networking-event", name: "Networking Event" },
    ],
  },
  {
    id: "retirement",
    label: "Retirement",
    description: "Honour a career well lived.",
    category: "other",
    defaultSub: "retirement",
  },
  {
    id: "reunion",
    label: "Reunion",
    description: "Bring everyone back together again.",
    category: "family",
    defaultSub: "family-reunion",
    refinements: [
      { slug: "family-reunion", name: "Family Reunion" },
      { slug: "school-reunion", name: "School Reunion" },
      { slug: "class-reunion", name: "Class Reunion" },
      { slug: "friends-reunion", name: "Friends Reunion" },
    ],
  },
  {
    id: "housewarming",
    label: "Housewarming",
    description: "Open the doors to your new home.",
    category: "other",
    defaultSub: "housewarming",
  },
  {
    id: "religious-celebration",
    label: "Religious Celebration",
    description: "Faith milestones, thanksgivings and gatherings.",
    category: "other",
    defaultSub: "religious-celebration",
  },
  {
    id: "memorial",
    label: "Memorial",
    description: "Remember and honour a life with those who loved them.",
    category: "other",
    defaultSub: "memorial-remembrance",
  },
  {
    id: OTHER_CELEBRATION_ID,
    label: "Other",
    description: "Anything else worth celebrating. Name it yourself.",
    category: "other",
    defaultSub: CUSTOM_SUB_SLUG,
  },
];

/** Legacy and marketing links (category and sub-occasion slugs) mapped onto celebration choices. */
const OCCASION_ALIASES: Record<string, { choiceId: string; sub?: string }> = {
  weddings: { choiceId: "wedding" },
  "traditional-ceremonies": { choiceId: "wedding", sub: "traditional-wedding" },
  engagements: { choiceId: "engagement" },
  birthdays: { choiceId: "birthday" },
  "naming-ceremonies": { choiceId: "naming-ceremony" },
  "baby-dedications": { choiceId: "baby-dedication" },
  graduations: { choiceId: "graduation" },
  "academic-events": { choiceId: "academic-event" },
  "student-events": { choiceId: "student-event" },
  anniversaries: { choiceId: "anniversary" },
  "corporate-events": { choiceId: "corporate-event" },
  conferences: { choiceId: "corporate-event", sub: "conference" },
  "award-ceremonies": { choiceId: "corporate-event", sub: "business-award-night" },
  "family-reunions": { choiceId: "reunion" },
  housewarmings: { choiceId: "housewarming" },
  "retirement-celebrations": { choiceId: "retirement" },
  "religious-celebrations": { choiceId: "religious-celebration" },
  "memorial-events": { choiceId: "memorial" },
  family: { choiceId: "naming-ceremony" },
  education: { choiceId: "graduation" },
  corporate: { choiceId: "corporate-event" },
};

export function getCelebrationChoice(id: string | null | undefined): CelebrationChoice | null {
  if (!id) return null;
  return celebrationChoices.find((choice) => choice.id === id) ?? null;
}

/** Refinement options for a choice; empty when the choice needs no refining. */
export function celebrationSubOptions(choice: CelebrationChoice): SubOccasion[] {
  if (choice.id === OTHER_CELEBRATION_ID) return [];
  return choice.refinements ?? [];
}

export function isValidCelebrationSub(choice: CelebrationChoice, sub: string | null | undefined): boolean {
  if (!sub) return false;
  if (choice.id === OTHER_CELEBRATION_ID) return sub === CUSTOM_SUB_SLUG;
  if (sub === choice.defaultSub) return true;
  return choice.refinements?.some((option) => option.slug === sub) ?? false;
}

export function defaultSubForChoice(choice: CelebrationChoice): string {
  return choice.id === OTHER_CELEBRATION_ID ? CUSTOM_SUB_SLUG : choice.defaultSub;
}

export function celebrationImage(choice: CelebrationChoice): string {
  return getOccasionCategory(choice.category).image;
}

/** Label of the specific occasion inside a choice, e.g. "Traditional Wedding" or the custom name. */
export function celebrationSubLabel(choice: CelebrationChoice, sub: string | null | undefined, custom: string | null | undefined): string {
  if (choice.id === OTHER_CELEBRATION_ID) return (custom ?? "").trim() || "Your celebration";
  const found = celebrationSubOptions(choice).find((option) => option.slug === sub);
  if (found) return found.name;
  return choice.label;
}

/** Resolves a URL `occasion` value (choice id, category slug, sub-occasion slug or marketing slug). */
export function resolveOccasionParam(raw: string | null | undefined): { choiceId: string; sub: string | null } | null {
  const value = (raw ?? "").trim().toLowerCase();
  if (!value) return null;

  const direct = getCelebrationChoice(value);
  if (direct) return { choiceId: direct.id, sub: null };

  const alias = OCCASION_ALIASES[value];
  if (alias) return { choiceId: alias.choiceId, sub: alias.sub ?? null };

  if (value === CUSTOM_SUB_SLUG) return { choiceId: OTHER_CELEBRATION_ID, sub: CUSTOM_SUB_SLUG };
  for (const choice of celebrationChoices) {
    const option = celebrationSubOptions(choice).find((item) => item.slug === value);
    if (option) return { choiceId: choice.id, sub: option.slug };
  }
  return null;
}
