import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "./Logo";
import { footerColumns, siteConfig, socialLinks } from "@/lib/site";
import { getCopyrightYear } from "@/lib/build-info";

export async function Footer() {
  const year = await getCopyrightYear();

  return (
    <footer className="relative overflow-hidden bg-ink text-ivory">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-32 top-0 h-80 w-80 rounded-full bg-gold/10 blur-[100px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-rose/10 blur-[110px]"
      />

      <Container className="relative py-16 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_2fr]">
          <div className="max-w-sm">
            <Logo tone="light" />
            <p className="mt-5 text-[0.95rem] leading-relaxed text-ivory/65">
              {siteConfig.description}
            </p>

            <div className="mt-7 flex items-center gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  aria-label={social.label}
                  className="grid h-10 w-10 place-items-center rounded-full border border-ivory/15 text-ivory/70 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/60 hover:text-gold-soft"
                >
                  <Icon name={social.icon as never} size={17} />
                </a>
              ))}
            </div>
          </div>

          <div className="grid gap-10 sm:grid-cols-3">
            {footerColumns.map((column) => (
              <div key={column.title}>
                <h3 className="font-sans text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-gold-soft">
                  {column.title}
                </h3>
                <ul className="mt-5 space-y-3">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="text-[0.9rem] text-ivory/65 transition-colors duration-300 hover:text-ivory"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 grid gap-6 border-t border-ivory/10 pt-8 sm:grid-cols-3">
          <ContactItem label="Email" value={siteConfig.email} icon="mail" />
          <ContactItem label="Phone" value={siteConfig.phone} icon="phone" />
          <ContactItem label="Where we are" value={siteConfig.location} icon="sparkle" />
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-ivory/10 pt-7 text-xs text-ivory/45 sm:flex-row">
          <p>
            © {year} {siteConfig.name}. Crafted with care for your celebrations.
          </p>
          <p className="text-center sm:text-right">
            Contact details and social links are placeholders, ready to be connected.
          </p>
        </div>
      </Container>
    </footer>
  );
}

function ContactItem({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: "mail" | "phone" | "sparkle";
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ivory/8 text-gold-soft">
        <Icon name={icon} size={16} />
      </span>
      <div>
        <p className="text-[0.7rem] uppercase tracking-[0.18em] text-ivory/40">{label}</p>
        <p className="mt-1 text-[0.9rem] text-ivory/80">{value}</p>
      </div>
    </div>
  );
}
