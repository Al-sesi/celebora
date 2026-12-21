import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { celebrationChoices } from "@/lib/celebrations";
import { OCCASION_SEEDS, buildDemoSite } from "@/lib/demo";
import { IMAGE_MANIFEST } from "@/lib/image-manifest";
import { FONT_PAIRS } from "@/lib/templates";
import {
  CELEBRATION_IDS,
  TEMPLATES,
  isDedicatedTo,
  templateOccasions,
  templateTier,
  templatesForOccasion,
} from "@/lib/templates";

const ROOT = process.cwd();
const HERO_FILES = [
  "components/templates/Heroes.tsx",
  "components/templates/HeroesSignature.tsx",
  "components/templates/HeroesLuxe.tsx",
  "components/templates/HeroesFamily.tsx",
  "components/templates/HeroesMilestones.tsx",
  "components/templates/HeroesCampus.tsx",
];

const ORIGINAL_SLUGS = [
  "aurelia", "lumen", "adaeze", "rosalie", "fete", "laurel", "meridian", "heirloom", "monarch",
  "verve", "soleil", "zuri", "nocturne", "celeste", "marigold", "harbour", "sankofa", "paperbark",
  "gazette", "palais", "terra", "soiree", "hanami", "marble", "aurora", "sovereign", "seraphina",
  "elysian", "mirage",
];

function registeredHeroKeys(): Set<string> {
  const keys = new Set<string>();
  for (const file of HERO_FILES) {
    const source = readFileSync(join(ROOT, file), "utf8");
    const blocks = source.matchAll(/(?:export const [A-Z_]+_HEROES|const HEROES)[^{]*\{([\s\S]*?)\n\}[^\n]*;/g);
    for (const block of blocks) {
      for (const line of block[1].split("\n")) {
        const match = line.match(/^\s*([a-z][a-z0-9]*):\s*Hero[A-Z][A-Za-z0-9]*,?\s*$/);
        if (match) keys.add(match[1]);
      }
    }
  }
  return keys;
}

describe("template library", () => {
  it("keeps every original template and has unique slugs and names", () => {
    const slugs = TEMPLATES.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const names = TEMPLATES.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
    for (const slug of ORIGINAL_SLUGS) expect(slugs).toContain(slug);
    expect(TEMPLATES.length).toBeGreaterThanOrEqual(ORIGINAL_SLUGS.length + 40);
  });

  it("matches the celebration choices one-for-one", () => {
    expect(CELEBRATION_IDS.map((id) => celebrationChoices.find((c) => c.id === id)).every(Boolean)).toBe(true);
    for (const choice of celebrationChoices) {
      expect(CELEBRATION_IDS).toContain(choice.id);
    }
  });

  it("gives every celebration at least three genuinely distinct designs", () => {
    const valid = new Set<string>(CELEBRATION_IDS);
    for (const template of TEMPLATES) {
      for (const occasion of templateOccasions(template)) expect(valid.has(occasion)).toBe(true);
      if (!template.versatile) {
        expect(templateOccasions(template).length, `${template.slug} needs at least one occasion`).toBeGreaterThan(0);
      }
    }
    for (const id of CELEBRATION_IDS) {
      const pool = templatesForOccasion(TEMPLATES, id);
      expect(pool.length, `celebration "${id}" has only ${pool.length} designs`).toBeGreaterThanOrEqual(3);
      const firstVersatile = pool.findIndex((t) => t.versatile);
      if (firstVersatile !== -1) expect(pool.slice(firstVersatile).every((t) => t.versatile)).toBe(true);
      const ids = pool.map((t) => t.slug);
      expect(new Set(ids).size).toBe(ids.length);
      const poolHeroes = new Set(pool.map((t) => t.hero));
      expect(poolHeroes.size, `celebration "${id}" repeats hero layouts`).toBeGreaterThanOrEqual(
        Math.min(3, pool.length),
      );
    }
  });

  it("has dedicated designs for the major celebrations beyond the minimum", () => {
    for (const id of ["wedding", "birthday", "anniversary", "corporate-event", "naming-ceremony"]) {
      expect(TEMPLATES.filter((t) => isDedicatedTo(t, id)).length, id).toBeGreaterThanOrEqual(5);
    }
    for (const id of ["graduation", "engagement", "religious-celebration", "baby-dedication", "christening"]) {
      expect(TEMPLATES.filter((t) => isDedicatedTo(t, id)).length, id).toBeGreaterThanOrEqual(4);
    }
  });

  it("registers a hero component for every template hero key", () => {
    const keys = registeredHeroKeys();
    expect(keys.size).toBeGreaterThanOrEqual(60);
    for (const template of TEMPLATES) {
      expect(keys.has(template.hero), `${template.slug} hero "${template.hero}" is not registered`).toBe(true);
    }
  });

  it("keeps template presentation metadata complete and valid", () => {
    const fontIds = new Set(FONT_PAIRS.map((pair) => pair.id));
    for (const template of TEMPLATES) {
      expect(template.description.length, template.slug).toBeGreaterThan(30);
      expect(template.features.length, template.slug).toBeGreaterThanOrEqual(3);
      expect(template.accent, template.slug).toMatch(/^#[0-9a-fA-F]{3,8}$/);
      expect(fontIds.has(template.fontPair), `${template.slug} fontPair ${template.fontPair}`).toBe(true);
      expect(template.categories.length, template.slug).toBeGreaterThan(0);
    }
    const tiers = new Set(TEMPLATES.map((t) => templateTier(t)));
    expect(tiers.has("luxury")).toBe(true);
    expect(tiers.has("classic")).toBe(true);
    const luxury = TEMPLATES.filter((t) => templateTier(t) === "luxury");
    expect(luxury.length).toBeGreaterThanOrEqual(8);
    expect(new Set(luxury.map((t) => t.hero)).size).toBe(luxury.length);
  });

  it("points every template image and demo preview at existing local assets", () => {
    for (const template of TEMPLATES) {
      expect(template.image, template.slug).toMatch(/^\/images\/[0-9a-f]+\.webp$/);
      const file = join(ROOT, "public", template.image);
      expect(existsSync(file), `${template.slug} image missing: ${template.image}`).toBe(true);
      expect(existsSync(file.replace(/\.webp$/, "-480.avif")), `${template.slug} missing AVIF variant`).toBe(true);
    }
  });

  it("builds a demo website for every template with content and resolved cover", () => {
    for (const template of TEMPLATES) {
      if (template.demoOccasion) {
        expect(OCCASION_SEEDS[template.demoOccasion], `${template.slug} demoOccasion ${template.demoOccasion}`).toBeDefined();
      }
      const site = buildDemoSite(template.slug);
      expect(site.content.title.length, template.slug).toBeGreaterThan(2);
      expect(site.content.location.length, template.slug).toBeGreaterThan(1);
      expect(site.events.length, template.slug).toBeGreaterThanOrEqual(1);
      expect(existsSync(join(ROOT, "public", site.content.heroImage)), `${template.slug} cover missing`).toBe(true);
    }
  });

  it("has a manifest entry for every demo seed image prompt", () => {
    for (const [key, seed] of Object.entries(OCCASION_SEEDS)) {
      expect(seed.images.length, key).toBeGreaterThanOrEqual(4);
      for (const prompt of seed.images) {
        expect(IMAGE_MANIFEST[`${prompt}::portrait_4_3`], `${key} image prompt not in manifest: ${prompt}`).toBeTruthy();
      }
    }
  });

  it("never counts a versatile design as dedicated to one celebration", () => {
    const versatile = TEMPLATES.filter((t) => t.versatile);
    expect(versatile.length).toBeGreaterThanOrEqual(1);
    for (const template of versatile) {
      for (const id of CELEBRATION_IDS) expect(isDedicatedTo(template, id)).toBe(false);
    }
  });

  it("offers distinct academic and student collections without touching graduation", () => {
    const academic = TEMPLATES.filter((t) => isDedicatedTo(t, "academic-event"));
    const student = TEMPLATES.filter((t) => isDedicatedTo(t, "student-event"));
    expect(academic.length).toBeGreaterThanOrEqual(5);
    expect(student.length).toBeGreaterThanOrEqual(5);
    expect(new Set([...academic, ...student].map((t) => t.slug)).size).toBe(academic.length + student.length);
    expect(new Set([...academic, ...student].map((t) => t.hero)).size).toBe(academic.length + student.length);
    expect(new Set([...academic, ...student].map((t) => t.name)).size).toBe(academic.length + student.length);
    for (const template of academic) expect(template.categories).toContain("academic-events");
    for (const template of student) expect(template.categories).toContain("student-events");
    expect(new Set(academic.map((t) => t.demoOccasion)).size).toBe(academic.length);
    expect(new Set(student.map((t) => t.demoOccasion)).size).toBe(student.length);

    const tiers = new Set([...academic, ...student].map((t) => templateTier(t)));
    expect(tiers).toEqual(new Set(["classic", "premium", "luxury"]));
    expect(templateTier(TEMPLATES.find((t) => t.slug === "chancellor"))).toBe("luxury");
    expect(templateTier(TEMPLATES.find((t) => t.slug === "limelight"))).toBe("luxury");

    for (const id of ["graduation", "academic-event", "student-event"]) {
      for (const template of TEMPLATES.filter((t) => isDedicatedTo(t, id))) {
        expect(isDedicatedTo(template, id === "graduation" ? "academic-event" : "graduation")).toBe(false);
      }
    }
    const graduationSlugs = TEMPLATES.filter((t) => isDedicatedTo(t, "graduation")).map((t) => t.slug);
    for (const slug of ["laurel", "gazette", "scholar", "honours"]) expect(graduationSlugs).toContain(slug);
    for (const template of [...academic, ...student]) {
      expect(graduationSlugs).not.toContain(template.slug);
      expect(template.categories).not.toContain("education");
    }
  });
});
