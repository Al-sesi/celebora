import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { LoginForm } from "@/components/forms/LoginForm";

export const metadata: Metadata = {
  title: "Login",
  description: "Sign in to your celebration website account.",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <AuthLayout>
      <Suspense fallback={<div className="h-[540px] w-full max-w-md rounded-[1.75rem] border border-line bg-white" />}>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
