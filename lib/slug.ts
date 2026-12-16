export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 64)
    .replace(/-+$/g, "");
}

export const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "auth",
  "create",
  "dashboard",
  "help",
  "login",
  "logout",
  "new",
  "preview",
  "pricing",
  "register",
  "reset-password",
  "settings",
  "share",
  "sites",
  "templates",
  "occasions",
  "unlock",
  "upload",
  "w",
  "forgot-password",
  "verify-email",
  "template-preview",
]);

export function validateSlug(slug: string): string | null {
  if (!slug) return "Choose a link for your website.";
  if (slug.length < 3) return "Use at least 3 characters.";
  if (slug.length > 64) return "Keep the link under 64 characters.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return "Use lowercase letters, numbers and single hyphens only.";
  }
  if (RESERVED_SLUGS.has(slug)) return "That link is reserved. Please choose another.";
  return null;
}
