import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Icon } from "@/components/ui/Icon";
import { PasswordSettings, ProfileSettings } from "@/components/dashboard/SettingsForms";
import { OfflineSettingsPanel } from "@/components/dashboard/OfflineSettingsPanel";
import { getAccountPlanState } from "@/lib/entitlements";
import { getStorageUsage } from "@/lib/packages-server";
import { getOwnerSession } from "@/lib/projects-server";
import { signStoragePaths } from "@/lib/public-site";
import { storageUsageSummary } from "@/lib/packages";

export const metadata: Metadata = { title: "Account Settings" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsFallback />}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  await connection();
  const session = await getOwnerSession();
  const profile = session?.profile;

  const [planState, usage] = session
    ? await Promise.all([getAccountPlanState(session.profile, session.user.email), getStorageUsage(session.profile.id)])
    : [null, null];

  let avatarUrl = profile?.avatar_url ?? null;
  if (avatarUrl && !/^(https?:\/\/|\/)/i.test(avatarUrl)) {
    const signed = await signStoragePaths([avatarUrl]);
    avatarUrl = signed[avatarUrl] ?? null;
  }

  const storage =
    usage && planState ? storageUsageSummary(usage.usedBytes, planState.entitlements.storageLimitBytes) : null;

  return (
    <div className="flex flex-col gap-7">
      <header>
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-[0.82rem] text-muted transition hover:text-ink">
          <Icon name="arrow-left" size={14} />
          Back to dashboard
        </Link>
        <h1 className="mt-3 font-display text-[2rem] leading-tight text-ink sm:text-[2.35rem]">Account Settings</h1>
        <p className="mt-2 text-[0.95rem] text-muted">Manage your profile, sign-in details and password.</p>
      </header>

      <ProfileSettings
        initialName={profile?.full_name ?? ""}
        initialPhone={profile?.phone ?? ""}
        email={session?.user.email ?? ""}
        initialAvatarUrl={avatarUrl}
      />
      <PasswordSettings />
      <OfflineSettingsPanel ownerId={profile?.id ?? ""} />

      <section className="rounded-[1.75rem] border border-line bg-cream/60 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-[1.35rem] text-ink">Plan &amp; storage</h2>
            {planState && usage && storage ? (
              <div className="mt-2 space-y-1.5 text-[0.9rem] leading-relaxed text-muted">
                <p>
                  You are on{" "}
                  <span className="font-semibold text-ink">
                    {planState.effective.status === "active" && planState.effective.package
                      ? planState.effective.package.name
                      : planState.effective.status === "expired" || planState.effective.status === "cancelled"
                        ? `${planState.effective.package?.name ?? "Expired"} (${planState.effective.status})`
                        : "Free draft"}
                  </span>
                  . Storage used: <span className="font-medium text-ink">{storage.usedLabel} of {storage.limitLabel}</span> ({storage.percent}%)
                  {storage.remainingBytes > 0 ? (
                    <> · <span className="font-medium text-ink">{storage.remainingLabel} remaining</span></>
                  ) : (
                    <> · <span className="font-medium text-red-700">storage full</span></>
                  )}
                  .
                </p>
                {planState.entitlements.expiresAt && planState.effective.status === "active" ? (
                  <p>
                    Online until{" "}
                    <span className="font-medium text-ink">
                      {new Date(planState.entitlements.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                    </span>
                    .
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="mt-2 text-[0.9rem] leading-relaxed text-muted">Manage your package, usage and payment history in Plan &amp; Billing.</p>
            )}
          </div>
          <Link
            href="/dashboard/billing"
            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-[0.82rem] font-medium text-ivory transition hover:bg-charcoal"
          >
            <Icon name="star" size={14} />
            Manage plan &amp; billing
          </Link>
        </div>
      </section>
    </div>
  );
}

function SettingsFallback() {
  return (
    <div className="flex flex-col gap-7">
      <div className="h-10 w-64 animate-pulse rounded-full bg-cream" />
      <div className="h-[380px] animate-pulse rounded-[1.75rem] bg-cream" />
      <div className="h-[260px] animate-pulse rounded-[1.75rem] bg-cream" />
    </div>
  );
}
