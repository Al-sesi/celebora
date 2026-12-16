import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, Empty, INPUT_CLASS, PageHead, StatCard, TD_CLASS, TH_CLASS, TableWrap, prettyStatus, statusTone } from "@/components/admin/AdminKit";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { requireAdminPage } from "@/lib/admin";
import {
  TX_STATUSES,
  listAdminTransactions,
  parseTransactionFilters,
  summariseAdminTransactions,
  transactionFiltersQuery,
} from "@/lib/admin-data";
import { can } from "@/lib/admin-permissions";
import { reconcilePayment, refundPayment } from "@/lib/actions/admin-payments";
import { formatMoney } from "@/lib/currencies";
import { formatDateTime } from "@/lib/format";
import { listPackages } from "@/lib/packages-server";

export const metadata: Metadata = { title: "Payments & Revenue" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function AdminPaymentsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<ListFallback />}>
      <PaymentsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PaymentsContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const session = await requireAdminPage("payments.view");
  const sp = await searchParams;
  const filters = parseTransactionFilters(sp);
  const [rows, summary, packages] = await Promise.all([
    listAdminTransactions(filters, 200),
    summariseAdminTransactions(filters),
    listPackages(),
  ]);
  const canManage = can(session.role, "payments.manage");
  const queryString = transactionFiltersQuery(filters);

  const currencies = new Set([...Object.keys(summary.revenueByCurrency), ...Object.keys(summary.refundedByCurrency)]);
  const netEntries: { currency: string; net: number }[] = [];
  for (const currency of currencies) {
    const gross = summary.revenueByCurrency[currency] ?? 0;
    const refunded = summary.refundedByCurrency[currency] ?? 0;
    netEntries.push({ currency, net: gross - refunded });
  }
  const refundedCount = summary.byStatus.refunded ?? 0;
  const openCount = (summary.byStatus.pending ?? 0) + (summary.byStatus.abandoned ?? 0);
  const failedCount = summary.byStatus.failed ?? 0;
  const successCount = summary.byStatus.success ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Payments & Revenue"
        description="Every Paystack checkout attempt with verification status, references and refund controls."
        actions={
          <a
            href={`/api/admin/payments/export${queryString ? `?${queryString}` : ""}`}
            className="inline-flex items-center justify-center rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink"
          >
            Export CSV
          </a>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Net revenue"
          tone="gold"
          value={
            netEntries.length > 0 ? (
              <span className="flex flex-col gap-1 text-[1.3rem]">
                {netEntries.map((entry) => (
                  <span key={entry.currency}>{formatMoney(Math.max(0, entry.net), entry.currency)}</span>
                ))}
              </span>
            ) : (
              "—"
            )
          }
          hint={currencies.size > 0 ? `${successCount} successful · ${refundedCount} refunded` : "No successful payments match these filters."}
        />
        <StatCard label="Successful" value={successCount} hint={`of ${summary.total} attempt${summary.total === 1 ? "" : "s"}`} />
        <StatCard label="Open checkouts" value={openCount} hint="Pending or abandoned, not yet confirmed" />
        <StatCard label="Failed / refunded" value={`${failedCount} / ${refundedCount}`} hint="Failed attempts and completed refunds" tone={failedCount > 0 ? "warning" : "neutral"} />
      </div>

      <Card>
        <form method="get" action="/admin/payments" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <input
            type="search"
            name="q"
            defaultValue={filters.q}
            placeholder="Reference, email or package"
            className={`${INPUT_CLASS} lg:col-span-2`}
            aria-label="Search payments"
          />
          <select name="status" defaultValue={filters.status} className={INPUT_CLASS} aria-label="Filter by status">
            <option value="">Any status</option>
            {TX_STATUSES.map((status) => (
              <option key={status} value={status}>
                {prettyStatus(status)}
              </option>
            ))}
          </select>
          <select name="package" defaultValue={filters.packageSlug} className={INPUT_CLASS} aria-label="Filter by package">
            <option value="">Any package</option>
            {packages.map((pkg) => (
              <option key={pkg.slug} value={pkg.slug}>
                {pkg.name}
              </option>
            ))}
          </select>
          <input type="date" name="from" defaultValue={filters.from} className={INPUT_CLASS} aria-label="From date" />
          <input type="date" name="to" defaultValue={filters.to} className={INPUT_CLASS} aria-label="To date" />
          <div className="flex items-center gap-2 lg:col-span-6">
            <button type="submit" className="rounded-full bg-ink px-4 py-2 text-[0.8rem] font-medium text-ivory transition hover:bg-charcoal">
              Apply filters
            </button>
            <Link href="/admin/payments" className="text-[0.8rem] font-medium text-muted hover:text-ink">
              Reset
            </Link>
            <span className="ml-auto text-[0.78rem] text-muted">
              {summary.total} matching payment{summary.total === 1 ? "" : "s"}
            </span>
          </div>
        </form>
      </Card>

      <Card>
        {rows.length === 0 ? (
          <Empty>No payments match these filters.</Empty>
        ) : (
          <>
            <TableWrap>
              <thead>
                <tr className="border-b border-line">
                  <th className={TH_CLASS}>Reference</th>
                  <th className={TH_CLASS}>Customer</th>
                  <th className={TH_CLASS}>Package</th>
                  <th className={TH_CLASS}>Amount</th>
                  <th className={TH_CLASS}>Status</th>
                  {canManage ? <th className={TH_CLASS}>Actions</th> : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((tx) => {
                  const gatewayStatus = typeof tx.gatewayResponse.status === "string" ? tx.gatewayResponse.status : "";
                  const failedReason = typeof tx.gatewayResponse.failed_reason === "string" ? tx.gatewayResponse.failed_reason : "";
                  const errorNote = typeof tx.gatewayResponse.error === "string" ? tx.gatewayResponse.error : "";
                  const note = gatewayStatus || failedReason || errorNote;
                  return (
                    <tr key={tx.id} className="border-b border-line/70 last:border-0">
                      <td className={TD_CLASS}>
                        <span className="block font-mono text-[0.74rem] text-ink">{tx.reference}</span>
                        <span className="block text-[0.72rem] text-muted">{formatDateTime(tx.createdAt)}</span>
                      </td>
                      <td className={TD_CLASS}>
                        <span className="block text-[0.82rem] text-ink">{tx.customerEmail || "—"}</span>
                        <Link href={`/admin/users/${tx.userId}`} className="block text-[0.72rem] text-muted hover:text-gold-deep">
                          {tx.channel ? `via ${tx.channel}` : "View member"}
                        </Link>
                      </td>
                      <td className={TD_CLASS}>
                        <span className="block text-[0.84rem] text-ink">{tx.packageName}</span>
                        {tx.paidAt ? <span className="block text-[0.72rem] text-muted">Paid {formatDateTime(tx.paidAt)}</span> : null}
                      </td>
                      <td className={`${TD_CLASS} whitespace-nowrap`}>
                        <span className="block font-medium text-ink">{formatMoney(tx.amountMinor, tx.currency)}</span>
                        {tx.discountCode ? (
                          <span className="block text-[0.72rem] text-muted">
                            {tx.discountCode}
                            {tx.discountAmountMinor > 0 ? ` · −${formatMoney(tx.discountAmountMinor, tx.currency)}` : ""}
                          </span>
                        ) : null}
                      </td>
                      <td className={TD_CLASS}>
                        <Badge tone={statusTone(tx.status)}>{prettyStatus(tx.status)}</Badge>
                        {note ? <span className="mt-1 block max-w-[180px] truncate text-[0.7rem] text-muted" title={note}>{note}</span> : null}
                      </td>
                      {canManage ? (
                        <td className={TD_CLASS}>
                          <div className="flex flex-wrap items-start gap-2">
                            {tx.status === "success" ? (
                              <ConfirmAction
                                run={refundPayment.bind(null, { reference: tx.reference })}
                                confirm={`Refund ${formatMoney(tx.amountMinor, tx.currency)} for ${tx.reference} through Paystack? The transaction is only marked refunded when Paystack accepts it, and a matching active plan window is paused.`}
                                tone="danger"
                                pendingLabel="Refunding…"
                              >
                                Refund
                              </ConfirmAction>
                            ) : null}
                            {["pending", "failed", "abandoned"].includes(tx.status) ? (
                              <ConfirmAction
                                run={reconcilePayment.bind(null, { reference: tx.reference })}
                                tone="line"
                                pendingLabel="Checking…"
                              >
                                Recheck
                              </ConfirmAction>
                            ) : null}
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </TableWrap>
            {summary.total > rows.length ? (
              <p className="mt-3 text-[0.76rem] text-muted">
                Showing the {rows.length} most recent matching payments. Narrow the filters or export the CSV for the full list.
              </p>
            ) : null}
          </>
        )}
      </Card>
    </div>
  );
}

function ListFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-16 w-72 animate-pulse rounded-2xl bg-cream" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-[1.3rem] bg-cream" />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-[1.4rem] bg-cream" />
    </div>
  );
}
