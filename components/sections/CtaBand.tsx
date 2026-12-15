import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";

export function CtaBand() {
  return (
    <section className="relative overflow-hidden py-20 lg:py-24">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-blush-soft/70 via-ivory to-champagne/50"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold-soft/40 blur-[110px]"
      />

      <Container>
        <Reveal>
          <div className="mx-auto max-w-3xl text-center">
            <span className="eyebrow justify-center text-gold-deep">
              <Icon name="sparkle" size={14} />
              Begin your celebration
            </span>
            <h2 className="mt-5 font-display text-[2.3rem] leading-[1.08] text-ink sm:text-[3rem] lg:text-[3.4rem]">
              Give your special moments a beautiful place to live.
            </h2>
            <p className="mx-auto mt-6 max-w-xl text-[1.0625rem] leading-relaxed text-muted">
              Create your celebration website today, or take a moment to explore the designs
              first. Either way, we will be right here when you are ready.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button href="/create" variant="gold" size="lg">
                Create Your Website
                <Icon
                  name="arrow-right"
                  size={18}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Button>
              <Button href="/templates" variant="outline" size="lg">
                Explore Templates
              </Button>
            </div>

            <div className="mt-8 flex items-center justify-center gap-2 text-sm text-charcoal/60">
              <Icon name="heart" size={15} className="text-rose" />
              Free to explore · Set up in minutes
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
