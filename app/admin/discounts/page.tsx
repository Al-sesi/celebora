import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, Empty, PageHead, TD_CLASS, TH_CLASS, TableWrap, type Tone } from "@/components/admin/AdminKit";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { requireAdminPage } from "@/lib/admin";
import { listAdminDiscounts, type AdminDiscountRow } from "@/lib/admin-data";
import { can } from "@/lib/admin-permissions";
import { deleteDiscount, setDiscountActive } from "@/lib/actions/admin-discounts";
import { formatMoney } from "@/lib/currencies";
import { formatDateTime } from "@/lib/format";
import { getPlatformSettings, listPackages } from "@/lib/packages-server";

export const metadata: Metadata = { title: "Discounts" };

export default function AdminDiscountsPage() {
  return (
    <Suspense fallback={<ListFallback />}>
      <DiscountsContent />
    </Suspense>
  );
}

function discountState(row: AdminDiscountRow, uses: number, nowMs: number): { label: string; tone: Tone } {
  if (!row.active) return { label: "Inactive", tone: "neutral" };
  if (row.startsAt && new Date(row.startsAt).getTime() > nowMs) return { label: "Scheduled", tone: "info" };
  if (row.expiresAt && new Date(row.expiresAt).getTime() <= nowMs) return { label: "Expired", tone: "danger" };
  if (row.maxUses !== null && uses >= row.maxUses) return { label: "Used up", tone: "warning" };
  return { label: "Active", tone: "success" };
}

function formatValue(row: AdminDiscountRow, defaultCurrency: string): string {
  return row.type === "percent" ? `${row.value}% off` : `${formatMoney(row.value, defaultCurrency)} off`;
}

async function DiscountsContent() {
  await connection();
  const session = await requireAdminPage("discounts.view");
  const [rows, packages, settings] = await Promise.all([listAdminDiscounts(), listPackages(), getPlatformSettings()]);
  const packageNames = new Map(packages.map((p) => [p.slug, p.name]));
  const canManage = can(session.role, "discounts.manage");
  // eslint-disable-next-line react-hooks/purity
  const nowMs = Date.now();

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Discounts"
        description="Promo codes validated on the server before Paystack checkout starts."
        actions={
          canManage ? (
            <Link
              href="/admin/discounts/new"
              className="inline-flex items-center justify-center rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-5 py-2.5 text-[0.82rem] font-semibold text-ink shadow-[var(--shadow-gold)] transition hover:brightness-[1.04]"
            >
              New discount
            </Link>
          ) : null
        }
      />

      <Card>
        {rows.length === 0 ? (
          <Empty>No discount codes yet.</Empty>
        ) : (
          <TableWrap>
            <thead>
              <tr className="border-b border-line">
                <th className={TH_CLASS}>Code</th>
                <th className={TH_CLASS}>Discount</th>
                <th className={TH_CLASS}>Applies to</th>
                <th className={TH_CLASS}>Window</th>
                <th className={TH_CLASS}>Uses</th>
                <th className={TH_CLASS}>Status</th>
                {canManage ? <th className={TH_CLASS}>Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const uses = Math.max(row.uses, row.confirmedUses);
                const state = discountState(row, uses, nowMs);
                return (
                  <tr key={row.id} className="border-b border-line/70 last:border-0">
                    <td className={TD_CLASS}>
                      <span className="block font-mono text-[0.82rem] font-semibold text-ink">{row.code}</span>
                      {row.description ? <span className="block max-w-[200px] text-[0.74rem] text-muted">{row.description}</span> : null}
                    </td>
                    <td className={`${TD_CLASS} whitespace-nowrap font-medium`}>{formatValue(row, settings.defaultCurrency)}</td>
                    <td className={TD_CLASS}>
                      {row.packageSlugs.length === 0
                        ? "All packages"
                        : row.packageSlugs.map((slug) => packageNames.get(slug) ?? slug).join(", ")}
                    </td>
                    <td className={`${TD_CLASS} text-[0.78rem] text-muted`}>
                      <span className="block">{row.startsAt ? `From ${formatDateTime(row.startsAt)}` : "Starts immediately"}</span>
                      <span className="block">{row.expiresAt ? `Until ${formatDateTime(row.expiresAt)}` : "No expiry"}</span>
                    </td>
                    <td className={`${TD_CLASS} whitespace-nowrap`}>
                      {uses}
                      {row.maxUses !== null ? ` / ${row.maxUses}` : ""}
                    </td>
                    <td className={TD_CLASS}>
                      <Badge tone={state.tone}>{state.label}</Badge>
                    </td>
                    {canManage ? (
                      <td className={TD_CLASS}>
                        <div className="flex flex-wrap items-start gap-2">
                          <Link
                            href={`/admin/discounts/${row.id}`}
                            className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[0.78rem] font-medium text-ink transition hover:border-ink"
                          >
                            Edit
                          </Link>
                          <ConfirmAction
                            run={setDiscountActive.bind(null, { id: row.id, active: !row.active })}
                            tone="line"
                          >
                            {row.active ? "Deactivate" : "Activate"}
                          </ConfirmAction>
                          <ConfirmAction
                            run={deleteDiscount.bind(null, { id: row.id })}
                            confirm={`Delete discount code ${row.code}? Transactions that already used it keep their discount amount.`}
                            tone="danger"
                          >
                            Delete
                          </ConfirmAction>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                );
              })}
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
      <div className="h-16 w-56 animate-pulse rounded-2xl bg-cream" />
      <div className="h-80 animate-pulse rounded-[1.4rem] bg-cream" />
    </div>
  );
}
