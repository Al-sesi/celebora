"use client";

import { useEffect, useState } from "react";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "./Logo";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";
import { navLinks, siteConfig } from "@/lib/site";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [pathname, setPathname] = useState("");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const sync = () => setPathname(window.location.pathname);
    sync();
  }, []);

  // Lock body scroll while the mobile menu is open.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href.split("#")[0]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ease-[var(--ease-lux)] ${
          scrolled
            ? "border-b border-line/80 bg-ivory/85 py-2.5 backdrop-blur-xl"
            : "border-b border-transparent py-4"
        }`}
      >
        <Container className="flex items-center justify-between gap-4">
          <Logo />

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={`rounded-full px-4 py-2 text-[0.875rem] transition-colors duration-300 ${
                  isActive(link.href)
                    ? "text-ink"
                    : "text-charcoal/70 hover:bg-cream/70 hover:text-ink"
                }`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <InstallAppButton tone="outline" label="Install Celebora" className="hidden xl:inline-flex" />
            <Button href="/login" variant="ghost" size="sm">
              Login
            </Button>
            <Button href="/create" variant="primary" size="sm">
              Create Your Website
            </Button>
          </div>

          <div className="flex items-center gap-1.5 lg:hidden">
            <Button href="/login" variant="ghost" size="sm" className="py-2.5 max-[359px]:hidden">
              Login
            </Button>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              className="grid h-11 w-11 place-items-center rounded-full border border-line bg-ivory/70 text-ink transition-colors hover:bg-cream"
            >
              <Icon name={open ? "close" : "menu"} size={20} />
            </button>
          </div>
        </Container>
      </header>

      {/* Mobile menu */}
      <div
        className={`fixed inset-0 z-40 lg:hidden ${
          open ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!open}
      >
        <div
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-ink/40 backdrop-blur-sm transition-opacity duration-400 ${
            open ? "opacity-100" : "opacity-0"
          }`}
        />
        <div
          className={`absolute inset-x-0 top-0 max-h-[100dvh] origin-top overflow-y-auto rounded-b-[2rem] border-b border-line bg-ivory px-6 pb-8 pt-24 shadow-[var(--shadow-lift)] transition-all duration-500 ease-[var(--ease-lux)] ${
            open ? "translate-y-0 opacity-100" : "-translate-y-6 opacity-0"
          }`}
        >
          <nav className="flex flex-col" aria-label="Mobile">
            {navLinks.map((link, i) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                style={{ transitionDelay: open ? `${i * 40 + 80}ms` : "0ms" }}
                className={`flex items-center justify-between border-b border-line/70 py-4 font-display text-[1.5rem] transition-all duration-500 ${
                  open ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
                } ${isActive(link.href) ? "text-gold-deep" : "text-ink"}`}
              >
                {link.label}
                <Icon name="arrow-up-right" size={20} className="text-muted" />
              </a>
            ))}
          </nav>

          <div className="mt-8 flex flex-col gap-3">
            <Button href="/create" variant="primary" size="lg" className="w-full">
              Create Your Website
            </Button>
            <Button href="/login" variant="outline" size="lg" className="w-full">
              Login
            </Button>
            <InstallAppButton tone="menu" showWhenUnavailable />
          </div>

          <p className="mt-6 text-center text-xs text-muted">{siteConfig.location}</p>
        </div>
      </div>
    </>
  );
}
