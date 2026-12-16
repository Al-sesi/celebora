import { NextResponse } from "next/server";
import { auditAs, getAdminAccess } from "@/lib/admin";
import { listAdminTransactions, parseTransactionFilters } from "@/lib/admin-data";
import { minorToMajor } from "@/lib/currencies";
import { csvEscape } from "@/lib/format";

export async function GET(request: Request) {
  const access = await getAdminAccess("payments.view");
  if (!access.ok) {
    return NextResponse.json(
      { ok: false, error: access.reason === "unauthenticated" ? "Sign in required." : "Not allowed." },
      { status: access.reason === "unauthenticated" ? 401 : 403 },
    );
  }

  const url = new URL(request.url);
  const filters = parseTransactionFilters({
    q: url.searchParams.get("q") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
    package: url.searchParams.get("package") ?? undefined,
    from: url.searchParams.get("from") ?? undefined,
    to: url.searchParams.get("to") ?? undefined,
  });

  const rows = await listAdminTransactions(filters, 500);
  const header = [
    "reference",
    "status",
    "created_at",
    "paid_at",
    "package_slug",
    "package_name",
    "amount",
    "amount_minor",
    "currency",
    "discount_code",
    "discount_amount_minor",
    "channel",
    "customer_email",
    "user_id",
    "project_id",
    "gateway_status",
  ];
  const lines = [header.join(",")];
  for (const tx of rows) {
    const gatewayStatus = typeof tx.gatewayResponse.status === "string" ? tx.gatewayResponse.status : "";
    lines.push(
      [
        tx.reference,
        tx.status,
        tx.createdAt,
        tx.paidAt ?? "",
        tx.packageSlug,
        tx.packageName,
        minorToMajor(tx.amountMinor, tx.currency).toFixed(2),
        String(tx.amountMinor),
        tx.currency,
        tx.discountCode ?? "",
        String(tx.discountAmountMinor),
        tx.channel ?? "",
        tx.customerEmail ?? "",
        tx.userId,
        tx.projectId ?? "",
        gatewayStatus,
      ]
        .map((value) => csvEscape(String(value)))
        .join(","),
    );
  }

  await auditAs(access.session, "payments.exported", "transactions", null, { filters, count: rows.length });

  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 13);
  return new NextResponse(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="celebora-payments-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
