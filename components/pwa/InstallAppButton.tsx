"use client";

import { Icon } from "@/components/ui/Icon";
import { usePwa } from "@/components/pwa/PwaProvider";

type Tone = "gold" | "outline" | "menu" | "footer";

const TONES: Record<Tone, string> = {
  gold: "bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-5 py-2.5 text-[0.82rem] text-ink shadow-[var(--shadow-gold)] hover:-translate-y-0.5 hover:brightness-[1.04]",
  outline: "border border-gold/60 bg-white px-4 py-2 text-[0.8rem] text-ink hover:border-gold hover:bg-cream",
  menu: "w-full justify-center border border-line bg-white px-4 py-3.5 text-[0.92rem] text-ink hover:border-gold",
  footer: "border border-ivory/25 px-4 py-2 text-[0.78rem] text-ivory/85 hover:border-gold hover:text-ivory",
};

export function InstallAppButton({
  tone = "outline",
  className = "",
  label = "Install Celebora",
  showWhenUnavailable = false,
}: {
  tone?: Tone;
  className?: string;
  label?: string;
  showWhenUnavailable?: boolean;
}) {
  const { canInstall, isIos, isStandalone, promptInstall } = usePwa();
  if (isStandalone) return null;
  if (!canInstall && !isIos && !showWhenUnavailable) return null;

  return (
    <button
      type="button"
      onClick={() => void promptInstall()}
      className={`inline-flex items-center gap-1.5 rounded-full font-medium transition ${TONES[tone]} ${className}`}
    >
      <Icon name="download" size={14} />
      {label}
    </button>
  );
}
