import Link from "next/link";
import { siteConfig } from "@/lib/site";

export function Logo({
  tone = "dark",
  className = "",
}: {
  tone?: "dark" | "light";
  className?: string;
}) {
  const isLight = tone === "light";
  return (
    <Link
      href="/"
      aria-label={`${siteConfig.name} home`}
      className={`group inline-flex items-center gap-2.5 ${className}`}
    >
      <span
        className={`relative grid h-9 w-9 place-items-center rounded-full transition-transform duration-500 ease-[var(--ease-lux)] group-hover:scale-105 ${
          isLight ? "bg-ivory/10 ring-1 ring-ivory/20" : "bg-ink"
        }`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3.2 13.9 9l5.8 1.8-5.8 1.8L12 18.4l-1.9-5.8L4.3 10.8 10.1 9 12 3.2Z"
            fill="url(#logoGold)"
          />
          <path
            d="M18.6 15.4l.6 1.9 1.9.6-1.9.6-.6 1.9-.6-1.9-1.9-.6 1.9-.6.6-1.9Z"
            fill="url(#logoGold)"
          />
          <defs>
            <linearGradient id="logoGold" x1="4" y1="3" x2="21" y2="21">
              <stop stopColor="#e3cb92" />
              <stop offset="0.5" stopColor="#c3a05b" />
              <stop offset="1" stopColor="#9d7a38" />
            </linearGradient>
          </defs>
        </svg>
      </span>
      <span
        className={`font-display text-[1.35rem] font-medium tracking-tight ${
          isLight ? "text-ivory" : "text-ink"
        }`}
      >
        {siteConfig.name}
      </span>
    </Link>
  );
}
