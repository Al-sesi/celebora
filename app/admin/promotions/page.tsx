import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, Empty, PageHead, TD_CLASS, TH_CLASS, TableWrap, type Tone } from "@/components/admin/AdminKit";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { requireAdminPage } from "@/lib/admin";
import { listAdminPromotions } from "@/lib/admin-data";
import { can } from "@/lib/admin-permissions";
import { deletePromotion, setPromotionActive } from "@/lib/actions/admin-promotions";
import { formatMoney } from "@/lib/currencies";
import { formatDateTime } from "@/lib/format";
import { listPackages } from "@/lib/packages-server";
import { PROMOTION_STATUS_LABELS, promotionStatus, type PromotionStatus } from "@/lib/promotions";

export const metadata: Metadata = { title: "Promotions" };

const STATUS_TONES: Record<PromotionStatus, Tone> = {
  draft: "neutral",
  scheduled: "info",
  active: "success",
  expired: "danger",
  paused: "warning",
};

export default function AdminPromotionsPage() {
  return (
    <Suspense fallback={<ListFallback />}>
      <PromotionsContent />
    </Suspense>
  );
}

async function PromotionsContent() {
  await connection();
  const session = await requireAdminPage("promotions.view");
  const [rows, packages] = await Promise.all([listAdminPromotions(), listPackages()]);
  const packageNames = new Map(packages.map((p) => [p.slug, p.name]));
  const canManage = can(session.role, "promotions.manage");
  const now = new Date();

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Promotions"
        description="Limited-time discounted pricing for selected plans. A promotion stays hidden until you activate it, and normal prices return the moment it expires or is paused."
        actions={
          canManage ? (
            <Link
              href="/admin/promotions/new"
              className="inline-flex items-center justify-center rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-5 py-2.5 text-[0.82rem] font-semibold text-ink shadow-[var(--shadow-gold)] transition hover:brightness-[1.04]"
            >
              New promotion
            </Link>
          ) : null
        }
      />

      <Card>
        {rows.length === 0 ? (
          <Empty>No promotions yet. Normal package prices are showing on the site.</Empty>
        ) : (
          <TableWrap>
            <thead>
              <tr className="border-b border-line">
                <th className={TH_CLASS}>Promotion</th>
                <th className={TH_CLASS}>Plans &amp; pricing</th>
                <th className={TH_CLASS}>Window</th>
                <th className={TH_CLASS}>Status</th>
                {canManage ? <th className={TH_CLASS}>Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const status = promotionStatus(
                  { active: row.active, activatedAt: row.activatedAt, startsAt: row.startsAt, expiresAt: row.expiresAt },
                  now,
                );
                return (
                  <tr key={row.id} className="border-b border-line/70 last:border-0">
                    <td className={TD_CLASS}>
                      <span className="block text-[0.88rem] font-semibold text-ink">{row.name}</span>
                      <span className="block max-w-[220px] text-[0.74rem] text-muted">&ldquo;{row.message}&rdquo;</span>
                      {row.description ? <span className="block max-w-[220px] text-[0.72rem] text-muted">{row.description}</span> : null}
                    </td>
                    <td className={TD_CLASS}>
                      {row.items.length === 0 ? (
                        <span className="text-[0.78rem] text-muted">No plans selected</span>
                      ) : (
                        <ul className="flex flex-col gap-1">
                          {row.items.map((item) => (
                            <li key={item.packageSlug} className="whitespace-nowrap text-[0.78rem]">
                              <span className="font-medium text-ink">{packageNames.get(item.packageSlug) ?? item.packageSlug}</span>{" "}
                              <span className="text-muted line-through">{formatMoney(item.originalMinor, item.currency)}</span>{" "}
                              <span className="text-charcoal">→</span>{" "}
                              <span className="font-semibold text-ink">{formatMoney(item.discountedMinor, item.currency)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="px-3 py-3 align-middle text-[0.78rem] text-muted">
                      <span className="block">{row.startsAt ? `From ${formatDateTime(row.startsAt)}` : "Starts on activation"}</span>
                      <span className="block">{row.expiresAt ? `Until ${formatDateTime(row.expiresAt)}` : "No expiry"}</span>
                    </td>
                    <td className={TD_CLASS}>
                      <Badge tone={STATUS_TONES[status]}>{PROMOTION_STATUS_LABELS[status]}</Badge>
                    </td>
                    {canManage ? (
                      <td className={TD_CLASS}>
                        <div className="flex flex-wrap items-start gap-2">
                          <Link
                            href={`/admin/promotions/${row.id}`}
                            className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[0.78rem] font-medium text-ink transition hover:border-ink"
                          >
                            Edit
                          </Link>
                          <Link
                            href={`/admin/promotions/${row.id}#preview`}
                            className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[0.78rem] font-medium text-ink transition hover:border-ink"
                          >
                            Preview
                          </Link>
                          {status !== "expired" ? (
                            <ConfirmAction
                              run={setPromotionActive.bind(null, { id: row.id, active: !row.active })}
                              confirm={row.active ? `Pause "${row.name}"? Normal prices return on the site immediately.` : undefined}
                              tone="line"
                            >
                              {row.active ? "Pause" : "Activate"}
                            </ConfirmAction>
                          ) : null}
                          <ConfirmAction
                            run={deletePromotion.bind(null, { id: row.id })}
                            confirm={`Delete promotion "${row.name}"? Customers will see normal prices. Past payments keep their promotion details.`}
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
