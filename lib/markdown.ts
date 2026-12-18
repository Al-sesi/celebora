export type InlineNode =
  | { type: "text"; text: string }
  | { type: "strong"; children: InlineNode[] }
  | { type: "link"; href: string; children: InlineNode[] };

export type TableAlign = "left" | "center" | "right";

export type BlockNode =
  | { type: "heading"; level: 2 | 3; children: InlineNode[] }
  | { type: "paragraph"; children: InlineNode[] }
  | { type: "list"; ordered: boolean; items: InlineNode[][] }
  | { type: "quote"; children: InlineNode[] }
  | { type: "table"; align: TableAlign[]; header: InlineNode[][]; rows: InlineNode[][][] }
  | { type: "divider" };

/** Only site-relative paths, fragments, http(s) and mailto links survive. */
export function safeHref(raw: string): string | null {
  const href = raw.trim();
  if (!href || href.length > 500) return null;
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (href.startsWith("#")) return href;
  if (/^https?:\/\//i.test(href) || /^mailto:/i.test(href)) return href;
  return null;
}

export function parseInline(text: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let buffer = "";
  let i = 0;
  const flush = () => {
    if (buffer) {
      nodes.push({ type: "text", text: buffer });
      buffer = "";
    }
  };
  while (i < text.length) {
    if (text.startsWith("**", i)) {
      const end = text.indexOf("**", i + 2);
      if (end > i + 2) {
        flush();
        nodes.push({ type: "strong", children: parseInline(text.slice(i + 2, end)) });
        i = end + 2;
        continue;
      }
    }
    if (text[i] === "[") {
      const close = text.indexOf("](", i + 1);
      if (close > i) {
        const end = text.indexOf(")", close + 2);
        if (end > close + 2) {
          const label = text.slice(i + 1, close);
          const href = safeHref(text.slice(close + 2, end));
          if (href && label.trim()) {
            flush();
            nodes.push({ type: "link", href, children: parseInline(label) });
            i = end + 1;
            continue;
          }
        }
      }
    }
    buffer += text[i];
    i += 1;
  }
  flush();
  return nodes;
}

const HEADING_RE = /^(#{1,3})\s+(.+)$/;
const UL_RE = /^[-*]\s+(.+)$/;
const OL_RE = /^\d+[.)]\s+(.+)$/;
const QUOTE_RE = /^>\s?(.*)$/;
const DIVIDER_RE = /^(?:-{3,}|\*{3,})$/;
const TABLE_SEP_RE = /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/;

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function tableAlign(separator: string): TableAlign[] {
  return splitTableRow(separator).map((cell) => {
    const left = cell.startsWith(":");
    const right = cell.endsWith(":");
    if (left && right) return "center";
    if (right) return "right";
    return "left";
  });
}

function isTableStart(lines: string[], index: number): boolean {
  const line = lines[index]?.trim() ?? "";
  const next = lines[index + 1]?.trim() ?? "";
  return line.includes("|") && TABLE_SEP_RE.test(next) && next.includes("-");
}

function startsBlock(line: string): boolean {
  return (
    HEADING_RE.test(line) ||
    UL_RE.test(line) ||
    OL_RE.test(line) ||
    QUOTE_RE.test(line) ||
    DIVIDER_RE.test(line)
  );
}

/** Parses the small Markdown subset used by blog articles into a safe AST. */
export function parseMarkdown(source: string): BlockNode[] {
  const lines = String(source ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd());
  const blocks: BlockNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i += 1;
      continue;
    }

    if (DIVIDER_RE.test(line)) {
      blocks.push({ type: "divider" });
      i += 1;
      continue;
    }

    const heading = HEADING_RE.exec(line);
    if (heading) {
      // Content headings start at H2 — the article title is the page's only H1.
      blocks.push({
        type: "heading",
        level: heading[1].length >= 3 ? 3 : 2,
        children: parseInline(heading[2].trim()),
      });
      i += 1;
      continue;
    }

    if (QUOTE_RE.test(line)) {
      const collected: string[] = [];
      while (i < lines.length && QUOTE_RE.test(lines[i].trim())) {
        collected.push((QUOTE_RE.exec(lines[i].trim())?.[1] ?? "").trim());
        i += 1;
      }
      blocks.push({ type: "quote", children: parseInline(collected.filter(Boolean).join(" ")) });
      continue;
    }

    const ul = UL_RE.exec(line);
    const ol = OL_RE.exec(line);
    if (ul || ol) {
      const ordered = Boolean(ol);
      const items: InlineNode[][] = [];
      while (i < lines.length) {
        const current = lines[i].trim();
        const match = ordered ? OL_RE.exec(current) : UL_RE.exec(current);
        if (!match) break;
        items.push(parseInline(match[1].trim()));
        i += 1;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    if (isTableStart(lines, i)) {
      const header = splitTableRow(lines[i]).map(parseInline);
      const align = tableAlign(lines[i + 1]);
      i += 2;
      const rows: InlineNode[][][] = [];
      while (i < lines.length) {
        const current = lines[i].trim();
        if (!current || !current.includes("|")) break;
        rows.push(splitTableRow(current).map(parseInline));
        i += 1;
      }
      blocks.push({ type: "table", align, header, rows });
      continue;
    }

    const paragraph: string[] = [line];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (!next || startsBlock(next) || isTableStart(lines, i)) break;
      paragraph.push(next);
      i += 1;
    }
    blocks.push({ type: "paragraph", children: parseInline(paragraph.join(" ")) });
  }

  return blocks;
}

/** Collects every internal link target in a Markdown document (used to guard seed content). */
export function collectInternalLinks(source: string): string[] {
  const links: string[] = [];
  const visit = (nodes: InlineNode[]) => {
    for (const node of nodes) {
      if (node.type === "link") {
        if (node.href.startsWith("/")) links.push(node.href.split("#")[0]);
        visit(node.children);
      } else if (node.type === "strong") {
        visit(node.children);
      }
    }
  };
  for (const block of parseMarkdown(source)) {
    if (block.type === "heading" || block.type === "paragraph" || block.type === "quote") visit(block.children);
    else if (block.type === "list") block.items.forEach(visit);
    else if (block.type === "table") {
      block.header.forEach(visit);
      block.rows.forEach((row) => row.forEach(visit));
    }
  }
  return links;
}
