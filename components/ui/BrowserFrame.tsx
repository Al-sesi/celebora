import type { ReactNode } from "react";

type BrowserFrameProps = {
  url?: string;
  children: ReactNode;
  className?: string;
  /** dark = charcoal chrome (used on dark sections) */
  tone?: "light" | "dark";
};

/**
 * A refined browser chrome wrapper so website previews read as real pages
 * rather than flat product cards.
 */
export function BrowserFrame({
  url = "celebora.link/your-celebration",
  children,
  className = "",
  tone = "light",
}: BrowserFrameProps) {
  const isDark = tone === "dark";
  return (
    <div
      className={`overflow-hidden rounded-[1.25rem] border shadow-[var(--shadow-lift)] ${
        isDark ? "border-white/10 bg-charcoal" : "border-line bg-white"
      } ${className}`}
    >
      <div
        className={`flex items-center gap-3 px-4 py-3 ${
          isDark ? "border-b border-white/10" : "border-b border-line"
        }`}
      >
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-champagne" />
          <span className="h-2.5 w-2.5 rounded-full bg-gold/70" />
        </div>
        <div
          className={`mx-auto hidden max-w-[15rem] flex-1 truncate rounded-full px-3 py-1 text-center text-[0.6875rem] tracking-wide sm:block ${
            isDark ? "bg-white/5 text-ivory/50" : "bg-cream text-muted"
          }`}
        >
          {url}
        </div>
        <div className="w-10" />
      </div>
      {children}
    </div>
  );
}
