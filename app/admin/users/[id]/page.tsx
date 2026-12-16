import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, Empty, PageHead, TD_CLASS, TH_CLASS, TableWrap, prettyStatus, statusTone } from "@/components/admin/AdminKit";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { RoleSelect } from "@/components/admin/RoleSelect";
import { requireAdminPage } from "@/lib/admin";
import { getAdminUserDetail } from "@/lib/admin-data";
import { ROLE_LABELS, can, normalizeRole, roleRank } from "@/lib/admin-permissions";
import { setUserSuspended } from "@/lib/actions/admin-users";
import { formatMoney } from "@/lib/currencies";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Member" };

type Params = Promise<{ id: string }>;

export default function AdminUserPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<DetailFallback />}>
      <UserDetail params={params} />
    </Suspense>
  );
}

async function UserDetail({ params }: { params: Params }) {
  await connection();
  const session = await requireAdminPage("users.view");
  const { id } = await params;
  const detail = await getAdminUserDetail(id);
  if (!detail.user) notFound();
  const user = detail.user;

  const self = user.id === session.profile.id;
  const canManageUsers = can(session.role, "users.manage");
  const canManageRoles = can(session.role, "roles.manage");
  const suspendable = canManageUsers && !self && roleRank(user.role) < roleRank(session.role);

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/users" className="w-fit text-[0.8rem] font-medium text-muted transition hover:text-ink">
        ← Back to users
      </Link>

      <PageHead
        title={user.fullName || user.email || "Member"}
        description={[user.email, user.phone].filter(Boolean).join(" · ") || undefined}
        actions={
          <>
            <Badge tone={user.role === "user" ? "neutral" : "gold"}>{ROLE_LABELS[normalizeRole(user.role)]}</Badge>
            <Badge tone={user.suspendedAt ? "danger" : "success"}>{user.suspendedAt ? "Suspended" : "Active"}</Badge>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Account" className="lg:col-span-1">
          <dl className="flex flex-col gap-2.5 text-[0.84rem]">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Email confirmed</dt>
              <dd className="text-ink">{user.confirmed ? "Yes" : "No"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Joined</dt>
              <dd className="text-right text-ink">{formatDateTime(user.createdAt) || "—"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Last sign in</dt>
              <dd className="text-right text-ink">{formatDateTime(user.lastSignInAt) || "—"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">User ID</dt>
              <dd className="max-w-[170px] break-all font-mono text-[0.72rem] text-ink">{user.id}</dd>
            </div>
          </dl>
        </Card>

        <Card title="Package" className="lg:col-span-1">
          {user.plan && user.plan !== "none" ? (
            <dl className="flex flex-col gap-2.5 text-[0.84rem]">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Plan</dt>
                <dd className="font-medium capitalize text-ink">{user.plan}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Status</dt>
                <dd>
                  <Badge tone={statusTone(user.planStatus)}>{prettyStatus(user.planStatus)}</Badge>
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Started</dt>
                <dd className="text-right text-ink">{formatDateTime(user.planStartedAt) || "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Expires</dt>
                <dd className="text-right text-ink">{formatDateTime(user.planExpiresAt) || "—"}</dd>
              </div>
            </dl>
          ) : (
            <p className="text-[0.84rem] text-muted">No package has been activated on this account.</p>
          )}
        </Card>

        <Card title="Access" className="lg:col-span-1">
          {self ? (
            <p className="text-[0.84rem] leading-relaxed text-muted">You cannot change your own role or suspend your own account.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {canManageRoles ? (
                <RoleSelect userId={user.id} currentRole={normalizeRole(user.role)} />
              ) : (
                <p className="text-[0.82rem] leading-relaxed text-muted">Only a Super Admin can change access levels.</p>
              )}
              {suspendable ? (
                user.suspendedAt ? (
                  <ConfirmAction
                    run={setUserSuspended.bind(null, { userId: user.id, suspended: false })}
                    confirm="Reactivate this account and restore dashboard access?"
                    tone="ink"
                  >
                    Reactivate account
                  </ConfirmAction>
                ) : (
                  <ConfirmAction
                    run={setUserSuspended.bind(null, { userId: user.id, suspended: true })}
                    confirm="Suspend this account? They will lose access to their dashboard, publishing and checkout until reactivated."
                    tone="danger"
                  >
                    Suspend account
                  </ConfirmAction>
                )
              ) : null}
            </div>
          )}
        </Card>
      </div>

      <Card title="Websites" description={`${detail.projects.length} website${detail.projects.length === 1 ? "" : "s"}`}>
        {detail.projects.length === 0 ? (
          <Empty>This member has not created a website yet.</Empty>
        ) : (
          <TableWrap>
            <thead>
              <tr className="border-b border-line">
                <th className={TH_CLASS}>Website</th>
                <th className={TH_CLASS}>Template</th>
                <th className={TH_CLASS}>Status</th>
                <th className={TH_CLASS}>Updated</th>
              </tr>
            </thead>
            <tbody>
              {detail.projects.map((project) => (
                <tr key={project.id} className="border-b border-line/70 last:border-0">
                  <td className={TD_CLASS}>
                    <span className="block font-medium text-ink">{project.title}</span>
                    {project.slug ? <span className="block text-[0.74rem] text-muted">/w/{project.slug}</span> : null}
                  </td>
                  <td className={TD_CLASS}>{project.templateSlug}</td>
                  <td className={TD_CLASS}>
                    <div className="flex items-center gap-2">
                      <Badge tone={project.status === "published" ? "success" : "neutral"}>{prettyStatus(project.status)}</Badge>
                      {project.status === "published" && project.slug ? (
                        <a
                          href={`/w/${project.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[0.76rem] font-medium text-gold-deep hover:text-ink"
                        >
                          Open
                        </a>
                      ) : null}
                    </div>
                  </td>
                  <td className={`${TD_CLASS} whitespace-nowrap text-[0.8rem] text-muted`}>{formatDateTime(project.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>

      <Card title="Payment history" description={`${detail.transactions.length} transaction${detail.transactions.length === 1 ? "" : "s"}`}>
        {detail.transactions.length === 0 ? (
          <Empty>No payments on this account yet.</Empty>
        ) : (
          <TableWrap>
            <thead>
              <tr className="border-b border-line">
                <th className={TH_CLASS}>Reference</th>
                <th className={TH_CLASS}>Package</th>
                <th className={TH_CLASS}>Amount</th>
                <th className={TH_CLASS}>Status</th>
                <th className={TH_CLASS}>Date</th>
              </tr>
            </thead>
            <tbody>
              {detail.transactions.map((tx) => (
                <tr key={tx.id} className="border-b border-line/70 last:border-0">
                  <td className={TD_CLASS}>
                    <span className="font-mono text-[0.74rem] text-ink">{tx.reference}</span>
                  </td>
                  <td className={TD_CLASS}>{tx.packageName}</td>
                  <td className={`${TD_CLASS} whitespace-nowrap font-medium`}>{formatMoney(tx.amountMinor, tx.currency)}</td>
                  <td className={TD_CLASS}>
                    <Badge tone={statusTone(tx.status)}>{prettyStatus(tx.status)}</Badge>
                  </td>
                  <td className={`${TD_CLASS} whitespace-nowrap text-[0.8rem] text-muted`}>{formatDateTime(tx.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>

      <Card title="Recent activity">
        {detail.activity.length === 0 ? (
          <Empty>No recorded activity yet.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {detail.activity.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <span className="mr-2 rounded-full bg-cream px-2 py-0.5 text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-charcoal">
                    {entry.action}
                  </span>
                  <span className="text-[0.84rem] text-charcoal">{entry.detail}</span>
                </div>
                <span className="text-[0.74rem] text-muted">{formatDateTime(entry.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function DetailFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-5 w-32 animate-pulse rounded-full bg-cream" />
      <div className="h-16 w-72 animate-pulse rounded-2xl bg-cream" />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="h-56 animate-pulse rounded-[1.4rem] bg-cream" />
        <div className="h-56 animate-pulse rounded-[1.4rem] bg-cream" />
        <div className="h-56 animate-pulse rounded-[1.4rem] bg-cream" />
      </div>
      <div className="h-64 animate-pulse rounded-[1.4rem] bg-cream" />
    </div>
  );
}
