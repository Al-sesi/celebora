import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, Empty, INPUT_CLASS, PageHead, TD_CLASS, TH_CLASS, TableWrap } from "@/components/admin/AdminKit";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { requireAdminPage } from "@/lib/admin";
import { cleanSearch, listAdminProjects } from "@/lib/admin-data";
import { can } from "@/lib/admin-permissions";
import { adminUnpublishProject } from "@/lib/actions/admin-websites";
import { formatDateTime } from "@/lib/format";
import { getCatalog } from "@/lib/template-catalog";

export const metadata: Metadata = { title: "Websites" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function AdminWebsitesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<ListFallback />}>
      <WebsitesContent searchParams={searchParams} />
    </Suspense>
  );
}

async function WebsitesContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const session = await requireAdminPage("websites.view");
  const sp = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const q = cleanSearch(first(sp.q)).toLowerCase();
  const statusRaw = String(first(sp.status) ?? "");
  const statusFilter = statusRaw === "published" || statusRaw === "draft" ? statusRaw : "";
  const templateRaw = cleanSearch(first(sp.template)).toLowerCase();

  const [projects, catalog] = await Promise.all([listAdminProjects(), getCatalog({ includeInactive: true })]);
  const templateNames = new Map(catalog.map((t) => [t.slug, t.name]));

  const filtered = projects.filter((p) => {
    if (q && !`${p.title} ${p.slug ?? ""} ${p.ownerName} ${p.ownerEmail}`.toLowerCase().includes(q)) return false;
    if (statusFilter && p.status !== statusFilter) return false;
    if (templateRaw && p.templateSlug !== templateRaw) return false;
    return true;
  });

  const canManage = can(session.role, "websites.manage");
  const publishedCount = projects.filter((p) => p.status === "published").length;

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Websites"
        description="Every celebration website on the platform. Unpublishing takes a site offline without deleting its content."
      />

      <Card>
        <form method="get" action="/admin/websites" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Title, link or owner"
            className={INPUT_CLASS}
            aria-label="Search websites"
          />
          <select name="status" defaultValue={statusFilter} className={INPUT_CLASS} aria-label="Filter by status">
            <option value="">Any status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
          <select name="template" defaultValue={templateRaw} className={INPUT_CLASS} aria-label="Filter by template">
            <option value="">Any design</option>
            {catalog.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <button type="submit" className="rounded-full bg-ink px-4 py-2 text-[0.8rem] font-medium text-ivory transition hover:bg-charcoal">
              Apply filters
            </button>
            <Link href="/admin/websites" className="text-[0.8rem] font-medium text-muted hover:text-ink">
              Reset
            </Link>
          </div>
          <p className="text-[0.78rem] text-muted sm:col-span-2 lg:col-span-4">
            {filtered.length} of {projects.length} website{projects.length === 1 ? "" : "s"} · {publishedCount} live
          </p>
        </form>
      </Card>

      <Card>
        {filtered.length === 0 ? (
          <Empty>No websites match these filters.</Empty>
        ) : (
          <TableWrap>
            <thead>
              <tr className="border-b border-line">
                <th className={TH_CLASS}>Website</th>
                <th className={TH_CLASS}>Owner</th>
                <th className={TH_CLASS}>Design</th>
                <th className={TH_CLASS}>Status</th>
                <th className={TH_CLASS}>Updated</th>
                <th className={TH_CLASS}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((project) => (
                <tr key={project.id} className="border-b border-line/70 last:border-0">
                  <td className={TD_CLASS}>
                    <span className="block font-medium text-ink">{project.title}</span>
                    <span className="block text-[0.74rem] text-muted">
                      {project.slug ? `/w/${project.slug}` : "No public link yet"}
                    </span>
                  </td>
                  <td className={TD_CLASS}>
                    <Link href={`/admin/users/${project.ownerId}`} className="group block">
                      <span className="block text-[0.84rem] text-ink group-hover:text-gold-deep">
                        {project.ownerName || "Member"}
                      </span>
                      <span className="block text-[0.74rem] text-muted">{project.ownerEmail || project.ownerId}</span>
                    </Link>
                  </td>
                  <td className={TD_CLASS}>{templateNames.get(project.templateSlug) ?? project.templateSlug}</td>
                  <td className={TD_CLASS}>
                    <Badge tone={project.status === "published" ? "success" : "neutral"}>
                      {project.status === "published" ? "Published" : "Draft"}
                    </Badge>
                  </td>
                  <td className={`${TD_CLASS} whitespace-nowrap text-[0.8rem] text-muted`}>{formatDateTime(project.updatedAt)}</td>
                  <td className={TD_CLASS}>
                    <div className="flex flex-wrap items-start gap-2">
                      {project.status === "published" && project.slug ? (
                        <a
                          href={`/w/${project.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[0.78rem] font-medium text-ink transition hover:border-ink"
                        >
                          Open site
                        </a>
                      ) : null}
                      {canManage && project.status === "published" ? (
                        <ConfirmAction
                          run={adminUnpublishProject.bind(null, { projectId: project.id })}
                          confirm={`Unpublish "${project.title}"? The public link will stop working until it is published again.`}
                          tone="danger"
                        >
                          Unpublish
                        </ConfirmAction>
                      ) : null}
                    </div>
                  </td>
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
      <div className="h-28 animate-pulse rounded-[1.4rem] bg-cream" />
      <div className="h-96 animate-pulse rounded-[1.4rem] bg-cream" />
    </div>
  );
}
