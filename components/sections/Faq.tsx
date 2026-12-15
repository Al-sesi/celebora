import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { faqs } from "@/lib/site";

export function Faq() {
  return (
    <section id="faq" className="relative bg-cream/50 py-20 lg:py-28">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.3fr] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <span className="eyebrow text-gold-deep">
              <Icon name="sparkle" size={14} />
              Good to know
            </span>
            <h2 className="mt-4 font-display text-[2rem] leading-[1.1] text-ink sm:text-[2.6rem]">
              Questions, answered.
            </h2>
            <p className="mt-5 text-[1.0625rem] leading-relaxed text-muted">
              Everything you might want to know before creating your celebration website.
            </p>

            <div className="mt-8 rounded-[1.5rem] border border-line bg-white p-6 shadow-[var(--shadow-soft)]">
              <p className="font-display text-[1.2rem] text-ink">Still have a question?</p>
              <p className="mt-2 text-[0.9rem] leading-relaxed text-muted">
                We would love to help you plan your celebration. Reach out and we will talk it
                through with you.
              </p>
              <Button href="/create#contact" variant="primary" size="md" className="mt-5">
                Talk to us
                <Icon
                  name="arrow-right"
                  size={17}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Button>
            </div>
          </div>

          <div className="divide-y divide-line border-y border-line">
            {faqs.map((faq, index) => (
              <Reveal key={faq.question} delay={((index % 3) + 1) as 1 | 2 | 3}>
                <details className="group py-1">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5">
                    <span className="font-display text-[1.2rem] leading-snug text-ink sm:text-[1.35rem]">
                      {faq.question}
                    </span>
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-white text-gold-deep transition-all duration-300 group-open:rotate-180 group-open:bg-ink group-open:text-ivory">
                      <Icon name="chevron-down" size={17} />
                    </span>
                  </summary>
                  <div className="-mt-1 max-w-2xl pb-6 pr-12 text-[0.95rem] leading-relaxed text-muted">
                    {faq.answer}
                  </div>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
