"use client";

import { useState } from "react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SmartImage } from "@/components/ui/SmartImage";
import { BrowserFrame } from "@/components/ui/BrowserFrame";
import { previews } from "@/lib/site";

export function Previews() {
  const [active, setActive] = useState(0);
  const preview = previews[active];

  return (
    <section id="previews" className="relative py-20 lg:py-28">
      <Container>
        <SectionHeading
          eyebrow="See it in action"
          eyebrowIcon="camera"
          title="This is how your celebration will look."
          description="Real designs from the platform — tap through a few and imagine your own story in them."
        />

        <div className="mt-14 grid items-center gap-10 lg:grid-cols-[0.85fr_1.35fr] lg:gap-14">
          {/* Preview display */}
          <Reveal className="order-1 lg:order-2">
            <div className="relative">
              <BrowserFrame url={`celebora.link/${preview.url}`}>
                <div key={preview.url} className="animate-fade-in relative aspect-[16/10] overflow-hidden">
                  <SmartImage
                    src={preview.image}
                    alt={preview.title}
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    className="h-full w-full"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/15 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
                    <span
                      className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-ink"
                      style={{ backgroundColor: preview.accent }}
                    >
                      {preview.occasion}
                    </span>
                    <h3 className="mt-3 font-display text-[1.6rem] leading-tight text-ivory sm:text-[2rem]">
                      {preview.title}
                    </h3>
                  </div>
                  <div className="absolute right-4 top-4 rounded-full bg-ivory/90 px-3 py-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-ink backdrop-blur">
                    Live preview
                  </div>
                </div>
              </BrowserFrame>

              <div
                aria-hidden
                className="absolute -bottom-6 left-1/2 -z-10 h-32 w-[80%] -translate-x-1/2 rounded-full bg-champagne/60 blur-3xl"
              />
            </div>
          </Reveal>

          {/* Selector */}
          <div className="order-2 flex flex-col gap-3 lg:order-1">
            {previews.map((item, index) => {
              const isActive = index === active;
              return (
                <button
                  key={item.url}
                  type="button"
                  onClick={() => setActive(index)}
                  aria-pressed={isActive}
                  className={`rounded-[1.25rem] border p-5 text-left transition-all duration-500 ease-[var(--ease-lux)] ${
                    isActive
                      ? "border-gold/50 bg-white shadow-[var(--shadow-card)]"
                      : "border-line bg-white/50 hover:border-gold/30 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <span
                      className={`text-[0.66rem] font-semibold uppercase tracking-[0.2em] ${
                        isActive ? "text-gold-deep" : "text-muted"
                      }`}
                    >
                      {item.occasion}
                    </span>
                    <span
                      className={`grid h-7 w-7 place-items-center rounded-full transition-all duration-500 ${
                        isActive
                          ? "bg-ink text-ivory"
                          : "bg-cream text-muted"
                      }`}
                    >
                      <Icon
                        name={isActive ? "arrow-right" : "plus"}
                        size={14}
                        className={isActive ? "" : "opacity-0"}
                      />
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-[1.35rem] leading-tight text-ink">
                    {item.title}
                  </h3>
                  <p
                    className={`overflow-hidden text-[0.875rem] leading-relaxed text-muted transition-all duration-500 ${
                      isActive ? "mt-2 max-h-24 opacity-100" : "mt-0 max-h-0 opacity-0"
                    }`}
                  >
                    {item.description}
                  </p>
                </button>
              );
            })}

            <Button href="/create" variant="primary" size="lg" className="mt-3 self-start">
              Start yours — it takes minutes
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
  );
}
