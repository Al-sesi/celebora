import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { SmartImage } from "@/components/ui/SmartImage";
import { LoginForm } from "@/components/forms/LoginForm";
import { celebrationImage, siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Login",
  description: "Sign in to your celebration website account.",
};

const side = celebrationImage(
  "an elegant celebration scene with soft florals and warm candlelight, refined and romantic",
  "portrait_4_3",
);

export default function LoginPage() {
  return (
    <section className="relative overflow-hidden pt-32 pb-20 sm:pt-36 lg:pt-40 lg:pb-28">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-10 h-[30rem] w-[30rem] rounded-full bg-blush/40 blur-[130px]" />
        <div className="absolute -right-32 top-20 h-[28rem] w-[28rem] rounded-full bg-champagne/50 blur-[130px]" />
      </div>

      <Container>
        <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
          <div className="flex justify-center lg:justify-start">
            <LoginForm />
          </div>

          <div className="relative mx-auto hidden w-full max-w-md lg:block">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] rounded-t-[9rem] border border-line/80 shadow-[var(--shadow-lift)]">
              <SmartImage
                src={side}
                alt="A beautifully dressed celebration"
                className="h-full w-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-7 text-ivory">
                <Icon name="sparkle" size={20} className="text-gold-soft" />
                <p className="mt-3 font-display text-[1.5rem] leading-snug">
                  Every celebration deserves a beautiful place.
                </p>
                <p className="mt-2 text-sm text-ivory/70">{siteConfig.tagline}</p>
              </div>
            </div>
            <div
              aria-hidden
              className="absolute -bottom-8 left-1/2 -z-10 h-32 w-[75%] -translate-x-1/2 rounded-full bg-champagne/60 blur-3xl"
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
