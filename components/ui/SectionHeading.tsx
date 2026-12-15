import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

type SectionHeadingProps = {
  eyebrow?: string;
  eyebrowIcon?: IconName;
  title: ReactNode;
  description?: ReactNode;
  align?: "center" | "left";
  tone?: "dark" | "light";
  className?: string;
};

export function SectionHeading({
  eyebrow,
  eyebrowIcon = "sparkle",
  title,
  description,
  align = "center",
  tone = "dark",
  className = "",
}: SectionHeadingProps) {
  const isCenter = align === "center";
  const isLight = tone === "light";

  return (
    <div
      className={`${isCenter ? "mx-auto max-w-2xl text-center" : "max-w-2xl text-left"} ${className}`}
    >
      {eyebrow ? (
        <span
          className={`eyebrow ${isLight ? "text-gold-soft" : "text-gold-deep"} ${
            isCenter ? "justify-center" : ""
          }`}
        >
          <Icon name={eyebrowIcon} size={14} />
          {eyebrow}
        </span>
      ) : null}

      <h2
        className={`mt-4 font-display text-[2rem] leading-[1.1] sm:text-[2.6rem] lg:text-[3.15rem] ${
          isLight ? "text-ivory" : "text-ink"
        }`}
      >
        {title}
      </h2>

      {description ? (
        <p
          className={`mt-5 text-[1.0625rem] leading-[1.7] ${
            isLight ? "text-ivory/70" : "text-muted"
          }`}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
