// Generates supabase/migrations/0010_blog_seed.sql from lib/blog-seed.ts.
// Run: node scripts/blog-seed-sql.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { BLOG_SEED_ARTICLES, BLOG_SEED_CATEGORIES } from "../lib/blog-seed.ts";

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, "../supabase/migrations/0010_blog_seed.sql");

function lit(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

function dollar(value) {
  const tag = "$body$";
  if (String(value).includes(tag)) throw new Error("Seed body contains the dollar-quote tag");
  return `${tag}${value}${tag}`;
}

const lines = [];
lines.push("-- Editorial seed content for the blog. All ten articles are inserted as");
lines.push("-- DRAFTS: an admin reviews and publishes each one from Admin -> Blog.");
lines.push("-- Safe to re-run: rows are matched by slug and existing rows are left alone.");
lines.push("");

lines.push("insert into public.blog_categories (slug, name, description, sort_order) values");
lines.push(
  BLOG_SEED_CATEGORIES.map(
    (c) => `  (${lit(c.slug)}, ${lit(c.name)}, ${lit(c.description)}, ${c.sortOrder})`,
  ).join(",\n") + "\non conflict (slug) do nothing;",
);
lines.push("");

for (const a of BLOG_SEED_ARTICLES) {
  lines.push(`insert into public.blog_articles`);
  lines.push(`  (slug, title, excerpt, body, category_id, cover_image, cover_alt, author_name, author_role, seo_title, seo_description, status)`);
  lines.push(`values (`);
  lines.push(`  ${lit(a.slug)},`);
  lines.push(`  ${lit(a.title)},`);
  lines.push(`  ${lit(a.excerpt)},`);
  lines.push(`  ${dollar(a.body)},`);
  lines.push(`  (select id from public.blog_categories where slug = ${lit(a.categorySlug)}),`);
  lines.push(`  ${lit(a.coverImage)},`);
  lines.push(`  ${lit(a.coverAlt)},`);
  lines.push(`  ${lit(a.authorName)},`);
  lines.push(`  ${lit(a.authorRole)},`);
  lines.push(`  ${lit(a.seoTitle)},`);
  lines.push(`  ${lit(a.seoDescription)},`);
  lines.push(`  'draft'`);
  lines.push(`)`);
  lines.push(`on conflict (slug) do nothing;`);
  lines.push("");
}

writeFileSync(out, lines.join("\n"), "utf8");
console.log(`Wrote ${BLOG_SEED_ARTICLES.length} articles and ${BLOG_SEED_CATEGORIES.length} categories to ${out}`);
