"use client";

import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { INPUT_CLASS, LABEL_CLASS } from "@/components/admin/AdminKit";
import { Toggle } from "@/components/editor/ui";
import { saveTemplate } from "@/lib/actions/admin-templates";
import { occasionCategories } from "@/lib/occasions";
import { slugify } from "@/lib/slug";
import { TEMPLATES } from "@/lib/templates";

export type TemplateFormValues = {
  id: string | null;
  slug: string;
  name: string;
  style: string;
  baseSlug: string;
  description: string;
  features: string[];
  imagePath: string;
  imagePreview: string;
  accent: string;
  categories: string[];
  packageSlugs: string[];
  active: boolean;
  featured: boolean;
  sortOrder: number;
};

export function TemplateForm({
  initial,
  packages,
}: {
  initial: TemplateFormValues;
  packages: { slug: string; name: string }[];
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [baseSlug, setBaseSlug] = useState(initial.baseSlug);
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.slug));
  const [name, setName] = useState(initial.name);
  const [style, setStyle] = useState(initial.style);
  const [description, setDescription] = useState(initial.description);
  const [featuresText, setFeaturesText] = useState(initial.features.join("\n"));
  const [imageUrl, setImageUrl] = useState(initial.imagePath);
  const [uploadPreview, setUploadPreview] = useState("");
  const [accent, setAccent] = useState(initial.accent);
  const [categories, setCategories] = useState<string[]>(initial.categories);
  const [packageSlugs, setPackageSlugs] = useState<string[]>(initial.packageSlugs);
  const [active, setActive] = useState(initial.active);
  const [featured, setFeatured] = useState(initial.featured);
  const [sortOrder, setSortOrder] = useState(String(initial.sortOrder));
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const baseDef = TEMPLATES.find((t) => t.slug === baseSlug) ?? TEMPLATES[0];
  const previewSrc = uploadPreview || initial.imagePreview || baseDef.image;
  const isNew = !initial.id;

  function handleBaseChange(nextSlug: string) {
    setBaseSlug(nextSlug);
    const def = TEMPLATES.find((t) => t.slug === nextSlug);
    if (!def) return;
    if (isNew) {
      if (!name) setName(def.name);
      setStyle(def.style);
      setDescription(def.description);
      setAccent(def.accent);
      setFeaturesText(def.features.join("\n"));
      if (!slugTouched) setSlug(slugify(name || def.name));
      if (categories.length === 0) setCategories(def.categories);
    }
  }

  function handleNameChange(value: string) {
    setName(value);
    if (!slugTouched && isNew) setSlug(slugify(value));
  }

  function toggleFrom(list: string[], value: string): string[] {
    return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
  }

  async function handleUpload(file: File) {
    setUploading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: form });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; path?: string; url?: string | null; error?: string } | null;
      if (!res.ok || !data?.ok || !data.path) {
        setError(data?.error ?? "The image could not be uploaded.");
        return;
      }
      setImageUrl(data.path);
      setUploadPreview(data.url ?? "");
      if (fileRef.current) fileRef.current.value = "";
    } catch {
      setError("The image could not be uploaded. Check your connection and try again.");
    } finally {
      setUploading(false);
    }
  }

  function submit() {
    setError("");
    if (!name.trim()) {
      setError("Give the template a name.");
      return;
    }
    startTransition(async () => {
      const res = await saveTemplate({
        id: initial.id,
        slug: slug.trim() || name,
        name,
        style,
        baseSlug,
        description,
        features: featuresText.split("\n").map((line) => line.trim()).filter(Boolean),
        imageUrl,
        accent,
        categories,
        packageSlugs,
        active,
        featured,
        sortOrder: Number(sortOrder) || 0,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push("/admin/templates");
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="grid gap-5 lg:grid-cols-[1fr_360px]"
    >
      <div className="flex min-w-0 flex-col gap-5">
        <section className="rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
          <h2 className="font-display text-[1.25rem] text-ink">Design & naming</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className={LABEL_CLASS}>Base design</span>
              <select value={baseSlug} onChange={(e) => handleBaseChange(e.target.value)} className={INPUT_CLASS}>
                {TEMPLATES.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.name} — {t.style}
                  </option>
                ))}
              </select>
              <span className="text-[0.74rem] text-muted">The built-in layout this catalogue entry renders.</span>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={LABEL_CLASS}>Name</span>
              <input value={name} onChange={(e) => handleNameChange(e.target.value)} className={INPUT_CLASS} placeholder="e.g. Aurelia Noir" maxLength={80} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={LABEL_CLASS}>Link slug</span>
              <input
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                className={INPUT_CLASS}
                placeholder="aurelia-noir"
                maxLength={64}
              />
              <span className="text-[0.74rem] text-muted">Used in /templates/&lt;slug&gt;. Lowercase letters, numbers and hyphens.</span>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={LABEL_CLASS}>Style label</span>
              <input value={style} onChange={(e) => setStyle(e.target.value)} className={INPUT_CLASS} placeholder="Luxury" maxLength={60} />
            </label>
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className={LABEL_CLASS}>Description</span>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} className={`${INPUT_CLASS} min-h-[96px]`} maxLength={600} />
            </label>
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className={LABEL_CLASS}>Included features (one per line)</span>
              <textarea
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                className={`${INPUT_CLASS} min-h-[120px]`}
                placeholder={"One beautifully designed website\nRSVP and guest messages"}
              />
            </label>
          </div>
        </section>

        <section className="rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
          <h2 className="font-display text-[1.25rem] text-ink">Catalogue placement</h2>
          <div className="mt-4 flex flex-col gap-4">
            <div>
              <p className={LABEL_CLASS}>Occasions</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {occasionCategories.map((category) => {
                  const checked = categories.includes(category.slug);
                  return (
                    <button
                      key={category.slug}
                      type="button"
                      aria-pressed={checked}
                      onClick={() => setCategories(toggleFrom(categories, category.slug))}
                      className={`rounded-full border px-3.5 py-1.5 text-[0.8rem] font-medium transition ${
                        checked ? "border-ink bg-ink text-ivory" : "border-line bg-white text-charcoal hover:border-ink"
                      }`}
                    >
                      {category.shortTitle}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <p className={LABEL_CLASS}>Package access</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {packages.map((pkg) => {
                  const checked = packageSlugs.includes(pkg.slug);
                  return (
                    <button
                      key={pkg.slug}
                      type="button"
                      aria-pressed={checked}
                      onClick={() => setPackageSlugs(toggleFrom(packageSlugs, pkg.slug))}
                      className={`rounded-full border px-3.5 py-1.5 text-[0.8rem] font-medium transition ${
                        checked ? "border-gold bg-blush-soft text-gold-deep" : "border-line bg-white text-charcoal hover:border-ink"
                      }`}
                    >
                      {pkg.name}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[0.74rem] text-muted">
                Leave all unselected to include this design in every package (subject to each package&apos;s design allowance).
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Toggle checked={active} onChange={setActive} label="Active" hint="Visible on the public templates pages and available in the editor." />
              <Toggle checked={featured} onChange={setFeatured} label="Featured" hint="Highlighted in the catalogue where featured designs appear." />
            </div>
            <label className="flex max-w-[220px] flex-col gap-1.5">
              <span className={LABEL_CLASS}>Sort order</span>
              <input type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className={INPUT_CLASS} />
              <span className="text-[0.74rem] text-muted">Lower numbers appear first.</span>
            </label>
          </div>
        </section>
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        <section className="rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
          <h2 className="font-display text-[1.25rem] text-ink">Preview image</h2>
          <div className="relative mt-4 aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-cream">
            <Image src={previewSrc} alt="" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </div>
          <div className="mt-4 flex flex-col gap-3">
            <label className="flex flex-col gap-1.5">
              <span className={LABEL_CLASS}>Image URL or uploaded path</span>
              <input
                value={imageUrl}
                onChange={(e) => {
                  setImageUrl(e.target.value);
                  setUploadPreview("");
                }}
                className={INPUT_CLASS}
                placeholder="https://… or leave blank for the base design image"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUpload(file);
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center justify-center rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink disabled:opacity-50"
              >
                {uploading ? "Uploading…" : "Upload image"}
              </button>
              {imageUrl ? (
                <button
                  type="button"
                  onClick={() => {
                    setImageUrl("");
                    setUploadPreview("");
                  }}
                  className="text-[0.78rem] font-medium text-muted hover:text-ink"
                >
                  Clear image
                </button>
              ) : null}
            </div>
            <label className="flex flex-col gap-1.5">
              <span className={LABEL_CLASS}>Accent colour</span>
              <input value={accent} onChange={(e) => setAccent(e.target.value)} className={INPUT_CLASS} placeholder="#c3a05b" maxLength={9} />
            </label>
          </div>
        </section>

        <section className="rounded-[1.4rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)]">
          {error ? (
            <p role="alert" className="mb-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-[0.82rem] text-red-700">
              {error}
            </p>
          ) : null}
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={pending || uploading}
              className="inline-flex items-center justify-center rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-5 py-2.5 text-[0.82rem] font-semibold text-ink shadow-[var(--shadow-gold)] transition hover:brightness-[1.04] disabled:pointer-events-none disabled:opacity-50"
            >
              {pending ? "Saving…" : isNew ? "Create template" : "Save changes"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/admin/templates")}
              className="rounded-full border border-line bg-white px-4 py-2.5 text-[0.82rem] font-medium text-ink transition hover:border-ink"
            >
              Cancel
            </button>
          </div>
        </section>
      </div>
    </form>
  );
}
