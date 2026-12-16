import Link from "next/link";
import { Logo } from "@/components/site/Logo";
import { Icon } from "@/components/ui/Icon";

export function FlowHeader({ step, backHref = "/dashboard", backLabel = "Dashboard" }: { step: 1 | 2 | 3; backHref?: string; backLabel?: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ivory/90 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-[1100px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Logo />
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden text-[0.78rem] text-muted sm:inline">Step {step} of 3</span>
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink"
          >
            <Icon name="arrow-left" size={14} />
            {backLabel}
          </Link>
        </div>
      </div>
    </header>
  );
}
