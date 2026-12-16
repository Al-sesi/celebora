import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

const assurances = [
  { label: "Designed for every occasion", icon: "heart" as const },
  { label: "Looks beautiful on every device", icon: "phone" as const },
  { label: "Set up in minutes", icon: "sparkle" as const },
];

const craftPoints = [
  {
    title: "A website that feels like yours",
    body: "Ten distinct designs, your own colours and typography, your photographs and your words — assembled without writing a line of code.",
    icon: "palette" as const,
  },
  {
    title: "Guests reply in one tap",
    body: "RSVP, plus-one counts and personal messages arrive straight in your guest list, ready to search, filter and export.",
    icon: "users" as const,
  },
  {
    title: "Photos keep coming after the day",
    body: "Guests scan a QR code to send their pictures, you approve the best ones, and the gallery grows into a shared memory of the celebration.",
    icon: "camera" as const,
  },
];

export function Testimonials() {
  return (
    <section id="craft" className="relative py-20 lg:py-28">
      <Container>
        <SectionHeading
          eyebrow="Made for the moment"
          eyebrowIcon="sparkle"
          title="Everything you need to celebrate together."
          description="From the first invitation to the last photograph, your celebration website grows with the day."
        />

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {craftPoints.map((point, index) => (
            <Reveal key={point.title} delay={((index % 3) + 1) as 1 | 2 | 3} className="h-full">
              <article className="flex h-full flex-col rounded-[1.5rem] border border-line bg-white p-7 shadow-[var(--shadow-soft)]">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-cream text-gold-deep">
                  <Icon name={point.icon} size={19} />
                </span>
                <h3 className="mt-5 font-display text-[1.25rem] leading-snug text-ink">{point.title}</h3>
                <p className="mt-2.5 text-[0.92rem] leading-relaxed text-muted">{point.body}</p>
              </article>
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
