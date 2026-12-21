import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { DashboardShell, DashboardShellFallback } from "@/components/dashboard/DashboardShell";
import { AccountSuspended } from "@/components/dashboard/AccountSuspended";
import { isAdminRole } from "@/lib/admin-permissions";
import { getOwnerSession } from "@/lib/projects-server";
import { signStoragePaths } from "@/lib/public-site";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<DashboardShellFallback />}>
      <DashboardFrame>{children}</DashboardFrame>
    </Suspense>
  );
}

async function DashboardFrame({ children }: { children: ReactNode }) {
  await connection();
  const session = await getOwnerSession();
  if (!session) redirect("/login?next=/dashboard");
  if (session.profile.suspended_at) {
    return <AccountSuspended email={session.user.email ?? session.profile.full_name} />;
  }

  let avatarUrl = session.profile.avatar_url;
  if (avatarUrl && !/^(https?:\/\/|\/)/i.test(avatarUrl)) {
    const signed = await signStoragePaths([avatarUrl]);
    avatarUrl = signed[avatarUrl] ?? null;
  }

  return (
    <DashboardShell
      user={{
        id: session.profile.id,
        name: session.profile.full_name || session.user.email?.split("@")[0] || "Friend",
        email: session.user.email ?? "",
        avatarUrl,
        plan: session.profile.plan,
        isAdmin: isAdminRole(session.profile.role),
      }}
    >
      {children}
    </DashboardShell>
  );
}
