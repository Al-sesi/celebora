import type { Metadata } from "next";
import { Suspense } from "react";
import { FlowHeader } from "@/components/forms/FlowHeader";
import { CreateFlowLoader, CreateFlowSkeleton } from "@/components/forms/CreateFlowLoader";

export const metadata: Metadata = {
  title: "Create Your Website",
  description:
    "Start building a beautiful personalised website for your celebration. Choose your occasion, pick a design and make it your own.",
  robots: { index: false, follow: false },
};

export default function CreatePage() {
  return (
    <div className="min-h-screen bg-ivory">
      <FlowHeader step={1} backHref="/dashboard" />
      <main className="mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-6 lg:py-12">
        <div className="mb-8">
          <p className="eyebrow text-gold-deep">Step 1 · Occasion</p>
          <h1 className="mt-3 font-display text-[2rem] leading-[1.08] text-ink sm:text-[2.6rem]">
            Create your celebration website.
          </h1>
          <p className="mt-2 max-w-2xl text-[0.97rem] leading-relaxed text-muted">
            Tell us what you are celebrating, pick a design and add your details. You can go back and change any choice
            before your website is created.
          </p>
        </div>
        <Suspense fallback={<CreateFlowSkeleton stage="occasion" />}>
          <CreateFlowLoader stage="occasion" />
        </Suspense>
      </main>
    </div>
  );
}
