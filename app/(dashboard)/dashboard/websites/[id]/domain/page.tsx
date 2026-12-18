import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { DomainPanel } from "@/components/dashboard/DomainPanel";
import { getProjectDomain } from "@/lib/actions/domains";
import { getAccountPlanState } from "@/lib/entitlements";
import { getPlatformSettings } from "@/lib/packages-server";
import { getOwnerProject, getOwnerSession } from "@/lib/projects-server";

export const metadata = { title: "Custom domain" };

export default function DomainPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<DomainFallback />}>
      <DomainLoader params={params} />
    </Suspense>
  );
}

async function DomainLoader({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const session = await getOwnerSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(`/dashboard/websites/${id}/domain`)}`);

  const project = await getOwnerProject(id);
  if (!project) redirect("/dashboard");

  const [domain, state, settings] = await Promise.all([
    getProjectDomain(project.id),
    getAccountPlanState(session.profile, session.user.email),
    getPlatformSettings(),
  ]);

  const title = project.content.title.trim() || project.title || "Your website";

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-gold-deep">Website</p>
        <h1 className="mt-1 font-display text-[1.9rem] leading-tight text-ink sm:text-[2.15rem]">Custom domain</h1>
        <p className="mt-1.5 max-w-2xl text-[0.88rem] leading-relaxed text-muted">
          Serve <span className="text-charcoal">{title}</span> on a domain you own. A domain is only shown as connected once DNS
          verification and the hosting connection are both confirmed.
        </p>
      </div>
      <DomainPanel
        projectId={project.id}
        published={project.status === "published"}
        initialDomain={domain}
        enabled={state.entitlements.customDomainEnabled}
        planName={state.entitlements.active ? state.entitlements.planName : ""}
        target={settings.customDomainTarget}
        hostingNote={settings.hostingNote}
        lockedHref={`/dashboard/billing?project=${project.id}&next=${encodeURIComponent(`/dashboard/websites/${project.id}/domain`)}`}
        backHref={`/dashboard/websites/${project.id}`}
      />
    </div>
  );
}

function DomainFallback() {
  return (
    <div className="flex flex-col gap-5">
      <div className="h-12 w-64 animate-pulse rounded-2xl bg-cream" />
      <div className="h-72 animate-pulse rounded-[1.4rem] bg-cream" />
      <div className="h-44 animate-pulse rounded-[1.4rem] bg-cream" />
    </div>
  );
}
