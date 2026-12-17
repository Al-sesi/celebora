import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, Empty, PageHead, StatCard, TD_CLASS, TH_CLASS, TableWrap } from "@/components/admin/AdminKit";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { requireAdminPage } from "@/lib/admin";
import { getAdminStorageOverview, listPendingGuestMedia } from "@/lib/admin-data";
import { can } from "@/lib/admin-permissions";
import { moderateMedia } from "@/lib/actions/admin-storage";
import { formatBytes, formatDateTime } from "@/lib/format";
import { formatStorageAllowance } from "@/lib/packages";
import { signStoragePaths } from "@/lib/public-site";

export const metadata: Metadata = { title: "Storage & Media" };

export default function AdminStoragePage() {
  return (
    <Suspense fallback={<ListFallback />}>
      <StorageContent />
    </Suspense>
  );
}

async function StorageContent() {
  await connection();
  const session = await requireAdminPage("storage.view");
  const [overview, pending] = await Promise.all([getAdminStorageOverview(), listPendingGuestMedia()]);
  const canManage = can(session.role, "storage.manage");

  const previewPaths: string[] = [];
  for (const item of pending) {
    if (item.kind === "image") previewPaths.push(item.thumbPath ?? item.storagePath);
  }
  const signed = previewPaths.length > 0 ? await signStoragePaths(Array.from(new Set(previewPaths))) : {};

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Storage & Media"
        description="Platform-wide storage usage, accounts approaching their package limit, and guest upload moderation."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total storage used" value={formatBytes(overview.totalBytes)} hint={`${overview.totalFiles} stored file${overview.totalFiles === 1 ? "" : "s"}`} />
        <StatCard
          label="Media mix"
          value={formatBytes(overview.imageBytes)}
          hint={`Photos ${formatBytes(overview.imageBytes)} · Videos ${formatBytes(overview.videoBytes)}`}
        />
        <StatCard
          label="Near or over limit"
          value={overview.nearing.length + overview.overLimit.length}
          tone={overview.overLimit.length > 0 ? "danger" : overview.nearing.length > 0 ? "warning" : "neutral"}
          hint={`${overview.nearing.length} at 80%+ · ${overview.overLimit.length} at 100%+`}
        />
        <StatCard
          label="Guest uploads pending"
          value={overview.guestPendingCount}
          tone={overview.guestPendingCount > 0 ? "warning" : "neutral"}
          hint="Waiting for moderator review"
        />
      </div>

      <Card title="Guest upload moderation" description="Pending guest contributions across every website.">
        {pending.length === 0 ? (
          <Empty>No guest uploads are waiting for review.</Empty>
        ) : (
          <TableWrap>
            <thead>
              <tr className="border-b border-line">
                <th className={TH_CLASS}>Item</th>
                <th className={TH_CLASS}>Website</th>
                <th className={TH_CLASS}>Contributor</th>
                <th className={TH_CLASS}>Size</th>
                <th className={TH_CLASS}>Submitted</th>
                {canManage ? <th className={TH_CLASS}>Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {pending.map((item) => {
                const previewUrl = item.kind === "image" ? signed[item.thumbPath ?? item.storagePath] : undefined;
                return (
                  <tr key={item.id} className="border-b border-line/70 last:border-0">
                    <td className={TD_CLASS}>
                      <div className="flex items-center gap-3">
                        {previewUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={previewUrl} alt="" className="h-12 w-12 shrink-0 rounded-xl border border-line object-cover" />
                        ) : (
                          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-line bg-cream text-[0.64rem] font-semibold uppercase tracking-[0.1em] text-muted">
                            {item.kind === "video" ? "Video" : "Media"}
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block max-w-[200px] truncate text-[0.84rem] text-ink">{item.caption || `${item.kind === "video" ? "Video" : "Photo"} upload`}</span>
                          <span className="block font-mono text-[0.68rem] text-muted">{item.id.slice(0, 8)}</span>
                        </span>
                      </div>
                    </td>
                    <td className={TD_CLASS}>
                      <span className="block text-[0.84rem] text-ink">{item.projectTitle}</span>
                      {item.ownerId ? (
                        <Link href={`/admin/users/${item.ownerId}`} className="block text-[0.74rem] text-muted hover:text-gold-deep">
                          {item.ownerName || "View owner"}
                        </Link>
                      ) : null}
                    </td>
                    <td className={`${TD_CLASS} text-[0.82rem]`}>{item.contributorName || "Guest"}</td>
                    <td className={`${TD_CLASS} whitespace-nowrap text-[0.8rem] text-muted`}>{formatBytes(item.sizeBytes)}</td>
                    <td className={`${TD_CLASS} whitespace-nowrap text-[0.8rem] text-muted`}>{formatDateTime(item.createdAt)}</td>
                    {canManage ? (
                      <td className={TD_CLASS}>
                        <div className="flex flex-wrap items-start gap-2">
                          <ConfirmAction run={moderateMedia.bind(null, { mediaId: item.id, action: "approved" as const })} tone="ink">
                            Approve
                          </ConfirmAction>
                          <ConfirmAction run={moderateMedia.bind(null, { mediaId: item.id, action: "rejected" as const })} confirm="Reject this contribution? It will not appear on the website." tone="line">
                            Reject
                          </ConfirmAction>
                          <ConfirmAction
                            run={moderateMedia.bind(null, { mediaId: item.id, action: "delete" as const })}
                            confirm="Delete this upload permanently? The stored file is removed and cannot be recovered."
                            tone="danger"
                            pendingLabel="Deleting…"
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

      <Card title="Storage by account" description="Accounts with stored media, highest usage first. Limits come from each account's active package.">
        {overview.perUser.length === 0 ? (
          <Empty>No media has been uploaded yet.</Empty>
        ) : (
          <TableWrap>
            <thead>
              <tr className="border-b border-line">
                <th className={TH_CLASS}>Account</th>
                <th className={TH_CLASS}>Package</th>
                <th className={TH_CLASS}>Used</th>
                <th className={TH_CLASS}>Limit</th>
                <th className={TH_CLASS}>Usage</th>
                <th className={TH_CLASS}>Files</th>
              </tr>
            </thead>
            <tbody>
              {overview.perUser.slice(0, 150).map((row) => {
                const over = row.percent >= 100;
                const near = row.percent >= 80 && !over;
                return (
                  <tr key={row.userId} className="border-b border-line/70 last:border-0">
                    <td className={TD_CLASS}>
                      <Link href={`/admin/users/${row.userId}`} className="group block">
                        <span className="block text-[0.84rem] font-medium text-ink group-hover:text-gold-deep">{row.name || "Member"}</span>
                        <span className="block text-[0.74rem] text-muted">{row.email || row.userId}</span>
                      </Link>
                    </td>
                    <td className={TD_CLASS}>
                      <span className="block text-[0.82rem] text-ink">{row.planLabel}</span>
                      {!row.planActive ? <Badge tone="neutral">Draft allowance</Badge> : null}
                    </td>
                    <td className={`${TD_CLASS} whitespace-nowrap`}>
                      <span className="block font-medium text-ink">{formatBytes(row.usedBytes)}</span>
                      <span className="block text-[0.72rem] text-muted">
                        {formatBytes(row.imageBytes)} photos · {formatBytes(row.videoBytes)} videos
                        {row.otherBytes > 0 ? ` · ${formatBytes(row.otherBytes)} other` : ""}
                      </span>
                    </td>
                    <td className={`${TD_CLASS} whitespace-nowrap text-[0.82rem]`}>{formatStorageAllowance(row.limitBytes)}</td>
                    <td className={TD_CLASS}>
                      <div className="min-w-[120px]">
                        <div className="flex items-center justify-between text-[0.72rem] text-muted">
                          <span>{row.percent}%</span>
                          {over ? <Badge tone="danger">Over limit</Badge> : near ? <Badge tone="warning">Near limit</Badge> : null}
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-cream">
                          <span
                            className={`block h-full rounded-full ${over ? "bg-red-500" : near ? "bg-amber-500" : "bg-ink"}`}
                            style={{ width: `${Math.min(100, Math.max(0, row.percent))}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className={`${TD_CLASS} text-[0.82rem] text-muted`}>{row.fileCount}</td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        )}
        {overview.perUser.length > 150 ? (
          <p className="mt-3 text-[0.76rem] text-muted">Showing the top 150 accounts by storage usage.</p>
        ) : null}
      </Card>
    </div>
  );
}

function ListFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-16 w-64 animate-pulse rounded-2xl bg-cream" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-[1.3rem] bg-cream" />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-[1.4rem] bg-cream" />
    </div>
  );
}
