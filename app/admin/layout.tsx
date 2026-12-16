import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { AdminShell, AdminShellFallback } from "@/components/admin/AdminShell";
import { AccountSuspended } from "@/components/dashboard/AccountSuspended";
import { getAdminAccess } from "@/lib/admin";
import { permissionsFor } from "@/lib/admin-permissions";
import { getOwnerSession } from "@/lib/projects-server";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Celebora Admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminShellFallback />}>
      <AdminFrame>{children}</AdminFrame>
    </Suspense>
  );
}

async function AdminFrame({ children }: { children: ReactNode }) {
  await connection();
  const access = await getAdminAccess();
  if (!access.ok) {
    if (access.reason === "unauthenticated") redirect("/login?next=/admin");
    if (access.reason === "suspended") {
      const session = await getOwnerSession();
      return <AccountSuspended email={session?.user.email ?? session?.profile.full_name ?? "your account"} />;
    }
    notFound();
  }
  const { session } = access;
  return (
    <AdminShell
      user={{
        name: session.profile.full_name || session.user.email?.split("@")[0] || "Administrator",
        email: session.user.email ?? "",
      }}
      role={session.role}
      permissions={permissionsFor(session.role)}
    >
      {children}
    </AdminShell>
  );
}
