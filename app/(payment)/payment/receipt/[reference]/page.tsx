import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Icon } from "@/components/ui/Icon";
import { PrintButton } from "@/components/payment/PrintButton";
import { getAdminAccess } from "@/lib/admin";
import { channelLabel } from "@/lib/billing";
import { formatMoney } from "@/lib/currencies";
import { STATUS_LABELS } from "@/lib/packages";
import { getPlatformSettings } from "@/lib/packages-server";
import { getTransactionByReference } from "@/lib/payments-server";
import { getOwnerSession } from "@/lib/projects-server";

export const metadata: Metadata = { title: "Payment receipt" };

type Params = Promise<{ reference: string }>;

export default function ReceiptPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<ReceiptShell><div className="h-[520px] animate-pulse rounded-[1.5rem] bg-cream" /></ReceiptShell>}>
      <ReceiptContent params={params} />
    </Suspense>
  );
}

function ReceiptShell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-[820px] px-4 py-10 sm:px-6 lg:py-14 print:max-w-none print:p-0">{children}</div>;
}

async function ReceiptContent({ params }: { params: Params }) {
  await connection();
  const { reference } = await params;
  const session = await getOwnerSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(`/payment/receipt/${reference}`)}`);

  const txn = await getTransactionByReference(reference);
  if (!txn) notFound();

  let privileged = txn.user_id === session.profile.id;
  if (!privileged) {
    const access = await getAdminAccess("payments.view");
    privileged = access.ok;
  }
  if (!privileged) notFound();

  const settings = await getPlatformSettings();
  const isReceipt = txn.status === "success" || txn.status === "refunded";
  const subtotalMinor = txn.amount_minor + txn.discount_amount_minor;
  const discountLabel = [
    txn.promotion_discount_minor > 0 ? txn.promotion_name || "Promotion" : "",
    txn.discount_code ? `code ${txn.discount_code}` : "",
  ]
    .filter(Boolean)
    .join(" + ");
  const issued = txn.paid_at || txn.verified_at || txn.created_at;
  const dateLabel = new Date(issued).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const timeLabel = new Date(issued).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

  return (
    <ReceiptShell>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/dashboard/billing" className="inline-flex items-center gap-1.5 text-[0.82rem] text-muted transition hover:text-ink">
          <Icon name="arrow-left" size={14} />
          Back to plan &amp; billing
        </Link>
        {isReceipt ? <PrintButton /> : null}
      </div>

      <article className="overflow-hidden rounded-[1.75rem] border border-line bg-white shadow-[var(--shadow-card)] print:rounded-none print:border-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line px-7 py-7 sm:px-9">
          <div>
            <p className="eyebrow text-gold-deep">{settings.platformName}</p>
            <h1 className="mt-2 font-display text-[2rem] leading-tight text-ink">
              {isReceipt ? (txn.status === "refunded" ? "Refund receipt" : "Payment receipt") : "Payment record"}
            </h1>
            <p className="mt-1 text-[0.85rem] text-muted">Receipt number: {txn.reference}</p>
          </div>
          <div className="text-left text-[0.8rem] leading-relaxed text-muted sm:text-right">
            {settings.contactEmail ? <p>{settings.contactEmail}</p> : null}
            {settings.contactPhone ? <p>{settings.contactPhone}</p> : null}
            {settings.contactLocation ? <p>{settings.contactLocation}</p> : null}
          </div>
        </header>

        {!isReceipt ? (
          <div className="border-b border-line bg-cream/60 px-7 py-4 text-[0.85rem] text-charcoal sm:px-9">
            This payment is marked <strong>{STATUS_LABELS[txn.status]}</strong> and is not a valid receipt.
          </div>
        ) : null}

        <section className="grid gap-6 px-7 py-7 sm:grid-cols-2 sm:px-9">
          <div>
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted">Billed to</p>
            <p className="mt-2 text-[0.95rem] font-medium text-ink">{session.profile.full_name || "Customer"}</p>
            <p className="text-[0.85rem] text-muted">{txn.customer_email || session.user.email}</p>
          </div>
          <div className="sm:text-right">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted">Issued</p>
            <p className="mt-2 text-[0.95rem] font-medium text-ink">
              {dateLabel} · {timeLabel}
            </p>
            <p className="text-[0.85rem] text-muted">Status: {STATUS_LABELS[txn.status]}</p>
          </div>
        </section>

        <section className="px-7 pb-2 sm:px-9">
          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="w-full text-left text-[0.86rem]">
              <thead className="bg-cream/70 text-[0.68rem] uppercase tracking-[0.14em] text-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Description</th>
                  <th className="px-4 py-3 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <tr>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-ink">{txn.package_name} package</p>
                    <p className="text-[0.78rem] text-muted">Celebration website package · one-time payment</p>
                  </td>
                  <td className="px-4 py-3.5 text-right font-medium text-ink">{formatMoney(subtotalMinor, txn.currency)}</td>
                </tr>
                {txn.discount_amount_minor > 0 ? (
                  <tr>
                    <td className="px-4 py-3.5 text-muted">Discount{discountLabel ? ` (${discountLabel})` : ""}</td>
                    <td className="px-4 py-3.5 text-right text-muted">−{formatMoney(txn.discount_amount_minor, txn.currency)}</td>
                  </tr>
                ) : null}
                <tr className="bg-cream/40">
                  <td className="px-4 py-4 text-[0.95rem] font-semibold text-ink">Total paid</td>
                  <td className="px-4 py-4 text-right text-[1.05rem] font-semibold text-ink">{formatMoney(txn.amount_minor, txn.currency)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid gap-4 px-7 py-7 text-[0.82rem] sm:grid-cols-3 sm:px-9">
          <div>
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted">Payment method</p>
            <p className="mt-1.5 text-ink">{channelLabel(txn.channel)}</p>
          </div>
          <div>
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted">Payment reference</p>
            <p className="mt-1.5 break-all text-ink">{txn.reference}</p>
          </div>
          <div>
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted">Currency</p>
            <p className="mt-1.5 text-ink">{txn.currency}</p>
          </div>
        </section>

        <footer className="border-t border-line bg-cream/40 px-7 py-5 text-[0.76rem] leading-relaxed text-muted sm:px-9">
          Payments on {settings.platformName} are processed securely by Paystack. {settings.platformName} never stores your card details.
          {txn.status === "refunded" ? " This payment has been refunded." : ""}
        </footer>
      </article>

      {!isReceipt ? (
        <p className="mt-5 text-center text-[0.82rem] text-muted print:hidden">
          Only successful payments have a downloadable receipt.{" "}
          <Link href="/dashboard/billing" className="font-medium text-ink underline underline-offset-4">
            Return to billing
          </Link>
        </p>
      ) : null}
    </ReceiptShell>
  );
}
