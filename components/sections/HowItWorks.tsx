import { Container } from "@/components/ui/Container";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { steps } from "@/lib/site";

export function HowItWorks() {
  return (
    <section id="how-it-works" className="relative py-20 lg:py-28">
      <Container>
        <SectionHeading
          eyebrow="How it works"
          eyebrowIcon="sparkle"
          title="Beautifully simple, from start to share."
          description="Four gentle steps stand between you and a celebration website you will be proud to share."
        />

        <div className="relative mt-16 grid gap-y-12 gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
          <div
            aria-hidden
            className="absolute inset-x-8 top-[2.6rem] hidden h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent lg:block"
          />

          {steps.map((step, index) => (
            <Reveal
              key={step.number}
              delay={((index % 4) + 1) as 1 | 2 | 3 | 4}
              className="relative"
            >
              <div className="flex flex-col items-center text-center">
                <div className="relative grid h-[5.2rem] w-[5.2rem] place-items-center rounded-full border border-line bg-ivory shadow-[var(--shadow-soft)]">
                  <span className="grid h-[3.6rem] w-[3.6rem] place-items-center rounded-full bg-blush-soft text-gold-deep">
                    <Icon name={step.icon as IconName} size={26} />
                  </span>
                </div>

                <span className="mt-6 font-display text-sm tracking-[0.1em] text-gold-deep">
                  Step {step.number}
                </span>
                <h3 className="mt-1.5 font-display text-[1.35rem] leading-tight text-ink">
                  {step.title}
                </h3>
                <p className="mt-2.5 max-w-[17rem] text-[0.9rem] leading-relaxed text-muted">
                  {step.description}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
