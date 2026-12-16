import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, Empty, INPUT_CLASS, PageHead, TD_CLASS, TH_CLASS, TableWrap, prettyStatus } from "@/components/admin/AdminKit";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { requireAdminPage } from "@/lib/admin";
import { cleanSearch, listAdminUsers } from "@/lib/admin-data";
import { ADMIN_ROLES, ROLE_LABELS, can, normalizeRole, roleRank } from "@/lib/admin-permissions";
import { setUserSuspended } from "@/lib/actions/admin-users";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Users" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function AdminUsersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<ListFallback />}>
      <UsersContent searchParams={searchParams} />
    </Suspense>
  );
}

const ROLE_OPTIONS = ["user", ...ADMIN_ROLES];

async function UsersContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const session = await requireAdminPage("users.view");
  const sp = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const q = cleanSearch(first(sp.q)).toLowerCase();
  const roleRaw = String(first(sp.role) ?? "");
  const roleFilter = ROLE_OPTIONS.includes(roleRaw) ? roleRaw : "";
  const statusRaw = String(first(sp.status) ?? "");
  const statusFilter = statusRaw === "active" || statusRaw === "suspended" ? statusRaw : "";
  const planRaw = String(first(sp.plan) ?? "");
  const planFilter = planRaw === "paid" || planRaw === "free" ? planRaw : "";

  const all = await listAdminUsers();
  const filtered = all.filter((u) => {
    if (q && !`${u.fullName} ${u.email} ${u.id}`.toLowerCase().includes(q)) return false;
    if (roleFilter && normalizeRole(u.role) !== roleFilter) return false;
    if (statusFilter === "suspended" && !u.suspendedAt) return false;
    if (statusFilter === "active" && u.suspendedAt) return false;
    if (planFilter === "paid" && (u.plan === "none" || !u.plan)) return false;
    if (planFilter === "free" && u.plan !== "none" && u.plan) return false;
    return true;
  });

  const canManage = can(session.role, "users.manage");

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Users"
        description="Search members, review their package, and manage account access."
      />

      <Card>
        <form method="get" action="/admin/users" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Name, email or ID"
            className={`${INPUT_CLASS} lg:col-span-2`}
            aria-label="Search users"
          />
          <select name="role" defaultValue={roleFilter} className={INPUT_CLASS} aria-label="Filter by role">
            <option value="">All roles</option>
            <option value="user">Member</option>
            {ADMIN_ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
          <select name="status" defaultValue={statusFilter} className={INPUT_CLASS} aria-label="Filter by status">
            <option value="">Any status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
          <select name="plan" defaultValue={planFilter} className={INPUT_CLASS} aria-label="Filter by plan">
            <option value="">Any plan</option>
            <option value="paid">Has a package</option>
            <option value="free">No package</option>
          </select>
          <div className="flex items-center gap-2 lg:col-span-5">
            <button type="submit" className="rounded-full bg-ink px-4 py-2 text-[0.8rem] font-medium text-ivory transition hover:bg-charcoal">
              Apply filters
            </button>
            <Link href="/admin/users" className="text-[0.8rem] font-medium text-muted hover:text-ink">
              Reset
            </Link>
            <span className="ml-auto text-[0.78rem] text-muted">
              {filtered.length} of {all.length} member{all.length === 1 ? "" : "s"}
            </span>
          </div>
        </form>
      </Card>

      <Card>
        {filtered.length === 0 ? (
          <Empty>No members match these filters.</Empty>
        ) : (
          <TableWrap>
            <thead>
              <tr className="border-b border-line">
                <th className={TH_CLASS}>Member</th>
                <th className={TH_CLASS}>Role</th>
                <th className={TH_CLASS}>Package</th>
                <th className={TH_CLASS}>Joined</th>
                <th className={TH_CLASS}>Status</th>
                <th className={TH_CLASS}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => {
                const self = user.id === session.profile.id;
                const suspendable = canManage && !self && roleRank(user.role) < roleRank(session.role);
                return (
                  <tr key={user.id} className="border-b border-line/70 last:border-0">
                    <td className={TD_CLASS}>
                      <Link href={`/admin/users/${user.id}`} className="group block">
                        <span className="block text-[0.86rem] font-medium text-ink group-hover:text-gold-deep">
                          {user.fullName || "Member"}
                        </span>
                        <span className="block text-[0.76rem] text-muted">{user.email || user.id}</span>
                      </Link>
                    </td>
                    <td className={TD_CLASS}>
                      <Badge tone={user.role === "user" ? "neutral" : "gold"}>{ROLE_LABELS[user.role]}</Badge>
                    </td>
                    <td className={TD_CLASS}>
                      {user.plan && user.plan !== "none" ? (
                        <span className="flex flex-col gap-1">
                          <span className="font-medium capitalize text-ink">{user.plan}</span>
                          <span className="text-[0.72rem] text-muted">
                            {prettyStatus(user.planStatus)}
                            {user.planExpiresAt ? ` · ${formatDateTime(user.planExpiresAt)}` : ""}
                          </span>
                        </span>
                      ) : (
                        <span className="text-muted">No package</span>
                      )}
                    </td>
                    <td className={`${TD_CLASS} whitespace-nowrap text-[0.8rem] text-muted`}>{formatDateTime(user.createdAt)}</td>
                    <td className={TD_CLASS}>
                      <Badge tone={user.suspendedAt ? "danger" : "success"}>{user.suspendedAt ? "Suspended" : "Active"}</Badge>
                    </td>
                    <td className={TD_CLASS}>
                      <div className="flex flex-wrap items-start gap-2">
                        <Link
                          href={`/admin/users/${user.id}`}
                          className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[0.78rem] font-medium text-ink transition hover:border-ink"
                        >
                          View
                        </Link>
                        {suspendable ? (
                          user.suspendedAt ? (
                            <ConfirmAction
                              run={setUserSuspended.bind(null, { userId: user.id, suspended: false })}
                              confirm="Reactivate this account and restore dashboard access?"
                              tone="line"
                            >
                              Reactivate
                            </ConfirmAction>
                          ) : (
                            <ConfirmAction
                              run={setUserSuspended.bind(null, { userId: user.id, suspended: true })}
                              confirm={`Suspend ${user.email || user.fullName || "this member"}? They will lose access to their dashboard, publishing and checkout until reactivated.`}
                              tone="danger"
                            >
                              Suspend
                            </ConfirmAction>
                          )
                        ) : null}
                      </div>
                    </td>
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
      <div className="h-28 animate-pulse rounded-[1.4rem] bg-cream" />
      <div className="h-96 animate-pulse rounded-[1.4rem] bg-cream" />
    </div>
  );
}
