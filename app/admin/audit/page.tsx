import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, Empty, INPUT_CLASS, PageHead, Pagination, TD_CLASS, TH_CLASS, TableWrap } from "@/components/admin/AdminKit";
import { requireAdminPage } from "@/lib/admin";
import { cleanSearch, listAdminAudit } from "@/lib/admin-data";
import { formatDateTime, truncate } from "@/lib/format";

export const metadata: Metadata = { title: "Audit Log" };

type SearchParams = Promise<{ q?: string; page?: string }>;

export default function AdminAuditPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<AuditFallback />}>
      <AuditContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AuditContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  await requireAdminPage("audit.view");
  const sp = await searchParams;
  const q = cleanSearch(typeof sp.q === "string" ? sp.q : "");
  const rawPage = typeof sp.page === "string" ? Number.parseInt(sp.page, 10) : 1;
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const result = await listAdminAudit({ q, page, perPage: 40 });

  const hrefFor = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    params.set("page", String(p));
    return `/admin/audit?${params.toString()}`;
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Audit Log"
        description="Every administrative change — pricing, packages, discounts, roles, refunds, content moderation and settings."
      />

      <Card>
        <form method="get" className="flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search action, actor email or target type"
            className={`${INPUT_CLASS} max-w-sm flex-1`}
          />
          <button
            type="submit"
            className="rounded-full border border-transparent bg-ink px-4 py-2.5 text-[0.82rem] font-medium text-ivory transition hover:bg-charcoal"
          >
            Search
          </button>
          {q ? (
            <a href="/admin/audit" className="text-[0.8rem] text-muted underline-offset-2 hover:underline">
              Clear
            </a>
          ) : null}
          <span className="ml-auto text-[0.78rem] text-muted">
            {result.total} entr{result.total === 1 ? "y" : "ies"}
          </span>
        </form>
      </Card>

      <Card title="Activity" description="Newest first.">
        {result.rows.length === 0 ? (
          <Empty>{q ? "No audit entries match that search." : "No administrative actions have been recorded yet."}</Empty>
        ) : (
          <>
            <TableWrap>
              <thead>
                <tr className="border-b border-line">
                  <th className={TH_CLASS}>Time</th>
                  <th className={TH_CLASS}>Actor</th>
                  <th className={TH_CLASS}>Action</th>
                  <th className={TH_CLASS}>Target</th>
                  <th className={TH_CLASS}>Detail</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row) => {
                  const detail = Object.keys(row.detail ?? {}).length > 0 ? JSON.stringify(row.detail) : "";
                  return (
                    <tr key={row.id} className="border-b border-line/70 align-top last:border-0">
                      <td className={`${TD_CLASS} whitespace-nowrap text-[0.78rem] text-muted`}>{formatDateTime(row.createdAt)}</td>
                      <td className={TD_CLASS}>
                        <span className="block text-[0.84rem] text-ink">{row.actorEmail ?? "System"}</span>
                        {row.actorRole ? (
                          <span className="mt-0.5 block text-[0.72rem] text-muted">{row.actorRole.replace(/_/g, " ")}</span>
                        ) : null}
                      </td>
                      <td className={TD_CLASS}>
                        <Badge tone="gold">{row.action}</Badge>
                      </td>
                      <td className={TD_CLASS}>
                        <span className="block text-[0.82rem] text-charcoal">{row.targetType ?? "—"}</span>
                        {row.targetId ? (
                          <span className="mt-0.5 block max-w-[140px] truncate font-mono text-[0.68rem] text-muted" title={row.targetId}>
                            {row.targetId}
                          </span>
                        ) : null}
                      </td>
                      <td className={TD_CLASS}>
                        {detail ? (
                          <span className="block max-w-[360px] break-words font-mono text-[0.72rem] leading-relaxed text-muted" title={detail}>
                            {truncate(detail, 260)}
                          </span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </TableWrap>
            <Pagination page={result.page} pages={result.pages} hrefFor={hrefFor} />
          </>
        )}
      </Card>
    </div>
  );
}

function AuditFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-12 w-56 animate-pulse rounded-2xl bg-cream" />
      <div className="h-16 animate-pulse rounded-[1.4rem] bg-cream" />
      <div className="h-96 animate-pulse rounded-[1.4rem] bg-cream" />
    </div>
  );
}
