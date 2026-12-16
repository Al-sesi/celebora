import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SmartImage } from "@/components/ui/SmartImage";
import { occasions } from "@/lib/site";

export function Occasions() {
  const [cover, ...rest] = occasions;

  return (
    <section id="occasions" className="relative py-20 lg:py-28">
      <Container>
        <SectionHeading
          eyebrow="Every occasion"
          eyebrowIcon="heart"
          title={
            <>
              Whatever You&apos;re Celebrating,
              <br className="hidden sm:block" /> Make It Special.
            </>
          }
          description="From the grandest wedding to a quiet family reunion, every celebration deserves a beautiful home of its own."
        />

        {/* Editorial cover card */}
        <Reveal className="mt-14">
          <div className="group relative overflow-hidden rounded-[1.75rem] border border-line shadow-[var(--shadow-card)]">
            <SmartImage
              src={cover.image}
              alt={cover.title}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 92vw, 80vw"
              className="h-[22rem] w-full sm:h-[26rem] lg:h-[30rem]"
              imgClassName="transition-transform duration-[1.4s] ease-[var(--ease-lux)] group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-9 lg:p-11">
              <span className="inline-flex items-center gap-2 rounded-full bg-ivory/15 px-3.5 py-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-ivory backdrop-blur">
                <Icon name="sparkle" size={12} />
                Most loved
              </span>
              <h3 className="mt-4 font-display text-[1.9rem] leading-tight text-ivory sm:text-[2.6rem]">
                {cover.title}
              </h3>
              <p className="mt-3 max-w-md text-[0.95rem] leading-relaxed text-ivory/80">
                {cover.blurb}
              </p>
              <Button
                href={`/occasions#${cover.slug}`}
                variant="light"
                size="sm"
                className="mt-6"
              >
                Explore {cover.title}
                <Icon
                  name="arrow-right"
                  size={16}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Button>
            </div>
          </div>
        </Reveal>

        {/* Mosaic grid */}
        <div className="mt-5 grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {rest.map((occasion, index) => (
            <Reveal key={occasion.slug} delay={((index % 4) + 1) as 1 | 2 | 3 | 4}>
              <a
                href={`/occasions#${occasion.slug}`}
                className="group relative block h-full overflow-hidden rounded-2xl border border-line bg-cream shadow-[var(--shadow-soft)] transition-all duration-500 ease-[var(--ease-lux)] hover:-translate-y-1 hover:shadow-[var(--shadow-card)]"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden">
                  <SmartImage
                    src={occasion.image}
                    alt={occasion.title}
                    className="h-full w-full"
                    imgClassName="transition-transform duration-[1.2s] ease-[var(--ease-lux)] group-hover:scale-[1.07]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent opacity-90" />

                  {occasion.featured ? (
                    <span className="absolute left-3 top-3 rounded-full bg-ivory/90 px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-gold-deep backdrop-blur">
                      Popular
                    </span>
                  ) : null}

                  <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
                    <h3 className="font-display text-[1.05rem] leading-tight text-ivory sm:text-[1.2rem]">
                      {occasion.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-[0.72rem] leading-snug text-ivory/75 sm:text-[0.78rem]">
                      {occasion.blurb}
                    </p>
                  </div>
                </div>
              </a>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-12 flex justify-center">
          <Button href="/occasions" variant="outline" size="lg">
            View all occasions
            <Icon
              name="arrow-right"
              size={18}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Button>
        </Reveal>
      </Container>
    </section>
  );
}
