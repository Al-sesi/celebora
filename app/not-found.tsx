import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export default function NotFound() {
  return (
    <section className="relative overflow-hidden pt-40 pb-28">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-10 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-champagne/50 blur-[130px]" />
      </div>

      <Container>
        <div className="mx-auto max-w-xl text-center">
          <span className="eyebrow justify-center text-gold-deep">
            <Icon name="sparkle" size={14} />
            Page not found
          </span>
          <h1 className="mt-5 font-display text-[2.6rem] leading-[1.06] text-ink sm:text-[3.2rem]">
            This page has slipped away.
          </h1>
          <p className="mt-5 text-[1.0625rem] leading-relaxed text-muted">
            The page you were looking for is not here. Let us guide you back to the
            celebrations.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button href="/" variant="primary" size="lg">
              Back to home
              <Icon name="arrow-right" size={18} />
            </Button>
            <Button href="/templates" variant="outline" size="lg">
              Explore Templates
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
