"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, INPUT_CLASS, LABEL_CLASS } from "@/components/admin/AdminKit";
import { Notice } from "@/components/editor/ui";
import { saveArticle } from "@/lib/actions/admin-blog";
import { estimateReadingMinutes, type BlogArticle } from "@/lib/blog";

type CategoryOption = { id: string; name: string };

function slugifyClient(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

export function ArticleForm({
  initial,
  categories,
}: {
  initial: BlogArticle | null;
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [excerpt, setExcerpt] = useState(initial?.excerpt ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [categoryId, setCategoryId] = useState(initial?.category?.id ?? "");
  const [coverImage, setCoverImage] = useState(initial?.coverImage ?? "");
  const [coverAlt, setCoverAlt] = useState(initial?.coverAlt ?? "");
  const [authorName, setAuthorName] = useState(initial?.authorName ?? "Celebora Editorial");
  const [authorRole, setAuthorRole] = useState(initial?.authorRole ?? "Celebora Editorial Team");
  const [seoTitle, setSeoTitle] = useState(initial?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(initial?.seoDescription ?? "");
  const [status, setStatus] = useState<"draft" | "published">(initial?.status ?? "draft");

  function changeTitle(value: string) {
    setTitle(value);
    if (!slugTouched) setSlug(slugifyClient(value));
    if (notice) setNotice(null);
  }

  function save() {
    setNotice(null);
    startTransition(async () => {
      const result = await saveArticle({
        id: initial?.id ?? null,
        title,
        slug,
        excerpt,
        body,
        categoryId: categoryId || null,
        coverImage,
        coverAlt,
        authorName,
        authorRole,
        seoTitle,
        seoDescription,
        status,
      });
      if (!result.ok) {
        setNotice({ ok: false, text: result.error });
        return;
      }
      setSlug(result.slug);
      setSlugTouched(true);
      setNotice({
        ok: true,
        text: status === "published" ? "Article saved and published." : "Draft saved.",
      });
      if (!initial) {
        router.replace(`/admin/blog/${result.id}`);
      } else {
        router.refresh();
      }
    });
  }

  const words = body.trim() ? body.trim().split(/\s+/).filter(Boolean).length : 0;

  return (
    <div className="flex flex-col gap-6">
      {notice ? <Notice ok={notice.ok} text={notice.text} /> : null}

      <Card title="Article" description="Write in simple markdown: ## headings, **bold**, [links](/path), - lists and > quotes.">
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Title</span>
            <input className={INPUT_CLASS} value={title} onChange={(e) => changeTitle(e.target.value)} maxLength={140} />
          </label>

          <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            <label className="flex flex-col gap-1.5">
              <span className={LABEL_CLASS}>URL slug</span>
              <input
                className={`${INPUT_CLASS} font-mono text-[0.82rem]`}
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value.toLowerCase());
                  setSlugTouched(true);
                  if (notice) setNotice(null);
                }}
                placeholder="how-to-create-a-wedding-website"
                maxLength={80}
              />
              <span className="text-[0.74rem] text-muted">
                Public URL: /blog/{slug || "your-article-slug"}
              </span>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={LABEL_CLASS}>Category</span>
              <select className={INPUT_CLASS} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">No category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Summary (shown on cards and used as fallback meta description)</span>
            <textarea
              className={`${INPUT_CLASS} min-h-[70px] resize-y`}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              maxLength={400}
              rows={2}
            />
            <span className="text-[0.74rem] text-muted">{excerpt.trim().length}/400 characters — at least 40 needed to publish.</span>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Body</span>
            <textarea
              className={`${INPUT_CLASS} min-h-[420px] resize-y font-mono text-[0.84rem] leading-relaxed`}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={18}
            />
            <span className="text-[0.74rem] text-muted">
              {words} words · about {estimateReadingMinutes(body)} min read — at least 300 characters needed to publish.
            </span>
          </label>
        </div>
      </Card>

      <Card title="Cover image" description="Use a site image path such as /images/… or a Supabase storage file. Alt text is required before publishing.">
        <div className="grid gap-4 lg:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Cover image path or URL</span>
            <input
              className={`${INPUT_CLASS} font-mono text-[0.82rem]`}
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="/images/…"
              maxLength={400}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Cover image alt text</span>
            <input
              className={INPUT_CLASS}
              value={coverAlt}
              onChange={(e) => setCoverAlt(e.target.value)}
              placeholder="Describe what is in the image"
              maxLength={200}
            />
          </label>
        </div>
      </Card>

      <Card title="Author & metadata" description="Author details are shown on the article and in Article structured data.">
        <div className="grid gap-4 lg:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Author name</span>
            <input className={INPUT_CLASS} value={authorName} onChange={(e) => setAuthorName(e.target.value)} maxLength={80} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Author role</span>
            <input className={INPUT_CLASS} value={authorRole} onChange={(e) => setAuthorRole(e.target.value)} maxLength={80} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>SEO title (optional)</span>
            <input
              className={INPUT_CLASS}
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder={title}
              maxLength={70}
            />
            <span className="text-[0.74rem] text-muted">{seoTitle.length}/70 characters.</span>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Meta description (optional)</span>
            <input
              className={INPUT_CLASS}
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              placeholder={excerpt}
              maxLength={180}
            />
            <span className="text-[0.74rem] text-muted">{seoDescription.length}/180 characters.</span>
          </label>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-[0.84rem] text-charcoal">
          <span className={LABEL_CLASS}>Status</span>
          <select
            className="rounded-xl border border-line bg-white px-3 py-2 text-[0.84rem] text-ink outline-none focus:border-gold"
            value={status}
            onChange={(e) => setStatus(e.target.value === "published" ? "published" : "draft")}
          >
            <option value="draft">Draft — not public</option>
            <option value="published">Published — visible on /blog</option>
          </select>
        </label>
        <div className="flex items-center gap-2">
          {initial?.status === "published" ? (
            <Link
              href={`/blog/${initial.slug}`}
              target="_blank"
              className="rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink"
            >
              View live
            </Link>
          ) : null}
          <button
            type="button"
            onClick={save}
            disabled={pending}
            className="rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-charcoal disabled:opacity-50"
          >
            {pending ? "Saving…" : status === "published" ? "Save & publish" : "Save draft"}
          </button>
        </div>
      </div>
    </div>
  );
}
