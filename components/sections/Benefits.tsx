import { Container } from "@/components/ui/Container";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SmartImage } from "@/components/ui/SmartImage";
import { benefits, celebrationImage } from "@/lib/site";

const featureImage = celebrationImage(
  "a beautifully styled celebration table with candles, florals and guests talking warmly at an elegant event",
  "landscape_16_9",
);

export function Benefits() {
  return (
    <section className="relative overflow-hidden bg-ink py-20 text-ivory lg:py-28">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-gold/10 blur-[120px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-rose/10 blur-[120px]"
      />

      <Container className="relative">
        <SectionHeading
          tone="light"
          eyebrow="Why choose us"
          eyebrowIcon="heart"
          title="Everything your celebration needs, in one place."
          description="A beautiful website is only the beginning. These are the things that make celebrating with us effortless."
        />

        {/* Wide feature banner */}
        <Reveal className="mt-14">
          <div className="group relative overflow-hidden rounded-[1.75rem] border border-white/10">
            <SmartImage
              src={featureImage}
              alt="A beautifully styled celebration gathering"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 92vw, 80vw"
              className="h-64 w-full sm:h-72 lg:h-80"
              imgClassName="transition-transform duration-[1.6s] ease-[var(--ease-lux)] group-hover:scale-[1.05]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 to-ink/10" />
            <div className="absolute inset-x-0 bottom-0 p-7 sm:p-9">
              <span className="eyebrow text-gold-soft">
                <Icon name="sparkle" size={13} />
                The feeling
              </span>
              <p className="mt-3 max-w-xl font-display text-[1.6rem] leading-snug text-ivory sm:text-[2.1rem]">
                A celebration website as memorable as the day itself.
              </p>
            </div>
          </div>
        </Reveal>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((benefit, index) => (
            <Reveal
              key={benefit.title}
              delay={((index % 3) + 1) as 1 | 2 | 3}
              className="h-full"
            >
              <div className="group h-full rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-6 transition-all duration-500 ease-[var(--ease-lux)] hover:-translate-y-1 hover:border-gold/40 hover:bg-white/[0.06]">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-gold/12 text-gold-soft transition-colors duration-500 group-hover:bg-gold/20">
                  <Icon name={benefit.icon as IconName} size={21} />
                </span>
                <h3 className="mt-5 font-display text-[1.15rem] leading-snug text-ivory">
                  {benefit.title}
                </h3>
                <p className="mt-2 text-[0.875rem] leading-relaxed text-ivory/60">
                  {benefit.description}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
