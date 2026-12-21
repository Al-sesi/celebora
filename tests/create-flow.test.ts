import { describe, expect, it } from "vitest";
import {
  CUSTOM_SUB_SLUG,
  OTHER_CELEBRATION_ID,
  celebrationChoices,
  celebrationSubLabel,
  celebrationSubOptions,
  defaultSubForChoice,
  getCelebrationChoice,
  isValidCelebrationSub,
  resolveOccasionParam,
} from "@/lib/celebrations";
import {
  buildCreateHref,
  cleanCustomOccasion,
  draftToQuery,
  occasionIsComplete,
  pendingFromSelection,
  pendingMatches,
  resolveDraft,
  selectionFromDraft,
  type CreateDraft,
} from "@/lib/create-flow";
import { occasionCategories } from "@/lib/occasions";
import { SEO_LANDINGS } from "@/lib/seo-landings";
import { occasions } from "@/lib/site";

function params(input: Record<string, string>): URLSearchParams {
  return new URLSearchParams(input);
}

describe("celebration choices", () => {
  it("lists the celebration options in the expected order", () => {
    expect(celebrationChoices.map((choice) => choice.label)).toEqual([
      "Wedding",
      "Birthday",
      "Anniversary",
      "Graduation",
      "Academic Events",
      "Student Events",
      "Naming Ceremony",
      "Engagement",
      "Baby Dedication",
      "Christening",
      "Aqiqah",
      "Corporate Event",
      "Retirement",
      "Reunion",
      "Housewarming",
      "Religious Celebration",
      "Memorial",
      "Other",
    ]);
    expect(celebrationChoices.every((choice) => choice.description.length > 10)).toBe(true);
  });

  it("maps every choice onto a real occasion category and a valid default sub-occasion", () => {
    const categorySlugs = new Set(occasionCategories.map((category) => category.slug));
    for (const choice of celebrationChoices) {
      expect(categorySlugs.has(choice.category), `${choice.id} has unknown category ${choice.category}`).toBe(true);
      const category = occasionCategories.find((item) => item.slug === choice.category)!;
      if (choice.id === OTHER_CELEBRATION_ID) {
        expect(choice.defaultSub).toBe(CUSTOM_SUB_SLUG);
        expect(celebrationSubOptions(choice)).toEqual([]);
        continue;
      }
      expect(
        category.subOccasions.some((sub) => sub.slug === choice.defaultSub),
        `${choice.id} default sub ${choice.defaultSub} missing from ${choice.category}`,
      ).toBe(true);
      expect(isValidCelebrationSub(choice, choice.defaultSub)).toBe(true);
      for (const option of celebrationSubOptions(choice)) {
        expect(
          category.subOccasions.some((sub) => sub.slug === option.slug),
          `${choice.id} refinement ${option.slug} missing from ${choice.category}`,
        ).toBe(true);
      }
    }
  });

  it("never reuses the same sub-occasion slug or choice id twice", () => {
    const ids = celebrationChoices.map((choice) => choice.id);
    expect(new Set(ids).size).toBe(ids.length);
    const seen = new Map<string, string>();
    for (const choice of celebrationChoices) {
      for (const option of celebrationSubOptions(choice)) {
        expect(seen.get(option.slug), `${option.slug} appears in ${seen.get(option.slug)} and ${choice.id}`).toBeUndefined();
        seen.set(option.slug, choice.id);
      }
    }
  });

  it("rejects sub-occasions that do not belong to the choice", () => {
    const wedding = getCelebrationChoice("wedding")!;
    expect(isValidCelebrationSub(wedding, "white-wedding")).toBe(true);
    expect(isValidCelebrationSub(wedding, "traditional-wedding")).toBe(true);
    expect(isValidCelebrationSub(wedding, "graduation")).toBe(false);
    expect(isValidCelebrationSub(wedding, "")).toBe(false);
    const other = getCelebrationChoice(OTHER_CELEBRATION_ID)!;
    expect(isValidCelebrationSub(other, "custom")).toBe(true);
    expect(isValidCelebrationSub(other, "retirement")).toBe(false);
  });

  it("labels refinements and custom names", () => {
    const wedding = getCelebrationChoice("wedding")!;
    expect(celebrationSubLabel(wedding, "traditional-wedding", null)).toBe("Traditional Wedding");
    expect(celebrationSubLabel(wedding, "unknown", null)).toBe("Wedding");
    const other = getCelebrationChoice(OTHER_CELEBRATION_ID)!;
    expect(celebrationSubLabel(other, "custom", "  Baby Shower ")).toBe("Baby Shower");
    expect(celebrationSubLabel(other, "custom", " ")).toBe("Your celebration");
  });
});

describe("resolveOccasionParam", () => {
  it("resolves choice ids, sub-occasion slugs, category slugs and marketing links", () => {
    expect(resolveOccasionParam("wedding")).toEqual({ choiceId: "wedding", sub: null });
    expect(resolveOccasionParam("other")).toEqual({ choiceId: "other", sub: null });
    expect(resolveOccasionParam("traditional-wedding")).toEqual({ choiceId: "wedding", sub: "traditional-wedding" });
    expect(resolveOccasionParam("graduation")).toEqual({ choiceId: "graduation", sub: null });
    expect(resolveOccasionParam("weddings")).toEqual({ choiceId: "wedding", sub: null });
    expect(resolveOccasionParam("traditional-ceremonies")).toEqual({ choiceId: "wedding", sub: "traditional-wedding" });
    expect(resolveOccasionParam("birthdays")).toEqual({ choiceId: "birthday", sub: null });
    expect(resolveOccasionParam("corporate")).toEqual({ choiceId: "corporate-event", sub: null });
    expect(resolveOccasionParam("custom")).toEqual({ choiceId: "other", sub: "custom" });
    expect(resolveOccasionParam(" WEDDING ")).toEqual({ choiceId: "wedding", sub: null });
    expect(resolveOccasionParam("academic-events")).toEqual({ choiceId: "academic-event", sub: null });
    expect(resolveOccasionParam("student-events")).toEqual({ choiceId: "student-event", sub: null });
    expect(resolveOccasionParam("matriculation")).toEqual({ choiceId: "academic-event", sub: "matriculation" });
    expect(resolveOccasionParam("student-award-night")).toEqual({ choiceId: "student-event", sub: "student-award-night" });
    expect(resolveOccasionParam("graduation")).toEqual({ choiceId: "graduation", sub: null });
  });

  it("returns null for empty or unknown values", () => {
    expect(resolveOccasionParam("")).toBeNull();
    expect(resolveOccasionParam(null)).toBeNull();
    expect(resolveOccasionParam("not-a-real-occasion")).toBeNull();
    expect(resolveOccasionParam("<script>")).toBeNull();
  });

  it("resolves every occasion link used on the marketing site and SEO landings", () => {
    for (const occasion of occasions) {
      expect(resolveOccasionParam(occasion.slug), `marketing occasion ${occasion.slug}`).not.toBeNull();
    }
    for (const landing of SEO_LANDINGS) {
      const query = landing.createHref.split("?")[1];
      if (!query) continue;
      const occasion = new URLSearchParams(query).get("occasion");
      if (occasion) expect(resolveOccasionParam(occasion), `landing ${landing.slug} occasion ${occasion}`).not.toBeNull();
    }
  });
});

describe("resolveDraft", () => {
  it("builds a draft from URL params and prefers them over stored values", () => {
    const stored = { template: "lumen", occasion: "birthday", sub: "first-birthday", custom: "", plan: "" };
    const { draft, invalidTemplate, invalidOccasion } = resolveDraft(
      params({ template: "aurelia", occasion: "wedding", sub: "traditional-wedding" }),
      stored,
    );
    expect(draft).toEqual({ template: "aurelia", occasion: "wedding", sub: "traditional-wedding", custom: "", plan: "" });
    expect(invalidTemplate).toBe(false);
    expect(invalidOccasion).toBe(false);
  });

  it("falls back to the stored draft when the URL carries no selection", () => {
    const stored = { template: "lumen", occasion: "birthday", sub: "first-birthday", custom: "", plan: "gold" };
    const { draft } = resolveDraft(params({}), stored);
    expect(draft).toEqual({ template: "lumen", occasion: "birthday", sub: "first-birthday", custom: "", plan: "gold" });
  });

  it("flags and clears a malformed template param", () => {
    const { draft, invalidTemplate } = resolveDraft(params({ template: "../not a slug", occasion: "wedding" }), null);
    expect(invalidTemplate).toBe(true);
    expect(draft.template).toBe("");
    expect(draft.occasion).toBe("wedding");
    expect(draft.sub).toBe("white-wedding");
  });

  it("keeps a well-formed unknown template slug so the UI can report it as unavailable", () => {
    const { draft, invalidTemplate } = resolveDraft(params({ template: "no-such-template", occasion: "wedding" }), null);
    expect(invalidTemplate).toBe(false);
    expect(draft.template).toBe("no-such-template");
    expect(draft.occasion).toBe("wedding");
  });

  it("treats an empty template param as invalid and clears the template", () => {
    const stored = { template: "lumen", occasion: "", sub: "", custom: "", plan: "" };
    const { draft, invalidTemplate } = resolveDraft(params({ template: "" }), stored);
    expect(invalidTemplate).toBe(true);
    expect(draft.template).toBe("");
  });

  it("flags and clears an unknown occasion", () => {
    const stored = { template: "lumen", occasion: "wedding", sub: "traditional-wedding", custom: "", plan: "" };
    const { draft, invalidOccasion } = resolveDraft(params({ occasion: "not-real" }), stored);
    expect(invalidOccasion).toBe(true);
    expect(draft.occasion).toBe("");
    expect(draft.sub).toBe("");
    expect(draft.template).toBe("lumen");
  });

  it("keeps the custom name for Other and drops it for named choices", () => {
    const other = resolveDraft(params({ occasion: "other", custom: "  Baby   Shower  " }), null);
    expect(other.draft.occasion).toBe("other");
    expect(other.draft.sub).toBe("custom");
    expect(other.draft.custom).toBe("Baby Shower");

    const stored = { template: "", occasion: "other", sub: "custom", custom: "Album Listening", plan: "" };
    const switched = resolveDraft(params({ occasion: "wedding" }), stored);
    expect(switched.draft.custom).toBe("");
    expect(switched.draft.sub).toBe("white-wedding");
  });

  it("ignores a sub param that does not belong to the chosen celebration", () => {
    const { draft } = resolveDraft(params({ occasion: "wedding", sub: "graduation" }), null);
    expect(draft.sub).toBe("white-wedding");
  });

  it("ignores an invalid stored draft", () => {
    const stored = { template: "../etc", occasion: "nope", sub: "nope", custom: "x", plan: "" };
    const { draft } = resolveDraft(params({}), stored);
    expect(draft).toEqual({ template: "", occasion: "", sub: "", custom: "", plan: "" });
  });
});

describe("draft query round-trip", () => {
  it("omits defaults and keeps non-default refinements, custom names, template and plan", () => {
    const simple = resolveDraft(params({ occasion: "wedding", template: "aurelia" }), null).draft;
    expect(draftToQuery(simple).toString()).toBe("occasion=wedding&template=aurelia");
    expect(buildCreateHref("/create", simple)).toBe("/create?occasion=wedding&template=aurelia");
    expect(buildCreateHref("/create/design", simple)).toBe("/create/design?occasion=wedding&template=aurelia");

    const refined = resolveDraft(params({ occasion: "wedding", sub: "traditional-wedding", template: "aurelia", plan: "gold" }), null).draft;
    expect(draftToQuery(refined).toString()).toBe("occasion=wedding&sub=traditional-wedding&template=aurelia&plan=gold");

    const other = resolveDraft(params({ occasion: "other", custom: "Baby Shower", template: "lumen" }), null).draft;
    expect(draftToQuery(other).toString()).toBe("occasion=other&custom=Baby+Shower&template=lumen");

    expect(buildCreateHref("/create", { template: "", occasion: "", sub: "", custom: "", plan: "" })).toBe("/create");
  });

  it("round-trips through resolveDraft unchanged", () => {
    const drafts: CreateDraft[] = [
      { template: "aurelia", occasion: "wedding", sub: "traditional-wedding", custom: "", plan: "" },
      { template: "lumen", occasion: "other", sub: "custom", custom: "Charity Gala", plan: "" },
      { template: "lumen", occasion: "graduation", sub: "convocation", custom: "", plan: "silver" },
    ];
    for (const draft of drafts) {
      const href = buildCreateHref("/create", draft);
      const reparsed = resolveDraft(params(Object.fromEntries(new URLSearchParams(href.split("?")[1]))), null);
      expect(reparsed.draft).toEqual(draft);
      expect(reparsed.invalidTemplate).toBe(false);
      expect(reparsed.invalidOccasion).toBe(false);
    }
  });
});

describe("completion and selection", () => {
  it("requires a named celebration for Other and a valid choice otherwise", () => {
    const other = getCelebrationChoice("other")!;
    expect(occasionIsComplete(other, { sub: "custom", custom: "A" })).toBe(false);
    expect(occasionIsComplete(other, { sub: "custom", custom: "A " })).toBe(false);
    expect(occasionIsComplete(other, { sub: "custom", custom: "AA" })).toBe(true);
    expect(occasionIsComplete(getCelebrationChoice("wedding"), { sub: "white-wedding", custom: "" })).toBe(true);
    expect(occasionIsComplete(getCelebrationChoice("wedding"), { sub: "bogus", custom: "" })).toBe(false);
    expect(occasionIsComplete(null, { sub: "white-wedding", custom: "" })).toBe(false);
  });

  it("clamps custom names and collapses whitespace", () => {
    expect(cleanCustomOccasion("  a   b  ")).toBe("a b");
    expect(cleanCustomOccasion("x".repeat(100))).toHaveLength(60);
    expect(cleanCustomOccasion(null)).toBe("");
  });

  it("maps a complete draft onto the project insert fields", () => {
    expect(
      selectionFromDraft({ template: "aurelia", occasion: "wedding", sub: "traditional-wedding", custom: "", plan: "" }),
    ).toEqual({ template: "aurelia", category: "weddings", occasionSlug: "traditional-wedding", customOccasion: "" });
    expect(
      selectionFromDraft({ template: "lumen", occasion: "other", sub: "custom", custom: " Baby Shower ", plan: "" }),
    ).toEqual({ template: "lumen", category: "other", occasionSlug: "custom", customOccasion: "Baby Shower" });
    expect(
      selectionFromDraft({ template: "lumen", occasion: "graduation", sub: "convocation", custom: "", plan: "" }),
    ).toEqual({ template: "lumen", category: "education", occasionSlug: "convocation", customOccasion: "" });
    expect(selectionFromDraft({ template: "", occasion: "wedding", sub: "white-wedding", custom: "", plan: "" })).toBeNull();
    expect(selectionFromDraft({ template: "lumen", occasion: "other", sub: "custom", custom: " ", plan: "" })).toBeNull();
    expect(selectionFromDraft({ template: "lumen", occasion: "", sub: "", custom: "", plan: "" })).toBeNull();
  });

  it("matches a pending draft only when the whole selection is identical", () => {
    const id = "3f1c8a54-9b0a-4a33-9d0e-2a9f5c6e7b11";
    const selection = { template: "aurelia", category: "weddings" as const, occasionSlug: "traditional-wedding", customOccasion: "" };
    const pending = pendingFromSelection(id, selection);
    expect(pendingMatches(pending, selection)).toBe(true);
    expect(pendingMatches(pending, { ...selection, template: "lumen" })).toBe(false);
    expect(pendingMatches(pending, { ...selection, occasionSlug: "white-wedding" })).toBe(false);
    expect(pendingMatches(pending, { ...selection, category: "birthdays" })).toBe(false);
    expect(pendingMatches(pending, { ...selection, customOccasion: "x" })).toBe(false);
    expect(pendingMatches({ ...pending, id: "not-a-uuid" }, selection)).toBe(false);
    expect(pendingMatches(null, selection)).toBe(false);
    expect(pendingMatches(pending, null)).toBe(false);
  });

  it("defaults each choice to its declared sub", () => {
    for (const choice of celebrationChoices) {
      const draft = resolveDraft(params({ occasion: choice.id }), null).draft;
      expect(draft.sub).toBe(defaultSubForChoice(choice));
    }
  });
});
