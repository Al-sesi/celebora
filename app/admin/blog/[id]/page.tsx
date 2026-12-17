import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHead } from "@/components/admin/AdminKit";
import { ArticleForm } from "@/components/admin/ArticleForm";
import { requireAdminPage } from "@/lib/admin";
import { articleStatusLabel } from "@/lib/blog";
import { getAdminArticle, listAdminCategories } from "@/lib/blog-server";
import { isUuid } from "@/lib/projects-server";

export const metadata: Metadata = { title: "Edit article" };

type Params = Promise<{ id: string }>;

export default function EditArticlePage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<ArticleFormFallback />}>
      <EditArticleContent params={params} />
    </Suspense>
  );
}

async function EditArticleContent({ params }: { params: Params }) {
  await connection();
  await requireAdminPage("blog.manage");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [article, categories] = await Promise.all([getAdminArticle(id), listAdminCategories()]);
  if (!article) notFound();

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/blog" className="w-fit text-[0.8rem] font-medium text-muted transition hover:text-ink">
        ← Back to blog
      </Link>
      <PageHead
        title={`Edit article`}
        description={`${article.title} — ${articleStatusLabel(article.status)}. Saving a published article updates the live page, the sitemap and search metadata.`}
      />
      <ArticleForm initial={article} categories={categories.map((category) => ({ id: category.id, name: category.name }))} />
    </div>
  );
}

function ArticleFormFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-5 w-32 animate-pulse rounded-full bg-cream" />
      <div className="h-14 w-64 animate-pulse rounded-2xl bg-cream" />
      <div className="h-[620px] animate-pulse rounded-[1.4rem] bg-cream" />
    </div>
  );
}
