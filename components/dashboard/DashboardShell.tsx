"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/site/Logo";
import { Icon, type IconName } from "@/components/ui/Icon";
import { logout } from "@/lib/actions/auth";
import { claimOfflineOwner, clearPrivateOfflineData } from "@/lib/pwa/sync";

type ShellUser = { id: string; name: string; email: string; avatarUrl: string | null; plan: string; isAdmin: boolean };

const NAV: { href: string; label: string; icon: IconName; exact?: boolean }[] = [
  { href: "/dashboard", label: "Overview", icon: "grid", exact: true },
  { href: "/create", label: "Create New", icon: "plus" },
  { href: "/dashboard/billing", label: "Plan & Billing", icon: "star" },
  { href: "/dashboard/settings", label: "Account Settings", icon: "settings" },
  { href: "/dashboard/help", label: "Help & Support", icon: "help" },
];

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "C";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function DashboardShell({ user, children }: { user: ShellUser; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [lastPathname, setLastPathname] = useState(pathname);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  useEffect(() => {
    void claimOfflineOwner(user.id);
  }, [user.id]);

  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  async function handleSignOut() {
    if (!navigator.onLine) {
      setSignOutError("Connect to the internet to sign out safely. Your saved changes stay on this device.");
      return;
    }
    setSigningOut(true);
    setSignOutError("");
    try {
      await logout();
    } catch {
      setSigningOut(false);
      setSignOutError("Signing out failed. Check your connection and try again.");
      return;
    }
    try {
      await clearPrivateOfflineData();
    } catch {
      // Local cleanup is best-effort; the session is already ended.
    }
    router.replace("/");
    router.refresh();
  }

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const items: typeof NAV = user.isAdmin
    ? [...NAV, { href: "/admin", label: "Admin Console", icon: "shield" }]
    : NAV;

  const nav = (
    <nav className="flex flex-1 flex-col gap-1" aria-label="Dashboard">
      {items.map((item) => {
        const active = isActive(item.href, item.exact);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-[0.9rem] transition-colors ${
              active ? "bg-ink text-ivory shadow-[var(--shadow-soft)]" : "text-charcoal/80 hover:bg-cream hover:text-ink"
            }`}
          >
            <Icon name={item.icon} size={17} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const userCard = (
    <div className="rounded-2xl border border-line bg-white/70 p-4">
      <div className="flex items-center gap-3">
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.avatarUrl} alt="" className="h-10 w-10 rounded-full object-cover" />
        ) : (
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-[0.8rem] font-semibold text-ivory">
            {initials(user.name)}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-[0.875rem] font-medium text-ink">{user.name}</p>
          <p className="truncate text-[0.75rem] text-muted">{user.email}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="rounded-full bg-cream px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-gold-deep">
          {!user.plan || user.plan === "none" ? "Free" : user.plan.charAt(0).toUpperCase() + user.plan.slice(1)}
        </span>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="inline-flex items-center gap-1.5 text-[0.78rem] font-medium text-muted transition hover:text-ink disabled:opacity-50"
        >
          <Icon name="logout" size={14} />
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
      {signOutError ? (
        <p role="alert" className="mt-2 text-[0.74rem] leading-relaxed text-red-700">
          {signOutError}
        </p>
      ) : null}
    </div>
  );

  return (
    <div className="min-h-screen bg-ivory">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[272px] flex-col gap-6 border-r border-line bg-shell px-5 py-6 lg:flex">
        <div className="flex items-center justify-between">
          <Logo />
          <Link
            href="/"
            className="rounded-full p-2 text-muted transition hover:bg-cream hover:text-ink"
            aria-label="Back to Celebora home"
            title="Back to site"
          >
            <Icon name="external" size={16} />
          </Link>
        </div>
        {nav}
        {userCard}
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-ivory/90 px-4 py-3 backdrop-blur-xl lg:hidden">
        <Logo />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open dashboard menu"
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-ink"
        >
          <Icon name="menu" size={18} />
        </button>
      </header>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Dashboard menu">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-[84%] max-w-[300px] flex-col gap-6 border-r border-line bg-shell px-5 py-5 shadow-[var(--shadow-lift)]">
            <div className="flex items-center justify-between">
              <Logo />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close dashboard menu"
                className="grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-ink"
              >
                <Icon name="close" size={16} />
              </button>
            </div>
            {nav}
            {userCard}
          </div>
        </div>
      ) : null}

      <main className="lg:pl-[272px]">
        <div className="mx-auto w-full max-w-[1180px] px-4 py-7 sm:px-6 lg:px-10 lg:py-10">{children}</div>
      </main>
    </div>
  );
}

export function DashboardShellFallback() {
  return (
    <div className="min-h-screen bg-ivory">
      <aside className="fixed inset-y-0 left-0 hidden w-[272px] border-r border-line bg-shell lg:block" />
      <main className="lg:pl-[272px]">
        <div className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-6 lg:px-10">
          <div className="h-9 w-56 animate-pulse rounded-full bg-cream" />
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="h-24 animate-pulse rounded-[1.5rem] bg-cream" />
            <div className="h-24 animate-pulse rounded-[1.5rem] bg-cream" />
            <div className="h-24 animate-pulse rounded-[1.5rem] bg-cream" />
          </div>
        </div>
      </main>
    </div>
  );
}
