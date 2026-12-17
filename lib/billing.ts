import { ABANDONED_AFTER_MS, type TransactionStatus } from "@/lib/packages";

export type TransactionRecord = {
  id: string;
  reference: string;
  user_id: string;
  project_id: string | null;
  package_id: string | null;
  package_slug: string;
  package_name: string;
  amount_minor: number;
  original_amount_minor: number;
  currency: string;
  status: TransactionStatus;
  channel: string | null;
  discount_id: string | null;
  discount_code: string | null;
  discount_amount_minor: number;
  promotion_id: string | null;
  promotion_name: string | null;
  promotion_discount_minor: number;
  customer_email: string | null;
  authorization_url: string | null;
  gateway_response: Record<string, unknown> | null;
  paid_at: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
};

export function rowToTransaction(row: Record<string, unknown>): TransactionRecord {
  const status = String(row.status ?? "pending");
  const allowed: TransactionStatus[] = ["pending", "success", "failed", "abandoned", "refunded"];
  const amountMinor = Number(row.amount_minor ?? 0);
  const discountAmountMinor = Number(row.discount_amount_minor ?? 0);
  return {
    id: String(row.id ?? ""),
    reference: String(row.reference ?? ""),
    user_id: String(row.user_id ?? ""),
    project_id: (row.project_id as string | null) ?? null,
    package_id: (row.package_id as string | null) ?? null,
    package_slug: String(row.package_slug ?? ""),
    package_name: String(row.package_name ?? ""),
    amount_minor: amountMinor,
    original_amount_minor:
      row.original_amount_minor === null || row.original_amount_minor === undefined
        ? amountMinor + discountAmountMinor
        : Number(row.original_amount_minor ?? 0) || amountMinor + discountAmountMinor,
    currency: String(row.currency ?? "NGN"),
    status: allowed.includes(status as TransactionStatus) ? (status as TransactionStatus) : "pending",
    channel: (row.channel as string | null) ?? null,
    discount_id: (row.discount_id as string | null) ?? null,
    discount_code: (row.discount_code as string | null) ?? null,
    discount_amount_minor: discountAmountMinor,
    promotion_id: (row.promotion_id as string | null) ?? null,
    promotion_name: (row.promotion_name as string | null) ?? null,
    promotion_discount_minor: Number(row.promotion_discount_minor ?? 0),
    customer_email: (row.customer_email as string | null) ?? null,
    authorization_url: (row.authorization_url as string | null) ?? null,
    gateway_response:
      row.gateway_response && typeof row.gateway_response === "object"
        ? (row.gateway_response as Record<string, unknown>)
        : null,
    paid_at: (row.paid_at as string | null) ?? null,
    verified_at: (row.verified_at as string | null) ?? null,
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
  };
}

/** Effective status for display: a pending checkout older than 30 minutes reads as abandoned. */
export function effectiveTransactionStatus(txn: Pick<TransactionRecord, "status" | "created_at">, now: Date = new Date()): TransactionStatus {
  if (txn.status !== "pending") return txn.status;
  const created = new Date(txn.created_at).getTime();
  if (Number.isFinite(created) && now.getTime() - created > ABANDONED_AFTER_MS) return "abandoned";
  return "pending";
}

export const channelLabels: Record<string, string> = {
  card: "Card",
  bank: "Bank",
  ussd: "USSD",
  qr: "QR code",
  bank_transfer: "Bank transfer",
  mobile_money: "Mobile money",
  apple_pay: "Apple Pay",
  visa: "Visa",
  mastercard: "Mastercard",
  verve: "Verve",
  discount: "Discount code",
};

export function channelLabel(channel: string | null | undefined): string {
  if (!channel) return "—";
  return channelLabels[channel] ?? channel.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
