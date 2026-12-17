import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, Empty, PageHead, StatCard, TD_CLASS, TH_CLASS, TableWrap, type Tone } from "@/components/admin/AdminKit";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { RobotsForm } from "@/components/admin/RobotsForm";
import { SeoForm } from "@/components/admin/SeoForm";
import { requireAdminPage } from "@/lib/admin";
import { adminSetProjectIndexing } from "@/lib/actions/admin-seo";
import { STATIC_SITEMAP_PATHS, type SiteIndexingState } from "@/lib/seo-config";
import { SEO_LANDINGS } from "@/lib/seo-landings";
import { getSitemapStatus, listSeoProjectRows, readSeoConfigFresh } from "@/lib/seo-server";
import { listPublicTemplateCards } from "@/lib/template-catalog";

export const metadata: Metadata = { title: "SEO & Discovery" };

const STATE_META: Record<SiteIndexingState, { label: string; tone: Tone }> = {
  indexable: { label: "Listed in sitemap", tone: "success" },
  "opted-out": { label: "Owner opted out", tone: "neutral" },
  password: { label: "Password-protected", tone: "warning" },
  disabled: { label: "Indexing disabled", tone: "warning" },
};

export default function AdminSeoPage() {
  return (
    <Suspense fallback={<SeoFallback />}>
      <SeoContent />
    </Suspense>
  );
}

function SeoFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-14 w-72 animate-pulse rounded-xl bg-cream" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-[1.3rem] bg-cream" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-[1.4rem] bg-cream" />
    </div>
  );
}

async function SeoContent() {
  await connection();
  const session = await requireAdminPage("seo.view");
  const canEditCrawlers = session.role === "super_admin";

  const config = await readSeoConfigFresh();
  const templates = await listPublicTemplateCards();
  const [status, projects] = await Promise.all([
    getSitemapStatus(config, STATIC_SITEMAP_PATHS.length, SEO_LANDINGS.length, templates.length),
    listSeoProjectRows(config),
  ]);

  const landingDefaults = SEO_LANDINGS.map((landing) => ({
    slug: landing.slug,
    label: landing.navLabel,
    title: landing.metaTitle,
    description: landing.metaDescription,
  }));

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="SEO & Discovery"
        description="Manage search metadata, social sharing images, structured data inputs, blog content, crawler policy and website indexing from one place."
        actions={
          <>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink"
            >
              View sitemap.xml
            </a>
            <a
              href="/robots.txt"
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink"
            >
              View robots.txt
            </a>
            <Link
              href="/admin/blog"
              className="rounded-full bg-ink px-4 py-2 text-[0.8rem] font-medium text-ivory transition hover:bg-charcoal"
            >
              Manage blog
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Celebration sites in sitemap"
          value={status.indexableSites}
          hint={`${status.optedOutSites} opted out by owner · ${status.passwordSites} password-protected · ${status.draftSites} draft/unlisted`}
          tone="success"
        />
        <StatCard
          label="Published articles"
          value={status.publishedArticles}
          hint={`${status.draftArticles} draft article${status.draftArticles === 1 ? "" : "s"} waiting for review`}
          tone="gold"
        />
        <StatCard
          label="Static & landing pages"
          value={status.staticRoutes + status.landingPages}
          hint={`${status.staticRoutes} core pages + ${status.landingPages} SEO landing pages`}
        />
        <StatCard
          label="Template pages"
          value={status.templatePages}
          hint="Each template has a detail page and a live preview in the sitemap"
        />
      </div>

      <Card
        title="Sitemap status"
        description={`Generated per request from ${status.baseUrl}/sitemap.xml — new articles, published websites and indexing changes appear without a rebuild.`}
      >
        <div className="rounded-xl border border-line bg-ivory/60 px-4 py-3 text-[0.82rem] leading-relaxed text-charcoal">
          <p>
            <span className="font-medium">Being listed in the sitemap does not mean a page has been indexed.</span> It
            only tells search engines the URL exists and may be crawled. Check real coverage in Google Search Console
            and Bing Webmaster Tools after submitting the sitemap.
          </p>
          <p className="mt-2 text-muted">
            Last checked {new Date(status.generatedAt).toLocaleString("en-GB", { timeZone: "UTC" })} UTC. No credentials
            for Search Console or Bing Webmaster Tools are stored in this app; verification tokens entered below let
            you verify the domain with their HTML tag method.
          </p>
        </div>
      </Card>

      <SeoForm initial={config} landingDefaults={landingDefaults} />

      <RobotsForm
        initial={{
          allowSearchCrawlers: config.allowSearchCrawlers,
          allowAiSearchCrawlers: config.allowAiSearchCrawlers,
          allowModelTrainingCrawlers: config.allowModelTrainingCrawlers,
          allowCelebrationIndexing: config.allowCelebrationIndexing,
        }}
        canEdit={canEditCrawlers}
      />

      <Card
        title="Celebration website indexing"
        description="Published, public websites are listed in the sitemap unless their owner opts out here or in the editor privacy tab. Password-protected and draft websites are never listed."
      >
        {projects.length === 0 ? (
          <Empty>No celebration websites yet.</Empty>
        ) : (
          <TableWrap>
            <thead>
              <tr className="border-b border-line">
                <th className={TH_CLASS}>Website</th>
                <th className={TH_CLASS}>Status</th>
                <th className={TH_CLASS}>Search listing</th>
                <th className={TH_CLASS}>Owner preference</th>
                <th className={TH_CLASS}>Action</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((row) => {
                const stateMeta = STATE_META[row.state];
                return (
                  <tr key={row.id} className="border-b border-line/70 last:border-0">
                    <td className={TD_CLASS}>
                      <span className="block max-w-[260px] truncate font-medium text-ink">{row.title || "(untitled)"}</span>
                      {row.slug ? (
                        <a
                          href={`/w/${row.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-0.5 block max-w-[260px] truncate font-mono text-[0.74rem] text-muted hover:text-gold-deep"
                        >
                          /w/{row.slug}
                        </a>
                      ) : (
                        <span className="mt-0.5 block text-[0.74rem] text-muted">No slug yet</span>
                      )}
                    </td>
                    <td className={TD_CLASS}>
                      <Badge tone={row.status === "published" ? "success" : "neutral"}>
                        {row.status === "published" ? "Published" : "Draft"}
                      </Badge>
                    </td>
                    <td className={TD_CLASS}>
                      {row.status === "published" && row.slug ? (
                        <Badge tone={stateMeta.tone}>{stateMeta.label}</Badge>
                      ) : (
                        <Badge tone="neutral">Not listed (draft)</Badge>
                      )}
                    </td>
                    <td className={TD_CLASS}>
                      {row.searchIndexing ? "Allows search listing" : "Opted out of search"}
                    </td>
                    <td className={TD_CLASS}>
                      {row.status !== "published" || !row.slug ? (
                        <span className="text-[0.78rem] text-muted">Publish first</span>
                      ) : row.state === "password" ? (
                        <span className="text-[0.78rem] text-muted">Locked by password</span>
                      ) : (
                        <ConfirmAction
                          run={adminSetProjectIndexing.bind(null, row.id, !row.searchIndexing)}
                          tone="line"
                          confirm={
                            row.searchIndexing
                              ? "Stop search engines from listing this website? The link, gallery and data stay exactly as they are."
                              : undefined
                          }
                        >
                          {row.searchIndexing ? "Exclude from search" : "Allow in search"}
                        </ConfirmAction>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        )}
      </Card>

      <Card title="Structured data in use" description="Every schema block is generated from real site content — no invented ratings, reviews, offers or events.">
        <ul className="grid gap-2 text-[0.84rem] leading-relaxed text-charcoal sm:grid-cols-2">
          <li><span className="font-medium">Organization & WebSite</span> — site-wide, from the organisation details above.</li>
          <li><span className="font-medium">SoftwareApplication</span> — homepage, with the platform&apos;s real feature list.</li>
          <li><span className="font-medium">BreadcrumbList</span> — landing pages, templates, pricing, occasions, blog articles and template previews.</li>
          <li><span className="font-medium">Article</span> — each published blog article, with author, dates and section.</li>
          <li><span className="font-medium">FAQPage</span> — homepage, pricing page and each landing page.</li>
          <li><span className="font-medium">Event</span> — public, indexable celebration websites with a valid event date.</li>
          <li><span className="font-medium">VideoObject</span> — not emitted: the platform does not host public videos with their own pages.</li>
        </ul>
      </Card>
    </div>
  );
}
