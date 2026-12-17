import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, Empty, PageHead, TD_CLASS, TH_CLASS, TableWrap, prettyStatus, statusTone } from "@/components/admin/AdminKit";
import { requireAdminPage } from "@/lib/admin";
import { listAdminTransactions } from "@/lib/admin-data";
import { can } from "@/lib/admin-permissions";
import { formatMoney } from "@/lib/currencies";
import { formatDateTime } from "@/lib/format";
import { formatDurationDays, formatStorageAllowance, type Package } from "@/lib/packages";
import { listPackages } from "@/lib/packages-server";
import { isUuid } from "@/lib/projects-server";

export const metadata: Metadata = { title: "Pricing & Packages" };

export default function AdminPackagesPage() {
  return (
    <Suspense fallback={<ListFallback />}>
      <PackagesContent />
    </Suspense>
  );
}

function packageMeta(pkg: Package): string[] {
  return [
    `Storage ${formatStorageAllowance(pkg.storage_limit_bytes)}`,
    pkg.hosting_duration_days > 0 ? `Hosting ${formatDurationDays(pkg.hosting_duration_days)} (${pkg.hosting_duration_days} days)` : "No hosting window",
    pkg.max_templates > 0 ? `${pkg.max_templates} designs` : "All designs",
    `${pkg.gallery_limit} photos · ${pkg.video_limit} videos per gallery`,
    `${pkg.max_events} event${pkg.max_events === 1 ? "" : "s"}`,
    pkg.rsvp_enabled ? "RSVP" : "No RSVP",
    pkg.guest_uploads_enabled ? "Guest uploads" : "No guest uploads",
    pkg.custom_domain_enabled ? "Custom domain" : "No custom domain",
  ];
}

async function PackagesContent() {
  await connection();
  const session = await requireAdminPage("packages.view");
  const [packages, recent] = await Promise.all([
    listPackages(),
    listAdminTransactions({ q: "", status: "", packageSlug: "", from: "", to: "" }, 10),
  ]);
  const canManage = can(session.role, "packages.manage");

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Pricing & Packages"
        description="Prices, features and limits shown across the public pricing page and checkout. Changes take effect immediately for new purchases."
        actions={
          canManage ? (
            <Link
              href="/admin/packages/new"
              className="inline-flex items-center justify-center rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-5 py-2.5 text-[0.82rem] font-semibold text-ink shadow-[var(--shadow-gold)] transition hover:brightness-[1.04]"
            >
              New package
            </Link>
          ) : null
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {packages.map((pkg) => (
          <article key={pkg.id} className="flex flex-col rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-[1.35rem] leading-tight text-ink">{pkg.name}</h2>
                <p className="text-[0.76rem] text-muted">/{pkg.slug} · sort #{pkg.sort_order}</p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <Badge tone={statusTone(pkg.status)}>{prettyStatus(pkg.status)}</Badge>
                {pkg.featured ? <Badge tone="gold">Recommended</Badge> : null}
              </div>
            </div>
            <p className="mt-3 font-display text-[1.7rem] leading-none text-ink">
              {pkg.price_minor <= 0 ? "Free" : formatMoney(pkg.price_minor, pkg.currency)}
            </p>
            <p className="mt-1 text-[0.78rem] text-muted">
              {pkg.billing_note} · {pkg.currency}
            </p>
            {pkg.tagline ? <p className="mt-3 text-[0.84rem] leading-relaxed text-charcoal">{pkg.tagline}</p> : null}
            <ul className="mt-3 flex flex-col gap-1 text-[0.78rem] text-muted">
              {packageMeta(pkg).map((line) => (
                <li key={line}>· {line}</li>
              ))}
            </ul>
            {pkg.features.length > 0 ? (
              <details className="mt-3">
                <summary className="cursor-pointer text-[0.78rem] font-medium text-gold-deep">
                  {pkg.features.length} listed feature{pkg.features.length === 1 ? "" : "s"}
                </summary>
                <ul className="mt-2 flex flex-col gap-1 text-[0.78rem] text-charcoal">
                  {pkg.features.map((feature) => (
                    <li key={feature}>· {feature}</li>
                  ))}
                </ul>
              </details>
            ) : null}
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
              <Link
                href={`/admin/payments?package=${encodeURIComponent(pkg.slug)}`}
                className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[0.78rem] font-medium text-ink transition hover:border-ink"
              >
                Purchases
              </Link>
              {canManage && isUuid(pkg.id) ? (
                <Link
                  href={`/admin/packages/${pkg.id}`}
                  className="rounded-full bg-ink px-3.5 py-1.5 text-[0.78rem] font-medium text-ivory transition hover:bg-charcoal"
                >
                  Edit
                </Link>
              ) : null}
            </div>
          </article>
        ))}
      </div>

      <Card
        title="Recent purchases"
        description="The latest payment attempts across every package."
        actions={
          <Link href="/admin/payments" className="text-[0.78rem] font-medium text-gold-deep hover:text-ink">
            All payments
          </Link>
        }
      >
        {recent.length === 0 ? (
          <Empty>No purchases recorded yet.</Empty>
        ) : (
          <TableWrap>
            <thead>
              <tr className="border-b border-line">
                <th className={TH_CLASS}>Reference</th>
                <th className={TH_CLASS}>Customer</th>
                <th className={TH_CLASS}>Package</th>
                <th className={TH_CLASS}>Amount</th>
                <th className={TH_CLASS}>Status</th>
                <th className={TH_CLASS}>Date</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((tx) => (
                <tr key={tx.id} className="border-b border-line/70 last:border-0">
                  <td className={TD_CLASS}>
                    <span className="font-mono text-[0.74rem] text-ink">{tx.reference}</span>
                  </td>
                  <td className={TD_CLASS}>{tx.customerEmail || tx.userId}</td>
                  <td className={TD_CLASS}>{tx.packageName}</td>
                  <td className={`${TD_CLASS} whitespace-nowrap font-medium`}>{formatMoney(tx.amountMinor, tx.currency)}</td>
                  <td className={TD_CLASS}>
                    <Badge tone={statusTone(tx.status)}>{prettyStatus(tx.status)}</Badge>
                  </td>
                  <td className={`${TD_CLASS} whitespace-nowrap text-[0.8rem] text-muted`}>{formatDateTime(tx.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>
    </div>
  );
}

function ListFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-16 w-72 animate-pulse rounded-2xl bg-cream" />
      <div className="grid gap-4 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-96 animate-pulse rounded-[1.4rem] bg-cream" />
        ))}
      </div>
    </div>
  );
}
