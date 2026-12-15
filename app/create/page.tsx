import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/site/PageHeader";
import { CreateFlow } from "@/components/forms/CreateFlow";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Create Your Website",
  description:
    "Start building a beautiful personalised website for your celebration. Choose your occasion, pick a design and make it your own.",
};

export default function CreatePage() {
  return (
    <>
      <PageHeader
        eyebrow="Get started"
        eyebrowIcon="sparkle"
        title="Create your celebration website."
        description="A few gentle choices stand between you and a website you will be proud to share. Start here — you can change anything as you go."
      />

      <Container className="pb-20 lg:pb-24">
        <CreateFlow />
      </Container>

      <section id="contact" className="scroll-mt-28 bg-cream/60 py-20 lg:py-24">
        <Container>
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
            <div>
              <span className="eyebrow text-gold-deep">
                <Icon name="mail" size={14} />
                Talk to us
              </span>
              <h2 className="mt-4 font-display text-[2rem] leading-[1.1] text-ink sm:text-[2.5rem]">
                We would love to help you plan your celebration.
              </h2>
              <p className="mt-5 text-[1.0625rem] leading-relaxed text-muted">
                Whether you are planning an intimate gathering or a grand occasion, reach out
                and we will help you bring it to life beautifully.
              </p>

              <div className="mt-8 flex flex-col gap-4">
                <ContactRow
                  icon="mail"
                  label="Email"
                  value={siteConfig.email}
                  href={`mailto:${siteConfig.email}`}
                />
                <ContactRow
                  icon="phone"
                  label="Phone"
                  value={siteConfig.phone}
                  href={`tel:${siteConfig.phone.replace(/\s/g, "")}`}
                />
                <ContactRow icon="sparkle" label="Where we are" value={siteConfig.location} />
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-line bg-white p-7 shadow-[var(--shadow-card)] sm:p-9">
              <p className="font-display text-[1.5rem] leading-snug text-ink">
                These contact details are placeholders
              </p>
              <p className="mt-3 text-[0.925rem] leading-relaxed text-muted">
                Your real email address, phone number and social links will replace these.
                Everything is held in one place so it is quick to update once the platform
                goes live.
              </p>
              <Button
                href={`mailto:${siteConfig.email}`}
                variant="primary"
                size="lg"
                className="mt-7 w-full"
              >
                Send us a message
                <Icon
                  name="arrow-right"
                  size={18}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Button>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}

function ContactRow({
  icon,
  label,
  value,
  href,
}: {
  icon: "mail" | "phone" | "sparkle";
  label: string;
  value: string;
  href?: string;
}) {
  const content = (
    <span className="flex items-start gap-4">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-gold-deep shadow-[var(--shadow-soft)]">
        <Icon name={icon} size={18} />
      </span>
      <span>
        <span className="block text-[0.68rem] uppercase tracking-[0.16em] text-muted">
          {label}
        </span>
        <span className="mt-1 block text-[0.95rem] text-ink">{value}</span>
      </span>
    </span>
  );

  if (href) {
    return (
      <a href={href} className="transition-opacity hover:opacity-80">
        {content}
      </a>
    );
  }
  return content;
}
