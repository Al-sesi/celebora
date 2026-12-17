import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageHead } from "@/components/admin/AdminKit";
import { ArticleForm } from "@/components/admin/ArticleForm";
import { requireAdminPage } from "@/lib/admin";
import { listAdminCategories } from "@/lib/blog-server";

export const metadata: Metadata = { title: "New article" };

export default function NewArticlePage() {
  return (
    <Suspense fallback={<ArticleFormFallback />}>
      <NewArticleContent />
    </Suspense>
  );
}

async function NewArticleContent() {
  await connection();
  await requireAdminPage("blog.manage");
  const categories = await listAdminCategories();
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/blog" className="w-fit text-[0.8rem] font-medium text-muted transition hover:text-ink">
        ← Back to blog
      </Link>
      <PageHead
        title="New article"
        description="Write an original, reviewed guide. Save it as a draft until it is ready, then publish it to /blog."
      />
      <ArticleForm initial={null} categories={categories.map((category) => ({ id: category.id, name: category.name }))} />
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
