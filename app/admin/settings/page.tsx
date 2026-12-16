import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, Empty, PageHead, TD_CLASS, TH_CLASS, TableWrap, prettyStatus, statusTone } from "@/components/admin/AdminKit";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { requireAdminPage } from "@/lib/admin";
import { listEmailLog } from "@/lib/admin-data";
import { formatDateTime, truncate } from "@/lib/format";
import { getPlatformSettings } from "@/lib/packages-server";

export const metadata: Metadata = { title: "Platform Settings" };

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<SettingsFallback />}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  await connection();
  await requireAdminPage("settings.manage");
  const [settings, emailLog] = await Promise.all([getPlatformSettings(), listEmailLog(40)]);

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Platform Settings"
        description="Branding, contact details, pricing page copy, currencies, email notifications and hosting configuration."
      />

      <SettingsForm initial={settings} />

      <Card
        title="Recent email delivery"
        description="Only deliveries confirmed by the email provider are recorded as sent."
      >
        {emailLog.length === 0 ? (
          <Empty>No email activity has been recorded yet.</Empty>
        ) : (
          <TableWrap>
            <thead>
              <tr className="border-b border-line">
                <th className={TH_CLASS}>Recipient</th>
                <th className={TH_CLASS}>Template</th>
                <th className={TH_CLASS}>Subject</th>
                <th className={TH_CLASS}>Status</th>
                <th className={TH_CLASS}>Provider</th>
                <th className={TH_CLASS}>Recorded</th>
              </tr>
            </thead>
            <tbody>
              {emailLog.map((row) => (
                <tr key={row.id} className="border-b border-line/70 last:border-0">
                  <td className={TD_CLASS}>{row.toEmail || "—"}</td>
                  <td className={`${TD_CLASS} font-mono text-[0.76rem]`}>{row.template}</td>
                  <td className={TD_CLASS}>
                    <span className="block max-w-[260px] truncate" title={row.subject}>
                      {row.subject || "—"}
                    </span>
                    {row.error ? (
                      <span className="mt-0.5 block max-w-[260px] truncate text-[0.74rem] text-red-700" title={row.error}>
                        {truncate(row.error, 140)}
                      </span>
                    ) : null}
                  </td>
                  <td className={TD_CLASS}>
                    <Badge tone={statusTone(row.status)}>{prettyStatus(row.status)}</Badge>
                  </td>
                  <td className={TD_CLASS}>{row.provider ?? "—"}</td>
                  <td className={`${TD_CLASS} whitespace-nowrap text-[0.78rem] text-muted`}>{formatDateTime(row.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>
    </div>
  );
}

function SettingsFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-12 w-72 animate-pulse rounded-2xl bg-cream" />
      <div className="h-64 animate-pulse rounded-[1.4rem] bg-cream" />
      <div className="h-64 animate-pulse rounded-[1.4rem] bg-cream" />
    </div>
  );
}
