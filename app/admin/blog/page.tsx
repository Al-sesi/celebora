import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, Empty, PageHead, StatCard, TD_CLASS, TH_CLASS, TableWrap } from "@/components/admin/AdminKit";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { CategoryManager } from "@/components/admin/CategoryManager";
import { requireAdminPage } from "@/lib/admin";
import { can } from "@/lib/admin-permissions";
import { deleteArticle, setArticleStatus } from "@/lib/actions/admin-blog";
import { articleDateLabel, type BlogArticleCard } from "@/lib/blog";
import { listAdminArticles, listAdminCategories, type AdminCategory } from "@/lib/blog-server";

export const metadata: Metadata = { title: "Blog" };

export default function AdminBlogPage() {
  return (
    <Suspense fallback={<BlogFallback />}>
      <BlogContent />
    </Suspense>
  );
}

function BlogFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-14 w-72 animate-pulse rounded-xl bg-cream" />
      <div className="h-72 animate-pulse rounded-[1.4rem] bg-cream" />
      <div className="h-96 animate-pulse rounded-[1.4rem] bg-cream" />
    </div>
  );
}

async function BlogContent() {
  await connection();
  const session = await requireAdminPage("blog.view");
  const canManage = can(session.role, "blog.manage");
  const [articles, categories] = await Promise.all([listAdminArticles(), listAdminCategories()]);
  const published = articles.filter((article) => article.status === "published").length;
  const drafts = articles.length - published;

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Blog & guides"
        description="Write, review and publish celebration guides. Articles stay private as drafts until you publish them, and only published articles appear on /blog, in the sitemap and to search engines."
        actions={
          <>
            <Link
              href="/blog"
              target="_blank"
              className="rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink"
            >
              View blog
            </Link>
            {canManage ? (
              <Link
                href="/admin/blog/new"
                className="rounded-full bg-ink px-4 py-2 text-[0.8rem] font-medium text-ivory transition hover:bg-charcoal"
              >
                New article
              </Link>
            ) : null}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Published" value={published} hint="Visible on /blog and listed in sitemap.xml" tone="success" />
        <StatCard label="Drafts" value={drafts} hint="Private — never shown publicly or indexed" tone="warning" />
        <StatCard label="Categories" value={categories.length} hint="Used to group articles on /blog" />
      </div>

      <Card
        title="Articles"
        description="Every article needs a summary, a body of at least 300 characters and alt text for its cover image before it can be published."
      >
        {articles.length === 0 ? (
          <Empty>
            No articles yet.{" "}
            {canManage ? (
              <Link href="/admin/blog/new" className="font-medium text-gold-deep underline">
                Write the first one
              </Link>
            ) : null}
          </Empty>
        ) : (
          <TableWrap>
            <thead>
              <tr className="border-b border-line">
                <th className={TH_CLASS}>Article</th>
                <th className={TH_CLASS}>Category</th>
                <th className={TH_CLASS}>Status</th>
                <th className={TH_CLASS}>Author</th>
                <th className={TH_CLASS}>Updated</th>
                <th className={TH_CLASS}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {articles.map((article) => (
                <ArticleRow key={article.id} article={article} canManage={canManage} />
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>

      {canManage ? <CategoryManager categories={categories.map(toCategoryRow)} /> : null}
    </div>
  );
}

function toCategoryRow(category: AdminCategory) {
  return {
    id: category.id,
    slug: category.slug,
    name: category.name,
    description: category.description,
    sortOrder: category.sortOrder,
    articleCount: category.articleCount,
  };
}

function ArticleRow({ article, canManage }: { article: BlogArticleCard; canManage: boolean }) {
  const isPublished = article.status === "published";
  return (
    <tr className="border-b border-line/70 last:border-0">
      <td className={TD_CLASS}>
        <span className="block max-w-[300px] truncate font-medium text-ink">{article.title}</span>
        <span className="mt-0.5 block max-w-[300px] truncate font-mono text-[0.74rem] text-muted">/blog/{article.slug}</span>
      </td>
      <td className={TD_CLASS}>{article.category ? article.category.name : <span className="text-muted">Uncategorised</span>}</td>
      <td className={TD_CLASS}>
        <Badge tone={isPublished ? "success" : "neutral"}>{isPublished ? "Published" : "Draft"}</Badge>
      </td>
      <td className={TD_CLASS}>{article.authorName || "—"}</td>
      <td className={TD_CLASS}>
        <span className="whitespace-nowrap">{articleDateLabel(article.updatedAt ?? article.publishedAt) || "—"}</span>
      </td>
      <td className={TD_CLASS}>
        <div className="flex flex-wrap items-center gap-2">
          {canManage ? (
            <Link
              href={`/admin/blog/${article.id}`}
              className="inline-flex items-center justify-center rounded-full border border-line bg-white px-3.5 py-1.5 text-[0.78rem] font-medium text-ink transition hover:border-ink"
            >
              Edit
            </Link>
          ) : null}
          {isPublished ? (
            <a
              href={`/blog/${article.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-full border border-line bg-white px-3.5 py-1.5 text-[0.78rem] font-medium text-ink transition hover:border-ink"
            >
              View live
            </a>
          ) : null}
          {canManage ? (
            <>
              {isPublished ? (
                <ConfirmAction
                  run={setArticleStatus.bind(null, article.id, "draft")}
                  confirm={`Unpublish "${article.title}"? It will disappear from /blog, the sitemap and search results immediately.`}
                  pendingLabel="Unpublishing…"
                >
                  Unpublish
                </ConfirmAction>
              ) : (
                <ConfirmAction
                  run={setArticleStatus.bind(null, article.id, "published")}
                  tone="ink"
                  pendingLabel="Publishing…"
                >
                  Publish
                </ConfirmAction>
              )}
              <ConfirmAction
                run={deleteArticle.bind(null, article.id)}
                confirm={`Delete "${article.title}" permanently? This cannot be undone.`}
                tone="danger"
                pendingLabel="Deleting…"
              >
                Delete
              </ConfirmAction>
            </>
          ) : null}
        </div>
      </td>
    </tr>
  );
}
