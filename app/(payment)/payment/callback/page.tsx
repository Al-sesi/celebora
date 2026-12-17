import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Icon } from "@/components/ui/Icon";
import { formatMoney } from "@/lib/currencies";
import { isValidPaystackReference } from "@/lib/paystack-signature";
import { getTransactionByReference, fulfillTransaction } from "@/lib/payments-server";
import { getOwnerSession } from "@/lib/projects-server";
import { STATUS_LABELS, type TransactionStatus } from "@/lib/packages";

export const metadata: Metadata = { title: "Payment confirmation" };

type SearchParams = Promise<{ reference?: string; trxref?: string }>;

export default function PaymentCallbackPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<CallbackShell><LoadingCard /></CallbackShell>}>
      <CallbackContent searchParams={searchParams} />
    </Suspense>
  );
}

function CallbackShell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-[720px] px-4 py-12 sm:px-6 lg:py-16">{children}</div>;
}

function LoadingCard() {
  return (
    <div className="rounded-[1.75rem] border border-line bg-white p-8 shadow-[var(--shadow-soft)]">
      <div className="h-12 w-12 animate-pulse rounded-full bg-cream" />
      <div className="mt-5 h-7 w-56 animate-pulse rounded-full bg-cream" />
      <div className="mt-3 h-4 w-full animate-pulse rounded-full bg-cream" />
      <div className="mt-2 h-4 w-2/3 animate-pulse rounded-full bg-cream" />
      <p className="mt-6 text-[0.85rem] text-muted">Confirming your payment with Paystack…</p>
    </div>
  );
}

async function CallbackContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const sp = await searchParams;
  const reference = String(sp.reference || sp.trxref || "").trim();

  const session = await getOwnerSession();
  if (!session) {
    const next = reference ? `/payment/callback?reference=${encodeURIComponent(reference)}` : "/payment/callback";
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  if (!reference) {
    return (
      <CallbackShell>
        <StatusCard
          tone="warn"
          title="No payment reference"
          body="This page is opened automatically after a Paystack checkout. If you were returning from a payment, check your billing page for its status."
        />
      </CallbackShell>
    );
  }

  if (!isValidPaystackReference(reference)) {
    return (
      <CallbackShell>
        <StatusCard tone="warn" title="Unrecognised reference" body="That payment reference does not look right. Check your billing page for your payment history." />
      </CallbackShell>
    );
  }

  let txn = await getTransactionByReference(reference);
  if (!txn || txn.user_id !== session.profile.id) {
    return (
      <CallbackShell>
        <StatusCard
          tone="warn"
          title="Payment not found"
          body="We could not find a payment with that reference on your account. If you were charged, contact support with your Paystack reference."
        />
      </CallbackShell>
    );
  }

  let verifyNote = "";
  if (txn.status === "pending" || txn.status === "failed" || txn.status === "abandoned") {
    const result = await fulfillTransaction(reference, { expectedUserId: session.profile.id });
    const refreshed = await getTransactionByReference(reference);
    if (refreshed) txn = refreshed;
    if (!result.ok) verifyNote = result.error;
  }

  const status: TransactionStatus = txn.status;
  const amount = formatMoney(txn.amount_minor, txn.currency);

  if (status === "success") {
    // A payment tied to a draft returns straight to the publish step.
    if (txn.project_id) {
      redirect(`/dashboard/websites/${txn.project_id}?publish=1&paid=1&autopublish=1`);
    }
    return (
      <CallbackShell>
        <div className="overflow-hidden rounded-[1.75rem] border border-line bg-white shadow-[var(--shadow-card)]">
          <div className="border-b border-line bg-[linear-gradient(120deg,#fbf4e4,#fffdf8)] px-7 py-7 sm:px-9">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-ink text-gold-soft">
              <Icon name="check" size={22} />
            </span>
            <p className="mt-5 eyebrow text-gold-deep">Payment verified</p>
            <h1 className="mt-2 font-display text-[2rem] leading-tight text-ink sm:text-[2.3rem]">You&rsquo;re all set.</h1>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-muted">
              Paystack confirmed your payment of <span className="font-semibold text-ink">{amount}</span> and your{" "}
              <span className="font-semibold text-ink">{txn.package_name}</span> package is now active.
            </p>
          </div>
          <div className="px-7 py-6 sm:px-9">
            <dl className="grid gap-3 text-[0.86rem] sm:grid-cols-2">
              <div>
                <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted">Reference</dt>
                <dd className="mt-1 break-all font-medium text-ink">{txn.reference}</dd>
              </div>
              <div>
                <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted">Package</dt>
                <dd className="mt-1 font-medium text-ink">{txn.package_name}</dd>
              </div>
              <div>
                <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted">Amount</dt>
                <dd className="mt-1 font-medium text-ink">{amount}</dd>
              </div>
              <div>
                <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted">Date</dt>
                <dd className="mt-1 font-medium text-ink">
                  {new Date(txn.paid_at || txn.verified_at || txn.created_at).toLocaleString("en-GB", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </dd>
              </div>
            </dl>
            <div className="mt-7 flex flex-wrap gap-2.5">
              {txn.project_id ? (
                <Link
                  href={`/dashboard/websites/${txn.project_id}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-[0.82rem] font-semibold text-ivory transition hover:bg-charcoal"
                >
                  Continue to your website
                  <Icon name="arrow-right" size={14} />
                </Link>
              ) : (
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-[0.82rem] font-semibold text-ivory transition hover:bg-charcoal"
                >
                  Go to your dashboard
                  <Icon name="arrow-right" size={14} />
                </Link>
              )}
              <Link
                href="/dashboard/billing"
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-5 py-2.5 text-[0.82rem] font-medium text-ink transition hover:border-ink"
              >
                View plan &amp; billing
              </Link>
              <Link
                href={`/payment/receipt/${encodeURIComponent(txn.reference)}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-5 py-2.5 text-[0.82rem] font-medium text-ink transition hover:border-ink"
              >
                <Icon name="file" size={14} />
                Receipt
              </Link>
            </div>
          </div>
        </div>
      </CallbackShell>
    );
  }

  if (status === "pending") {
    return (
      <CallbackShell>
        <StatusCard
          tone="warn"
          title="Payment still pending"
          body={verifyNote || "Paystack has not confirmed this payment yet. We never activate a package before confirmation — this page will update once Paystack confirms, and you can also refresh it shortly."}
          reference={txn.reference}
          extra={
            <>
              {txn.project_id ? (
                <Link
                  href={`/dashboard/websites/${txn.project_id}?publish=1`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-5 py-2.5 text-[0.82rem] font-medium text-ink transition hover:border-ink"
                >
                  <Icon name="arrow-left" size={14} />
                  Back to your saved draft
                </Link>
              ) : null}
              <a
                href={`/payment/callback?reference=${encodeURIComponent(txn.reference)}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-[0.82rem] font-semibold text-ivory transition hover:bg-charcoal"
              >
                <Icon name="refresh" size={14} />
                Check again
              </a>
            </>
          }
        />
      </CallbackShell>
    );
  }

  if (status === "refunded") {
    return (
      <CallbackShell>
        <StatusCard tone="warn" title="This payment was refunded" body="The package from this payment is no longer active. You can choose a new package any time from billing." reference={txn.reference} />
      </CallbackShell>
    );
  }

  const failedReason =
    (txn.gateway_response && typeof txn.gateway_response.failed_reason === "string" && txn.gateway_response.failed_reason) ||
    verifyNote ||
    "The payment was not completed.";
  const label = STATUS_LABELS[status] ?? "Not completed";
  return (
    <CallbackShell>
      <StatusCard
        tone="bad"
        title={status === "abandoned" ? "Checkout not completed" : "Payment not completed"}
        body={`${failedReason} No package was activated. You can try again whenever you are ready.`}
        reference={txn.reference}
        label={label}
        extra={
          <>
            {txn.project_id ? (
              <Link
                href={`/dashboard/websites/${txn.project_id}?publish=1`}
                className="inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-[0.82rem] font-semibold text-ivory transition hover:bg-charcoal"
              >
                <Icon name="arrow-left" size={14} />
                Back to your saved draft
              </Link>
            ) : (
              <Link
                href="/dashboard/billing"
                className="inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-[0.82rem] font-semibold text-ivory transition hover:bg-charcoal"
              >
                Try again
              </Link>
            )}
            {txn.project_id ? (
              <Link
                href="/dashboard/billing"
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-5 py-2.5 text-[0.82rem] font-medium text-ink transition hover:border-ink"
              >
                Try again
              </Link>
            ) : null}
          </>
        }
      />
    </CallbackShell>
  );
}

function StatusCard({
  tone,
  title,
  body,
  reference,
  label,
  extra,
}: {
  tone: "warn" | "bad";
  title: string;
  body: string;
  reference?: string;
  label?: string;
  extra?: React.ReactNode;
}) {
  return (
    <div className="rounded-[1.75rem] border border-line bg-white p-7 shadow-[var(--shadow-soft)] sm:p-9">
      <span
        className={`grid h-12 w-12 place-items-center rounded-full ${
          tone === "bad" ? "bg-red-50 text-red-700" : "bg-cream text-gold-deep"
        }`}
      >
        <Icon name={tone === "bad" ? "alert" : "clock"} size={22} />
      </span>
      <h1 className="mt-5 font-display text-[1.8rem] leading-tight text-ink">{title}</h1>
      <p className="mt-2 text-[0.92rem] leading-relaxed text-muted">{body}</p>
      {reference ? (
        <p className="mt-4 text-[0.8rem] text-muted">
          Reference: <span className="font-medium text-ink">{reference}</span>
          {label ? ` · ${label}` : ""}
        </p>
      ) : null}
      <div className="mt-6 flex flex-wrap gap-2.5">
        {extra}
        <Link
          href="/dashboard/billing"
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-5 py-2.5 text-[0.82rem] font-medium text-ink transition hover:border-ink"
        >
          Plan &amp; billing
        </Link>
      </div>
    </div>
  );
}
