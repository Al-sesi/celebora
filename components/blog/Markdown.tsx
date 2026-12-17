import Link from "next/link";
import { parseMarkdown, type BlockNode, type InlineNode } from "@/lib/markdown";

function isExternal(href: string): boolean {
  return /^https?:\/\//i.test(href) || href.startsWith("mailto:");
}

function renderInline(nodes: InlineNode[], keyPrefix: string) {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    if (node.type === "text") return <span key={key}>{node.text}</span>;
    if (node.type === "strong") return <strong key={key}>{renderInline(node.children, key)}</strong>;
    if (isExternal(node.href)) {
      return (
        <a key={key} href={node.href} target="_blank" rel="noopener noreferrer">
          {renderInline(node.children, key)}
        </a>
      );
    }
    return (
      <Link key={key} href={node.href}>
        {renderInline(node.children, key)}
      </Link>
    );
  });
}

function renderBlock(block: BlockNode, index: number) {
  const key = `b-${index}`;
  switch (block.type) {
    case "heading":
      return block.level === 2 ? (
        <h2 key={key} className="mt-12 font-display text-[1.75rem] leading-[1.15] text-ink first:mt-0 sm:text-[2rem]">
          {renderInline(block.children, key)}
        </h2>
      ) : (
        <h3 key={key} className="mt-8 font-display text-[1.3rem] leading-snug text-ink">
          {renderInline(block.children, key)}
        </h3>
      );
    case "paragraph":
      return (
        <p key={key} className="mt-5 text-[1.02rem] leading-[1.85] text-charcoal/85">
          {renderInline(block.children, key)}
        </p>
      );
    case "list":
      return block.ordered ? (
        <ol key={key} className="mt-5 list-decimal space-y-2.5 pl-6 text-[1.02rem] leading-[1.8] text-charcoal/85 marker:text-gold-deep">
          {block.items.map((item, i) => (
            <li key={`${key}-${i}`} className="pl-1.5">
              {renderInline(item, `${key}-${i}`)}
            </li>
          ))}
        </ol>
      ) : (
        <ul key={key} className="mt-5 list-disc space-y-2.5 pl-6 text-[1.02rem] leading-[1.8] text-charcoal/85 marker:text-gold-deep">
          {block.items.map((item, i) => (
            <li key={`${key}-${i}`} className="pl-1.5">
              {renderInline(item, `${key}-${i}`)}
            </li>
          ))}
        </ul>
      );
    case "quote":
      return (
        <blockquote key={key} className="mt-7 rounded-r-[1.2rem] border-l-2 border-gold-soft bg-cream/60 px-6 py-5 font-display text-[1.15rem] leading-relaxed text-ink">
          {renderInline(block.children, key)}
        </blockquote>
      );
    case "divider":
      return <hr key={key} className="my-10 border-line" />;
    default:
      return null;
  }
}

/** Renders the safe markdown subset stored in blog article bodies. */
export function Markdown({ source }: { source: string }) {
  const blocks = parseMarkdown(source);
  return (
    <div className="blog-body [&_a]:font-medium [&_a]:text-gold-deep [&_a]:underline [&_a]:decoration-gold-soft [&_a]:underline-offset-4 [&_a:hover]:text-ink">
      {blocks.map((block, index) => renderBlock(block, index))}
    </div>
  );
}
