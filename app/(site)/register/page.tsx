import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { RegisterForm } from "@/components/forms/AuthForms";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Create a Celebora account to build and publish your celebration website.",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <AuthLayout>
      <Suspense fallback={<div className="h-[640px] w-full max-w-md rounded-[1.75rem] border border-line bg-white" />}>
        <RegisterForm />
      </Suspense>
    </AuthLayout>
  );
}
