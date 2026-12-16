import { Reveal } from "@/components/ui/Reveal";
import { TemplateCard } from "@/components/site/TemplateCard";
import { templates, type Template } from "@/lib/site";

/** Shared grid of template previews, used on the homepage and /templates. */
export function TemplateGrid({
  items = templates,
  columns = 2,
}: {
  items?: Template[];
  columns?: 2 | 3;
}) {
  const gridClass =
    columns === 3 ? "md:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-2";

  return (
    <div className={`grid gap-6 lg:gap-8 ${gridClass}`}>
      {items.map((template, index) => (
        <Reveal key={template.slug} delay={((index % 3) + 1) as 1 | 2 | 3}>
          <TemplateCard template={template} />
        </Reveal>
      ))}
    </div>
  );
}
