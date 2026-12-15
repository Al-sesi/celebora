import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { testimonials } from "@/lib/site";

const assurances = [
  { label: "Designed for every occasion", icon: "heart" as const },
  { label: "Looks beautiful on every device", icon: "phone" as const },
  { label: "Set up in minutes", icon: "sparkle" as const },
];

export function Testimonials() {
  return (
    <section id="testimonials" className="relative py-20 lg:py-28">
      <Container>
        <SectionHeading
          eyebrow="Kind words"
          eyebrowIcon="quote"
          title="Stories from the people we celebrate with."
          description="Real customer experiences will live here. Until launch, the cards below are clearly marked samples so nothing is presented as a genuine review."
        />

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {testimonials.map((testimonial, index) => (
            <Reveal
              key={index}
              delay={((index % 3) + 1) as 1 | 2 | 3}
              className="h-full"
            >
              <figure className="relative flex h-full flex-col rounded-[1.5rem] border border-line bg-white p-7 shadow-[var(--shadow-soft)]">
                {testimonial.isPlaceholder ? (
                  <span className="absolute right-5 top-5 rounded-full border border-dashed border-gold/60 bg-blush-soft px-2.5 py-1 text-[0.58rem] font-semibold uppercase tracking-[0.16em] text-gold-deep">
                    Sample
                  </span>
                ) : null}

                <Icon name="quote" size={30} className="text-champagne" />

                <blockquote className="mt-5 flex-1 font-display text-[1.15rem] leading-relaxed text-charcoal/85 italic">
                  {testimonial.quote}
                </blockquote>

                <figcaption className="mt-6 flex items-center gap-3 border-t border-line pt-5">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-cream font-display text-sm text-gold-deep">
                    {testimonial.initials}
                  </span>
                  <span>
                    <span className="block text-[0.9rem] font-medium text-ink">
                      {testimonial.name}
                    </span>
                    <span className="block text-[0.75rem] text-muted">{testimonial.role}</span>
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-12">
          <div className="flex flex-col items-center justify-center gap-4 rounded-[1.5rem] border border-line bg-cream/70 px-6 py-7 sm:flex-row sm:gap-10">
            {assurances.map((item) => (
              <div key={item.label} className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-gold-deep shadow-[var(--shadow-soft)]">
                  <Icon name={item.icon} size={16} />
                </span>
                <span className="text-[0.9rem] text-charcoal/75">{item.label}</span>
              </div>
            ))}
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
