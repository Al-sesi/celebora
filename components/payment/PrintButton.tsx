"use client";

export function PrintButton({ label = "Print or save PDF" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[0.82rem] font-semibold text-ivory transition hover:bg-charcoal print:hidden"
    >
      {label}
    </button>
  );
}
