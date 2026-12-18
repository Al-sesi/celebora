import { describe, expect, it } from "vitest";
import { parseMarkdown, type InlineNode } from "@/lib/markdown";
import { TERMS_BODY, TERMS_EFFECTIVE_DATE, TERMS_LAST_UPDATED } from "@/lib/terms";

function plain(nodes: InlineNode[]): string {
  return nodes.map((node) => (node.type === "text" ? node.text : plain(node.children))).join("");
}

describe("terms and conditions", () => {
  const blocks = parseMarkdown(TERMS_BODY);

  it("includes all 22 numbered sections and the payment sub-sections in order", () => {
    const headings = blocks.flatMap((block) => (block.type === "heading" ? [block] : []));
    const h2 = headings.filter((h) => h.level === 2).map((h) => plain(h.children));
    expect(h2).toHaveLength(22);
    expect(h2[0]).toBe("1. About Celebora");
    expect(h2[21]).toBe("22. Final Agreement");
    const h3 = headings.filter((h) => h.level === 3).map((h) => plain(h.children));
    expect(h3).toEqual([
      "5.1 Payment Before Publishing",
      "5.2 Payment Processing",
      "5.3 Payment Confirmation",
      "5.4 Failed or Cancelled Payments",
      "5.5 Refunds",
    ]);
  });

  it("renders the package storage allowances as a right-aligned table", () => {
    const table = blocks.find((block) => block.type === "table");
    if (!table || table.type !== "table") throw new Error("expected a table block");
    expect(table.align).toEqual(["left", "right"]);
    expect(table.header.map(plain)).toEqual(["Package", "Storage"]);
    expect(table.rows.map((row) => row.map(plain))).toEqual([
      ["Classic", "5 GB"],
      ["Premium", "15 GB"],
      ["Luxury", "30 GB"],
    ]);
  });

  it("spells the platform name consistently and carries the effective dates", () => {
    expect(TERMS_BODY).not.toMatch(/Celebrora/);
    expect(TERMS_EFFECTIVE_DATE).toBe("18 December 2026");
    expect(TERMS_LAST_UPDATED).toBe("18 December 2026");
  });
});
