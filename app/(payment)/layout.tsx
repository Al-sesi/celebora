import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/site/Logo";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function PaymentLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <header className="border-b border-line bg-ivory/90 print:hidden">
        <div className="mx-auto flex w-full max-w-[900px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Logo />
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink"
          >
            Dashboard
          </Link>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
