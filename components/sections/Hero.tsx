import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SmartImage } from "@/components/ui/SmartImage";
import { celebrationImage } from "@/lib/site";

const heroMain = celebrationImage(
  "a radiant bride and groom smiling during a golden hour celebration, elegant florals and warm romantic atmosphere",
  "portrait_4_3",
);

const heroInset = celebrationImage(
  "a joyful celebration moment with confetti and happy guests applauding, warm elegant tones",
  "square",
);

const trustPoints = ["Beautiful templates", "One shareable link", "Made for mobile"];

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-32 pb-20 sm:pt-36 lg:pt-40 lg:pb-28">
      {/* Warm ambience */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-24 h-[34rem] w-[34rem] rounded-full bg-blush/50 blur-[130px]" />
        <div className="absolute -right-32 top-10 h-[30rem] w-[30rem] rounded-full bg-champagne/60 blur-[130px]" />
        <div className="absolute bottom-0 left-1/3 h-[22rem] w-[22rem] rounded-full bg-gold-soft/40 blur-[120px]" />
      </div>

      <Container>
        <div className="grid items-center gap-14 lg:grid-cols-[1.02fr_1fr] lg:gap-10">
          {/* Copy */}
          <div className="max-w-xl">
            <span
              className="eyebrow animate-fade-up text-gold-deep"
              style={{ animationDelay: "0.05s" }}
            >
              <Icon name="sparkle" size={14} />
              A home for every celebration
            </span>

            <h1
              className="mt-5 animate-fade-up font-display text-[2.6rem] leading-[1.05] text-ink sm:text-[3.4rem] lg:text-[4.1rem]"
              style={{ animationDelay: "0.15s" }}
            >
              Your Special Moments
              <br className="hidden sm:block" /> Deserve a{" "}
              <em className="font-display font-normal italic text-gold-gradient">
                Beautiful Place.
              </em>
            </h1>

            <p
              className="mt-6 max-w-lg animate-fade-up text-[1.0625rem] leading-[1.75] text-muted"
              style={{ animationDelay: "0.28s" }}
            >
              Create a beautiful personalised website for your celebrations. Share your
              invitations, bring your guests together and keep your memories alive — all
              through one special link.
            </p>

            <div
              className="mt-9 flex animate-fade-up flex-col gap-3 sm:flex-row sm:items-center"
              style={{ animationDelay: "0.4s" }}
            >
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

            <ul
              className="mt-10 flex animate-fade-up flex-wrap items-center gap-x-6 gap-y-3"
              style={{ animationDelay: "0.52s" }}
            >
              {trustPoints.map((point) => (
                <li key={point} className="flex items-center gap-2 text-sm text-charcoal/70">
                  <Icon name="check" size={16} className="text-gold-deep" />
                  {point}
                </li>
              ))}
            </ul>
          </div>

          {/* Image composition */}
          <div
            className="relative mx-auto w-full max-w-[27rem] animate-fade-in lg:max-w-none"
            style={{ animationDelay: "0.25s" }}
          >
            <div className="relative">
              {/* Arched hero photograph */}
              <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] rounded-t-[9rem] border border-line/80 shadow-[var(--shadow-lift)]">
                <SmartImage
                  src={heroMain}
                  alt="A couple celebrating their wedding day"
                  priority
                  sizes="(max-width: 1024px) 90vw, 40vw"
                  className="h-full w-full"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/45 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 text-ivory">
                  <p className="font-display text-[1.15rem] leading-snug">
                    Amara&apos;s celebration
                  </p>
                  <p className="mt-0.5 text-xs tracking-wide text-ivory/75">
                    celebora.link/amara-and-tunde
                  </p>
                </div>
              </div>

              {/* Floating link badge */}
              <div
                className="absolute -right-2 top-8 hidden animate-float items-center gap-2 rounded-full border border-line bg-ivory/95 px-4 py-2.5 shadow-[var(--shadow-card)] backdrop-blur sm:flex"
                style={{ animationDelay: "1s" }}
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-blush-soft text-rose-deep">
                  <Icon name="heart" size={14} />
                </span>
                <span className="text-xs font-medium text-ink">Someone sent your link</span>
              </div>

              {/* Floating website preview card */}
              <div className="absolute -bottom-7 -left-3 w-[14.5rem] overflow-hidden rounded-2xl border border-line bg-white shadow-[var(--shadow-card)] sm:-left-8 sm:w-[16rem]">
                <div className="flex items-center gap-1.5 border-b border-line px-3 py-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose/70" />
                  <span className="h-1.5 w-1.5 rounded-full bg-champagne" />
                  <span className="h-1.5 w-1.5 rounded-full bg-gold/70" />
                </div>
                <div className="flex items-center gap-3 p-3">
                  <SmartImage
                    src={heroInset}
                    alt="Guests celebrating together"
                    sizes="56px"
                    className="h-14 w-14 shrink-0 rounded-xl"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm text-ink">You&apos;re invited</p>
                    <p className="mt-0.5 truncate text-[0.7rem] text-muted">
                      RSVP · Photos · Schedule
                    </p>
                  </div>
                </div>
              </div>

              {/* Soft champagne glow behind */}
              <div
                aria-hidden
                className="absolute -bottom-10 left-1/2 -z-10 h-40 w-[80%] -translate-x-1/2 rounded-full bg-champagne/50 blur-3xl"
              />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
