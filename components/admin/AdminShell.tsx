"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";
import { ROLE_LABELS, type AdminRole, type Permission } from "@/lib/admin-permissions";
import { logout } from "@/lib/actions/auth";
import { clearPrivateOfflineData } from "@/lib/pwa/sync";

type NavItem = { href: string; label: string; icon: IconName; permission: Permission; exact?: boolean };

const NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "grid", permission: "overview", exact: true },
  { href: "/admin/users", label: "Users", icon: "users", permission: "users.view" },
  { href: "/admin/websites", label: "Websites", icon: "globe", permission: "websites.view" },
  { href: "/admin/reports", label: "Reports", icon: "alert", permission: "reports.view" },
  { href: "/admin/templates", label: "Templates", icon: "palette", permission: "templates.view" },
  { href: "/admin/video-studio", label: "Video Studio", icon: "video", permission: "video.view" },
  { href: "/admin/packages", label: "Pricing & Packages", icon: "star", permission: "packages.view" },
  { href: "/admin/discounts", label: "Discounts", icon: "sparkle", permission: "discounts.view" },
  { href: "/admin/promotions", label: "Promotions", icon: "gift", permission: "promotions.view" },
  { href: "/admin/blog", label: "Blog", icon: "file", permission: "blog.view" },
  { href: "/admin/seo", label: "SEO & Discovery", icon: "search", permission: "seo.view" },
  { href: "/admin/payments", label: "Payments & Revenue", icon: "chart", permission: "payments.view" },
  { href: "/admin/storage", label: "Storage & Media", icon: "image", permission: "storage.view" },
  { href: "/admin/settings", label: "Platform Settings", icon: "settings", permission: "settings.manage" },
  { href: "/admin/audit", label: "Audit Log", icon: "shield", permission: "audit.view" },
];

function initials(name: string, email: string) {
  const source = (name || email || "A").trim();
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length === 0) return "A";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function AdminShell({
  user,
  role,
  permissions,
  children,
}: {
  user: { name: string; email: string };
  role: AdminRole;
  permissions: Permission[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [lastPathname, setLastPathname] = useState(pathname);
  const [signingOut, setSigningOut] = useState(false);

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
    if (!navigator.onLine) return;
    setSigningOut(true);
    try {
      await logout();
    } catch {
      setSigningOut(false);
      return;
    }
    try {
      await clearPrivateOfflineData();
    } catch {
      // ignore
    }
    router.replace("/");
    router.refresh();
  }

  const granted = new Set(permissions);
  const items = NAV.filter((item) => granted.has(item.permission));

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

  const nav = (
    <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto" aria-label="Admin">
      {items.map((item) => {
        const active = isActive(item);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[0.86rem] transition-colors ${
              active
                ? "bg-white/10 text-ivory shadow-[inset_2px_0_0_0_#d9be7f]"
                : "text-ivory/65 hover:bg-white/5 hover:text-ivory"
            }`}
          >
            <Icon name={item.icon} size={16} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const brand = (
    <Link href="/admin" className="flex items-baseline gap-2">
      <span className="font-display text-[1.45rem] leading-none text-ivory">Celebora</span>
      <span className="rounded-full bg-gold/20 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-gold">
        Admin
      </span>
    </Link>
  );

  const footer = (
    <div className="flex flex-col gap-3">
      <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold text-[0.72rem] font-semibold text-ink">
            {initials(user.name, user.email)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[0.84rem] font-medium text-ivory">{user.name || "Administrator"}</p>
            <p className="truncate text-[0.72rem] text-ivory/55">{user.email}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-gold">
            {ROLE_LABELS[role]}
          </span>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="inline-flex items-center gap-1.5 text-[0.76rem] font-medium text-ivory/65 transition hover:text-ivory disabled:opacity-50"
          >
            <Icon name="logout" size={14} />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between px-1 text-[0.74rem] text-ivory/55">
        <Link href="/" className="inline-flex items-center gap-1.5 transition hover:text-ivory">
          <Icon name="external" size={13} />
          View site
        </Link>
        <Link href="/dashboard" className="transition hover:text-ivory">
          My dashboard
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ivory">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col gap-5 bg-ink px-4 py-6 lg:flex">
        <div className="px-2">{brand}</div>
        {nav}
        {footer}
      </aside>

      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-ivory/90 px-4 py-3 backdrop-blur-xl lg:hidden">
        <ConstrainedBrand />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open admin menu"
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-ink"
        >
          <Icon name="menu" size={18} />
        </button>
      </header>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-[84%] max-w-[300px] flex-col gap-5 bg-ink px-4 py-5 shadow-[var(--shadow-lift)]">
            <div className="flex items-center justify-between px-1">
              {brand}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close admin menu"
                className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/5 text-ivory"
              >
                <Icon name="close" size={16} />
              </button>
            </div>
            {nav}
            {footer}
          </div>
        </div>
      ) : null}

      <main className="lg:pl-[264px]">
        <div className="mx-auto w-full max-w-[1240px] px-4 py-7 sm:px-6 lg:px-10 lg:py-9">{children}</div>
      </main>
    </div>
  );
}

function ConstrainedBrand() {
  return (
    <Link href="/admin" className="flex items-baseline gap-2">
      <span className="font-display text-[1.3rem] leading-none text-ink">Celebora</span>
      <span className="rounded-full bg-ink px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.16em] text-gold">
        Admin
      </span>
    </Link>
  );
}

export function AdminShellFallback() {
  return (
    <div className="min-h-screen bg-ivory">
      <aside className="fixed inset-y-0 left-0 hidden w-[264px] bg-ink lg:block" />
      <main className="lg:pl-[264px]">
        <div className="mx-auto w-full max-w-[1240px] px-4 py-8 sm:px-6 lg:px-10">
          <div className="h-9 w-64 animate-pulse rounded-full bg-cream" />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="h-24 animate-pulse rounded-[1.3rem] bg-cream" />
            <div className="h-24 animate-pulse rounded-[1.3rem] bg-cream" />
            <div className="h-24 animate-pulse rounded-[1.3rem] bg-cream" />
            <div className="h-24 animate-pulse rounded-[1.3rem] bg-cream" />
          </div>
          <div className="mt-6 h-64 animate-pulse rounded-[1.4rem] bg-cream" />
        </div>
      </main>
    </div>
  );
}
