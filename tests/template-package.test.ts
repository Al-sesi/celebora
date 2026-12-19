import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TemplatePackageBadge } from "@/components/site/TemplatePackageBadge";
import {
  TEMPLATES,
  normaliseTemplatePackages,
  templateTier,
  templateTierLabel,
  type TemplateTier,
} from "@/lib/templates";

describe("template package labels", () => {
  it("normalises stored package_slugs gracefully", () => {
    expect(normaliseTemplatePackages(undefined)).toEqual([]);
    expect(normaliseTemplatePackages(null)).toEqual([]);
    expect(normaliseTemplatePackages(42)).toEqual([]);
    expect(normaliseTemplatePackages({})).toEqual([]);
    expect(normaliseTemplatePackages([])).toEqual([]);
    expect(normaliseTemplatePackages(" LUXURY ")).toEqual(["luxury"]);
    expect(normaliseTemplatePackages(["Luxury", " luxury ", "", null, 7, "premium", "premium"])).toEqual([
      "luxury",
      "premium",
    ]);
  });

  it("derives the tier from the package assignment (lowest ranked package wins)", () => {
    expect(templateTier(undefined)).toBe("classic");
    expect(templateTier(null)).toBe("classic");
    expect(templateTier({ packages: [] })).toBe("classic");
    expect(templateTier({ packages: ["premium", "luxury"] })).toBe("premium");
    expect(templateTier({ packages: ["premium"] })).toBe("premium");
    expect(templateTier({ packages: ["luxury"] })).toBe("luxury");
    expect(templateTier({ packages: ["luxury", "premium"] })).toBe("premium");
    expect(templateTier({ packages: ["classic"] })).toBe("classic");
    expect(templateTier({ packages: ["classic", "luxury"] })).toBe("classic");
  });

  it("handles missing, malformed or unknown package values as Classic", () => {
    expect(templateTier({ packages: ["unknown"] as string[] })).toBe("classic");
    expect(templateTier({ packages: ["gold", "platinum"] as string[] })).toBe("classic");
    expect(templateTier({ packages: [""] as string[] })).toBe("classic");
    expect(templateTier({ packages: null as unknown as string[] })).toBe("classic");
    expect(templateTier({ packages: " LUXURY " as unknown as string[] })).toBe("luxury");
    expect(templateTier({ packages: ["Platinum", "Luxury"] as string[] })).toBe("luxury");
  });

  it("maps every tier to its display label", () => {
    expect(templateTierLabel("classic")).toBe("Classic");
    expect(templateTierLabel("premium")).toBe("Premium");
    expect(templateTierLabel("luxury")).toBe("Luxury");
    expect(templateTierLabel("platinum")).toBe("Classic");
    expect(templateTierLabel(null)).toBe("Classic");
  });

  it("assigns an explicit tier to every built-in template", () => {
    const seen = new Set<TemplateTier>();
    for (const template of TEMPLATES) {
      const tier = templateTier(template);
      seen.add(tier);
      expect(["classic", "premium", "luxury"], template.slug).toContain(tier);
      expect(templateTierLabel(tier), template.slug).toMatch(/^(Classic|Premium|Luxury)$/);
    }
    expect(seen).toEqual(new Set(["classic", "premium", "luxury"]));
    expect(templateTier(TEMPLATES.find((t) => t.slug === "lumen"))).toBe("classic");
    expect(templateTier(TEMPLATES.find((t) => t.slug === "meridian"))).toBe("premium");
    expect(templateTier(TEMPLATES.find((t) => t.slug === "nocturne"))).toBe("luxury");
    expect(templateTier(TEMPLATES.find((t) => t.slug === "celeste"))).toBe("luxury");
  });

  it("renders the badge with the matching label and tier marker", () => {
    const classic = renderToStaticMarkup(createElement(TemplatePackageBadge, { tier: "classic" }));
    expect(classic).toContain('data-package-tier="classic"');
    expect(classic).toContain(">Classic</span>");
    expect(classic).toContain("uppercase");

    const premium = renderToStaticMarkup(createElement(TemplatePackageBadge, { tier: "premium" }));
    expect(premium).toContain('data-package-tier="premium"');
    expect(premium).toContain(">Premium</span>");

    const luxury = renderToStaticMarkup(createElement(TemplatePackageBadge, { tier: "luxury" }));
    expect(luxury).toContain('data-package-tier="luxury"');
    expect(luxury).toContain(">Luxury</span>");

    const fallback = renderToStaticMarkup(createElement(TemplatePackageBadge, { tier: "bogus" }));
    expect(fallback).toContain('data-package-tier="classic"');
    expect(fallback).toContain(">Classic</span>");
  });
});
