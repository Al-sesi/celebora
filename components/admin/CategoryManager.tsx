"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, INPUT_CLASS, LABEL_CLASS } from "@/components/admin/AdminKit";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { Notice } from "@/components/editor/ui";
import { deleteCategory, saveCategory } from "@/lib/actions/admin-blog";

export type CategoryRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
  articleCount: number;
};

function CategoryEditRow({ category }: { category: CategoryRow }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [name, setName] = useState(category.name);
  const [slug, setSlug] = useState(category.slug);
  const [description, setDescription] = useState(category.description);
  const [sortOrder, setSortOrder] = useState(String(category.sortOrder));

  function save() {
    setNotice(null);
    startTransition(async () => {
      const result = await saveCategory({ id: category.id, name, slug, description, sortOrder: Number(sortOrder) || 0 });
      if (!result.ok) {
        setNotice({ ok: false, text: result.error || "The category could not be saved." });
        return;
      }
      setNotice({ ok: true, text: "Saved." });
      router.refresh();
    });
  }

  return (
    <div className="rounded-xl border border-line bg-ivory/40 p-4">
      <div className="grid gap-3 lg:grid-cols-[1fr_0.8fr_0.35fr_1.2fr_auto] lg:items-end">
        <label className="flex flex-col gap-1.5">
          <span className={LABEL_CLASS}>Name</span>
          <input className={INPUT_CLASS} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={LABEL_CLASS}>Slug</span>
          <input className={`${INPUT_CLASS} font-mono text-[0.8rem]`} value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} maxLength={60} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={LABEL_CLASS}>Order</span>
          <input className={INPUT_CLASS} type="number" min={0} max={999} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={LABEL_CLASS}>Description</span>
          <input className={INPUT_CLASS} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={240} />
        </label>
        <div className="flex items-center gap-2 lg:pb-0.5">
          <button
            type="button"
            onClick={save}
            disabled={pending}
            className="rounded-full bg-ink px-4 py-2 text-[0.8rem] font-medium text-ivory transition-colors hover:bg-charcoal disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save"}
          </button>
          <ConfirmAction
            run={deleteCategory.bind(null, category.id)}
            confirm={`Delete the category "${category.name}"? Its ${category.articleCount} article${category.articleCount === 1 ? "" : "s"} stay published without a category.`}
            tone="danger"
          >
            Delete
          </ConfirmAction>
        </div>
      </div>
      {notice ? (
        <div className="mt-3">
          <Notice ok={notice.ok} text={notice.text} />
        </div>
      ) : null}
      <p className="mt-2 text-[0.74rem] text-muted">
        {category.articleCount} article{category.articleCount === 1 ? "" : "s"}
      </p>
    </div>
  );
}

export function CategoryManager({ categories }: { categories: CategoryRow[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState(String(categories.length + 1));

  function add() {
    setNotice(null);
    startTransition(async () => {
      const result = await saveCategory({ name, slug, description, sortOrder: Number(sortOrder) || 0 });
      if (!result.ok) {
        setNotice({ ok: false, text: result.error || "The category could not be created." });
        return;
      }
      setName("");
      setSlug("");
      setDescription("");
      setNotice({ ok: true, text: "Category added." });
      router.refresh();
    });
  }

  return (
    <Card title="Article categories" description="Categories group articles on /blog. Deleting a category never deletes its articles.">
      <div className="flex flex-col gap-3">
        {notice ? <Notice ok={notice.ok} text={notice.text} /> : null}
        {categories.length === 0 ? (
          <p className="text-[0.84rem] text-muted">No categories yet. Add the first one below.</p>
        ) : (
          categories.map((category) => <CategoryEditRow key={category.id} category={category} />)
        )}

        <div className="rounded-xl border border-dashed border-line p-4">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted">Add a category</p>
          <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_0.8fr_0.35fr_1.2fr_auto] lg:items-end">
            <label className="flex flex-col gap-1.5">
              <span className={LABEL_CLASS}>Name</span>
              <input className={INPUT_CLASS} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Planning tips" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={LABEL_CLASS}>Slug (optional)</span>
              <input className={`${INPUT_CLASS} font-mono text-[0.8rem]`} value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} maxLength={60} placeholder="planning-tips" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={LABEL_CLASS}>Order</span>
              <input className={INPUT_CLASS} type="number" min={0} max={999} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={LABEL_CLASS}>Description</span>
              <input className={INPUT_CLASS} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={240} />
            </label>
            <button
              type="button"
              onClick={add}
              disabled={pending}
              className="rounded-full bg-ink px-5 py-2.5 text-[0.8rem] font-medium text-ivory transition-colors hover:bg-charcoal disabled:opacity-50"
            >
              {pending ? "Adding…" : "Add"}
            </button>
          </div>
        </div>
      </div>
    </Card>
  );
}
