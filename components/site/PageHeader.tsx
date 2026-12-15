import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { Icon, type IconName } from "@/components/ui/Icon";

export function PageHeader({
  eyebrow,
  eyebrowIcon = "sparkle",
  title,
  description,
  children,
}: {
  eyebrow: string;
  eyebrowIcon?: IconName;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden pt-32 pb-12 sm:pt-36 lg:pt-40 lg:pb-16">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-24 h-[30rem] w-[30rem] rounded-full bg-blush/40 blur-[130px]" />
        <div className="absolute -right-32 top-0 h-[28rem] w-[28rem] rounded-full bg-champagne/50 blur-[130px]" />
      </div>

      <Container>
        <div className="max-w-3xl">
          <span className="eyebrow animate-fade-up text-gold-deep">
            <Icon name={eyebrowIcon} size={14} />
            {eyebrow}
          </span>
          <h1
            className="mt-5 animate-fade-up font-display text-[2.4rem] leading-[1.06] text-ink sm:text-[3.1rem] lg:text-[3.7rem]"
            style={{ animationDelay: "0.08s" }}
          >
            {title}
          </h1>
          {description ? (
            <p
              className="mt-5 max-w-2xl animate-fade-up text-[1.0625rem] leading-[1.75] text-muted"
              style={{ animationDelay: "0.16s" }}
            >
              {description}
            </p>
          ) : null}
          {children}
        </div>
      </Container>
    </section>
  );
}
