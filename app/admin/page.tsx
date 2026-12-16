import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, Empty, PageHead, StatCard, TD_CLASS, TH_CLASS, TableWrap, prettyStatus, statusTone } from "@/components/admin/AdminKit";
import { requireAdminPage } from "@/lib/admin";
import { getAdminOverview } from "@/lib/admin-data";
import { ROLE_LABELS } from "@/lib/admin-permissions";
import { formatMoney } from "@/lib/currencies";
import { formatBytes, formatDateTime, initialsOf } from "@/lib/format";

export const metadata: Metadata = { title: "Overview" };

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<OverviewFallback />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  await connection();
  await requireAdminPage("overview");
  const data = await getAdminOverview();

  const currencies = new Set([...Object.keys(data.payments.revenueByCurrency), ...Object.keys(data.payments.refundedByCurrency)]);
  const netByCurrency: { currency: string; net: number; refunded: number }[] = [];
  for (const currency of currencies) {
    const gross = data.payments.revenueByCurrency[currency] ?? 0;
    const refunded = data.payments.refundedByCurrency[currency] ?? 0;
    netByCurrency.push({ currency, net: gross - refunded, refunded });
  }
  const successCount = data.payments.byStatus.success ?? 0;
  const pendingCount = (data.payments.byStatus.pending ?? 0) + (data.payments.byStatus.abandoned ?? 0);
  const failedCount = data.payments.byStatus.failed ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <PageHead title="Overview" description="Accounts, websites, payments and storage across the platform." />

      {(data.reportsOpen > 0 || data.storage.guestPending > 0 || data.storage.nearing > 0) && (
        <div className="flex flex-wrap gap-3">
          {data.reportsOpen > 0 ? (
            <Link href="/admin/reports" className="flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-[0.8rem] font-medium text-amber-800 transition hover:border-amber-300">
              {data.reportsOpen} open report{data.reportsOpen === 1 ? "" : "s"}
            </Link>
          ) : null}
          {data.storage.guestPending > 0 ? (
            <Link href="/admin/storage" className="flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-[0.8rem] font-medium text-amber-800 transition hover:border-amber-300">
              {data.storage.guestPending} guest upload{data.storage.guestPending === 1 ? "" : "s"} awaiting review
            </Link>
          ) : null}
          {data.storage.nearing > 0 ? (
            <Link href="/admin/storage" className="flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-[0.8rem] font-medium text-red-700 transition hover:border-red-300">
              {data.storage.nearing} account{data.storage.nearing === 1 ? "" : "s"} near storage limit
            </Link>
          ) : null}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Members"
          value={data.users.total}
          hint={`${data.users.newThisMonth} new this month · ${data.users.activePlans} active package${data.users.activePlans === 1 ? "" : "s"}${data.users.suspended ? ` · ${data.users.suspended} suspended` : ""}`}
        />
        <StatCard
          label="Websites"
          value={data.websites.total}
          hint={`${data.websites.published} published · ${data.websites.drafts} draft${data.websites.drafts === 1 ? "" : "s"}`}
        />
        <StatCard
          label="Net revenue"
          tone="gold"
          value={
            netByCurrency.length > 0 ? (
              <span className="flex flex-col gap-1 text-[1.35rem]">
                {netByCurrency.map((entry) => (
                  <span key={entry.currency}>{formatMoney(Math.max(0, entry.net), entry.currency)}</span>
                ))}
              </span>
            ) : (
              "—"
            )
          }
          hint={
            netByCurrency.length > 0
              ? `${successCount} successful payment${successCount === 1 ? "" : "s"}${
                  netByCurrency.some((e) => e.refunded > 0)
                    ? ` · refunded ${netByCurrency
                        .filter((e) => e.refunded > 0)
                        .map((e) => formatMoney(e.refunded, e.currency))
                        .join(", ")}`
                    : ""
                }`
              : "No successful payments yet."
          }
        />
        <StatCard
          label="Storage used"
          value={formatBytes(data.storage.totalBytes)}
          hint={`${data.storage.totalFiles} file${data.storage.totalFiles === 1 ? "" : "s"} · ${data.storage.guestPending} awaiting review · ${data.storage.nearing} near limit`}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card
          title="Recent registrations"
          actions={
            <Link href="/admin/users" className="text-[0.78rem] font-medium text-gold-deep hover:text-ink">
              All members
            </Link>
          }
        >
          {data.recentUsers.length === 0 ? (
            <Empty>No accounts yet.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {data.recentUsers.map((user) => (
                <li key={user.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <Link href={`/admin/users/${user.id}`} className="flex min-w-0 items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream text-[0.7rem] font-semibold text-ink">
                      {initialsOf(user.fullName || user.email || "?")}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[0.86rem] font-medium text-ink">{user.fullName || user.email || "Member"}</span>
                      <span className="block truncate text-[0.74rem] text-muted">{user.email || user.id}</span>
                    </span>
                  </Link>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge tone={user.role === "user" ? "neutral" : "gold"}>{ROLE_LABELS[user.role]}</Badge>
                    <span className="text-[0.7rem] text-muted">{formatDateTime(user.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="Recent payments"
          actions={
            <Link href="/admin/payments" className="text-[0.78rem] font-medium text-gold-deep hover:text-ink">
              All payments
            </Link>
          }
        >
          {data.recentTransactions.length === 0 ? (
            <Empty>No payments yet.</Empty>
          ) : (
            <TableWrap>
              <thead>
                <tr className="border-b border-line">
                  <th className={TH_CLASS}>Reference</th>
                  <th className={TH_CLASS}>Package</th>
                  <th className={TH_CLASS}>Amount</th>
                  <th className={TH_CLASS}>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recentTransactions.map((tx) => (
                  <tr key={tx.id} className="border-b border-line/70 last:border-0">
                    <td className={TD_CLASS}>
                      <span className="block font-mono text-[0.74rem] text-ink">{tx.reference}</span>
                      <span className="block text-[0.7rem] text-muted">{formatDateTime(tx.createdAt)}</span>
                    </td>
                    <td className={TD_CLASS}>{tx.packageName}</td>
                    <td className={`${TD_CLASS} whitespace-nowrap font-medium`}>{formatMoney(tx.amountMinor, tx.currency)}</td>
                    <td className={TD_CLASS}>
                      <Badge tone={statusTone(tx.status)}>{prettyStatus(tx.status)}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-[1.3rem] border border-line bg-white p-4 shadow-[var(--shadow-soft)]">
          <p className="text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-muted">Payment attempts</p>
          <p className="mt-2 text-[0.88rem] text-ink">
            {successCount} successful · {pendingCount} open or abandoned · {failedCount} failed
          </p>
        </div>
        <div className="rounded-[1.3rem] border border-line bg-white p-4 shadow-[var(--shadow-soft)]">
          <p className="text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-muted">Admins</p>
          <p className="mt-2 text-[0.88rem] text-ink">{data.users.admins} staff account{data.users.admins === 1 ? "" : "s"}</p>
        </div>
        <div className="rounded-[1.3rem] border border-line bg-white p-4 shadow-[var(--shadow-soft)]">
          <p className="text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-muted">Open reports</p>
          <p className="mt-2 text-[0.88rem] text-ink">
            {data.reportsOpen === 0 ? "Nothing waiting for review." : `${data.reportsOpen} report${data.reportsOpen === 1 ? "" : "s"} to review.`}
          </p>
        </div>
      </div>
    </div>
  );
}

function OverviewFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-16 w-64 animate-pulse rounded-2xl bg-cream" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-[1.3rem] bg-cream" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-[1.4rem] bg-cream" />
        <div className="h-72 animate-pulse rounded-[1.4rem] bg-cream" />
      </div>
    </div>
  );
}
