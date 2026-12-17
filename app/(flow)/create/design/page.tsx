import type { Metadata } from "next";
import { Suspense } from "react";
import { FlowHeader } from "@/components/forms/FlowHeader";
import { CreateFlowLoader, CreateFlowSkeleton } from "@/components/forms/CreateFlowLoader";

export const metadata: Metadata = {
  title: "Choose a Design",
  description: "Pick a design for your celebration website. Preview each template before you choose.",
  robots: { index: false, follow: false },
};

export default function CreateDesignPage() {
  return (
    <div className="min-h-screen bg-ivory">
      <FlowHeader step={2} backHref="/create" backLabel="Occasion" />
      <main className="mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-6 lg:py-12">
        <div className="mb-8">
          <p className="eyebrow text-gold-deep">Step 2 · Design</p>
          <h1 className="mt-3 font-display text-[2rem] leading-[1.08] text-ink sm:text-[2.6rem]">
            Choose a design for your celebration.
          </h1>
          <p className="mt-2 max-w-2xl text-[0.97rem] leading-relaxed text-muted">
            Preview any design in a new tab before you pick. You can change the content and colours later.
          </p>
        </div>
        <Suspense fallback={<CreateFlowSkeleton stage="design" />}>
          <CreateFlowLoader stage="design" />
        </Suspense>
      </main>
    </div>
  );
}
