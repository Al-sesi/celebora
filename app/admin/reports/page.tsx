import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, Empty, PageHead, TD_CLASS, TH_CLASS, TableWrap, prettyStatus, statusTone } from "@/components/admin/AdminKit";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { requireAdminPage } from "@/lib/admin";
import { listAdminReports } from "@/lib/admin-data";
import { can } from "@/lib/admin-permissions";
import { adminResolveReport } from "@/lib/actions/admin-websites";
import { formatDateTime, truncate } from "@/lib/format";

export const metadata: Metadata = { title: "Reports" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const STATUS_FILTERS = ["open", "resolved", "dismissed"] as const;

export default function AdminReportsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<ListFallback />}>
      <ReportsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ReportsContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const session = await requireAdminPage("reports.view");
  const sp = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const statusRaw = String(first(sp.status) ?? "open");
  const statusFilter = (STATUS_FILTERS as readonly string[]).includes(statusRaw) ? statusRaw : "open";

  const reports = await listAdminReports();
  const counts = {
    open: reports.filter((r) => r.status === "open").length,
    resolved: reports.filter((r) => r.status === "resolved").length,
    dismissed: reports.filter((r) => r.status === "dismissed").length,
  };
  const filtered = reports.filter((r) => r.status === statusFilter);
  const canManage = can(session.role, "reports.manage");

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Reports"
        description="Visitor reports about published websites. Resolving with unpublish takes the site offline immediately."
      />

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((status) => (
          <Link
            key={status}
            href={`/admin/reports?status=${status}`}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[0.8rem] font-medium transition ${
              statusFilter === status
                ? "border-ink bg-ink text-ivory"
                : "border-line bg-white text-charcoal hover:border-ink"
            }`}
          >
            {prettyStatus(status)}
            <span className={`rounded-full px-2 py-0.5 text-[0.68rem] ${statusFilter === status ? "bg-white/15 text-ivory" : "bg-cream text-charcoal"}`}>
              {counts[status]}
            </span>
          </Link>
        ))}
      </div>

      <Card>
        {filtered.length === 0 ? (
          <Empty>No {statusFilter} reports.</Empty>
        ) : (
          <TableWrap>
            <thead>
              <tr className="border-b border-line">
                <th className={TH_CLASS}>Website</th>
                <th className={TH_CLASS}>Reason</th>
                <th className={TH_CLASS}>Reporter</th>
                <th className={TH_CLASS}>Received</th>
                <th className={TH_CLASS}>Status</th>
                {statusFilter === "open" && canManage ? <th className={TH_CLASS}>Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {filtered.map((report) => (
                <tr key={report.id} className="border-b border-line/70 last:border-0">
                  <td className={TD_CLASS}>
                    <span className="block font-medium text-ink">{report.projectTitle}</span>
                    <span className="block text-[0.74rem] text-muted">
                      {report.projectSlug ? `/w/${report.projectSlug}` : "No public link"}
                      {report.ownerName ? ` · ${report.ownerName}` : ""}
                    </span>
                  </td>
                  <td className={TD_CLASS}>
                    <span className="block font-medium text-ink">{report.reason}</span>
                    {report.detail ? <span className="mt-0.5 block max-w-[280px] text-[0.78rem] text-muted">{truncate(report.detail, 200)}</span> : null}
                  </td>
                  <td className={`${TD_CLASS} text-[0.8rem]`}>{report.reporterEmail || "Anonymous"}</td>
                  <td className={`${TD_CLASS} whitespace-nowrap text-[0.8rem] text-muted`}>{formatDateTime(report.createdAt)}</td>
                  <td className={TD_CLASS}>
                    <Badge tone={statusTone(report.status)}>{prettyStatus(report.status)}</Badge>
                  </td>
                  {statusFilter === "open" && canManage ? (
                    <td className={TD_CLASS}>
                      <div className="flex flex-wrap items-start gap-2">
                        {report.projectPublished ? (
                          <ConfirmAction
                            run={adminResolveReport.bind(null, { reportId: report.id, action: "resolved" as const, unpublish: true })}
                            confirm={`Resolve this report and unpublish "${report.projectTitle}"? The public link will stop working.`}
                            tone="danger"
                          >
                            Resolve &amp; unpublish
                          </ConfirmAction>
                        ) : null}
                        <ConfirmAction
                          run={adminResolveReport.bind(null, { reportId: report.id, action: "resolved" as const })}
                          confirm="Mark this report as resolved without changing the website?"
                          tone="ink"
                        >
                          Resolve
                        </ConfirmAction>
                        <ConfirmAction
                          run={adminResolveReport.bind(null, { reportId: report.id, action: "dismissed" as const })}
                          confirm="Dismiss this report? No action will be taken."
                          tone="line"
                        >
                          Dismiss
                        </ConfirmAction>
                      </div>
                    </td>
                  ) : null}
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
      <div className="h-16 w-56 animate-pulse rounded-2xl bg-cream" />
      <div className="h-10 w-72 animate-pulse rounded-full bg-cream" />
      <div className="h-80 animate-pulse rounded-[1.4rem] bg-cream" />
    </div>
  );
}
