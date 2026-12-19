import { describe, expect, it } from "vitest";
import { collectInternalLinks, parseMarkdown, type InlineNode } from "@/lib/markdown";
import { PRIVACY_BODY, PRIVACY_EFFECTIVE_DATE, PRIVACY_LAST_UPDATED } from "@/lib/privacy";
import { TERMS_BODY } from "@/lib/terms";

function plain(nodes: InlineNode[]): string {
  return nodes.map((node) => (node.type === "text" ? node.text : plain(node.children))).join("");
}

describe("privacy policy", () => {
  const blocks = parseMarkdown(PRIVACY_BODY);

  it("contains all 18 numbered sections with their sub-sections in order", () => {
    const headings = blocks.flatMap((block) => (block.type === "heading" ? [block] : []));
    const h2 = headings.filter((h) => h.level === 2).map((h) => plain(h.children));
    expect(h2).toHaveLength(18);
    expect(h2[0]).toBe("1. Who We Are");
    expect(h2[17]).toBe("18. Contact and Complaints");
    const h3 = headings.filter((h) => h.level === 3).map((h) => plain(h.children));
    expect(h3).toHaveLength(9);
    expect(h3[0]).toBe("3.1 Account information");
    expect(h3[8]).toBe("6.3 No advertising cookies");
  });

  it("names the real processors, rights and contact channels", () => {
    for (const phrase of [
      "Supabase",
      "Vercel",
      "Resend",
      "Paystack",
      "Nigeria Data Protection Act 2023",
      "Nigeria Data Protection Commission (NDPC)",
      "hello@celebora.com.ng",
      "celebora01@gmail.com",
    ]) {
      expect(PRIVACY_BODY).toContain(phrase);
    }
  });

  it("cross-links the Terms and the Terms link back to the policy", () => {
    expect(collectInternalLinks(PRIVACY_BODY)).toContain("/terms");
    expect(collectInternalLinks(TERMS_BODY)).toContain("/privacy");
  });

  it("keeps the brand spelling consistent and dated", () => {
    expect(PRIVACY_BODY).not.toMatch(/Celebrora/);
    expect(PRIVACY_EFFECTIVE_DATE).toBe("18 December 2026");
    expect(PRIVACY_LAST_UPDATED).toBe("18 December 2026");
  });
});
