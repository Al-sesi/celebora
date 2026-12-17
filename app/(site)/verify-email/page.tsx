import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { VerifyEmailPanel } from "@/components/forms/AuthForms";

export const metadata: Metadata = {
  title: "Verify your email",
  description: "Check your inbox for the verification link for your Celebora account.",
  robots: { index: false, follow: false },
};

export default function VerifyEmailPage() {
  return (
    <AuthLayout>
      <Suspense fallback={<div className="h-[480px] w-full max-w-md rounded-[1.75rem] border border-line bg-white" />}>
        <VerifyEmailPanel />
      </Suspense>
    </AuthLayout>
  );
}
