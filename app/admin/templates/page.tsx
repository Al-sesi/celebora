import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, Empty, PageHead } from "@/components/admin/AdminKit";
import { requireAdminPage } from "@/lib/admin";
import { listAdminTemplates } from "@/lib/admin-data";
import { can } from "@/lib/admin-permissions";
import { listPackages } from "@/lib/packages-server";

export const metadata: Metadata = { title: "Templates" };

export default function AdminTemplatesPage() {
  return (
    <Suspense fallback={<ListFallback />}>
      <TemplatesContent />
    </Suspense>
  );
}

async function TemplatesContent() {
  await connection();
  const session = await requireAdminPage("templates.view");
  const [rows, packages] = await Promise.all([listAdminTemplates(), listPackages()]);
  const packageNames = new Map(packages.map((p) => [p.slug, p.name]));
  const canManage = can(session.role, "templates.manage");

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Templates"
        description="Manage the designs shown across the site, the create flow, and the editor."
        actions={
          canManage ? (
            <Link
              href="/admin/templates/new"
              className="inline-flex items-center justify-center rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-5 py-2.5 text-[0.82rem] font-semibold text-ink shadow-[var(--shadow-gold)] transition hover:brightness-[1.04]"
            >
              New template
            </Link>
          ) : null
        }
      />

      {rows.length === 0 ? (
        <Card>
          <Empty>No templates are registered yet. Apply migration 0004 to seed the built-in designs.</Empty>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((item) => (
            <article key={item.id} className="flex flex-col overflow-hidden rounded-[1.4rem] border border-line bg-white shadow-[var(--shadow-soft)]">
              <div className="relative aspect-[16/10] bg-cream">
                <Image src={item.imagePreview} alt="" fill sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw" className="object-cover" />
                <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                  <Badge tone={item.active ? "success" : "danger"}>{item.active ? "Active" : "Inactive"}</Badge>
                  {item.featured ? <Badge tone="gold">Featured</Badge> : null}
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-[1.2rem] leading-tight text-ink">{item.name}</h2>
                    <p className="text-[0.76rem] text-muted">
                      /templates/{item.slug} · {item.style}
                    </p>
                  </div>
                  <Badge tone="neutral">#{item.sortOrder}</Badge>
                </div>
                <p className="text-[0.78rem] text-muted">
                  Base design: <span className="text-charcoal">{item.baseSlug}</span>
                </p>
                <p className="text-[0.78rem] text-muted">
                  Packages:{" "}
                  <span className="text-charcoal">
                    {item.packageSlugs.length === 0
                      ? "All packages"
                      : item.packageSlugs.map((slug) => packageNames.get(slug) ?? slug).join(", ")}
                  </span>
                </p>
                <div className="mt-auto flex items-center gap-2 pt-2">
                  <a
                    href={`/template-preview/${item.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[0.78rem] font-medium text-ink transition hover:border-ink"
                  >
                    Preview
                  </a>
                  {canManage ? (
                    <Link
                      href={`/admin/templates/${item.id}`}
                      className="rounded-full bg-ink px-3.5 py-1.5 text-[0.78rem] font-medium text-ivory transition hover:bg-charcoal"
                    >
                      Edit
                    </Link>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function ListFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-16 w-64 animate-pulse rounded-2xl bg-cream" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-72 animate-pulse rounded-[1.4rem] bg-cream" />
        ))}
      </div>
    </div>
  );
}
