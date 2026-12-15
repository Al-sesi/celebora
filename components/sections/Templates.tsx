import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TemplateGrid } from "@/components/site/TemplateGrid";

export function Templates() {
  return (
    <section
      id="templates"
      className="relative overflow-hidden bg-cream/60 py-20 lg:py-28"
    >
      <Container>
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            align="left"
            eyebrow="Website designs"
            eyebrowIcon="layout"
            title="Find the Perfect Look for Your Celebration."
            description="Every design is crafted by designers and built to look stunning on every screen. Preview a template, then make it entirely your own."
          />
          <Button href="/templates" variant="outline" size="md" className="shrink-0">
            View all templates
            <Icon
              name="arrow-right"
              size={17}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Button>
        </div>

        <div className="mt-14">
          <TemplateGrid />
        </div>
      </Container>
    </section>
  );
}
