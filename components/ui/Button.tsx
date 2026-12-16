/* eslint-disable @typescript-eslint/no-unused-vars */
import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "gold" | "outline" | "soft" | "ghost" | "light";
type Size = "sm" | "md" | "lg";

const base =
  "group relative inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium tracking-tight transition-all duration-300 ease-[var(--ease-lux)] disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary:
    "bg-ink text-ivory shadow-[var(--shadow-soft)] hover:bg-charcoal hover:shadow-[var(--shadow-lift)] hover:-translate-y-0.5",
  gold: "bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] text-ink shadow-[var(--shadow-gold)] hover:brightness-[1.04] hover:-translate-y-0.5",
  outline:
    "border border-charcoal/20 text-ink hover:border-ink hover:bg-ink hover:text-ivory hover:-translate-y-0.5",
  soft: "bg-cream text-ink hover:bg-champagne/70 hover:-translate-y-0.5",
  ghost: "text-ink hover:bg-cream/80",
  light:
    "bg-ivory/95 text-ink backdrop-blur hover:bg-ivory shadow-[var(--shadow-soft)] hover:-translate-y-0.5",
};

const sizes: Record<Size, string> = {
  sm: "rounded-full px-4 py-2.5 text-[0.8125rem]",
  md: "rounded-full px-6 py-3 text-sm",
  lg: "rounded-full px-8 py-4 text-[0.95rem]",
};

type BaseProps = {
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
};

type LinkButtonProps = BaseProps &
  { href: string } &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "className" | "children">;

type NativeButtonProps = BaseProps &
  { href?: undefined } &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">;

export function Button(props: LinkButtonProps | NativeButtonProps) {
  const { children, variant = "primary", size = "md", className = "" } = props;
  const classes = `${base} ${variants[variant]} ${sizes[size]} ${className}`;

  if (props.href !== undefined) {
    const { href, children: _c, variant: _v, size: _s, className: _cl, ...anchorProps } = props;
    return (
      <Link href={href} className={classes} {...anchorProps}>
        {children}
      </Link>
    );
  }

  const { children: _c, variant: _v, size: _s, className: _cl, ...buttonProps } = props;
  return (
    <button className={classes} {...buttonProps}>
      {children}
    </button>
  );
}
