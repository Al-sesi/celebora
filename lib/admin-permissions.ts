export type AdminRole = "user" | "support" | "moderator" | "admin" | "super_admin";

export const ADMIN_ROLES: Exclude<AdminRole, "user">[] = ["support", "moderator", "admin", "super_admin"];

export const ROLE_LABELS: Record<AdminRole, string> = {
  user: "Member",
  support: "Support",
  moderator: "Moderator",
  admin: "Admin",
  super_admin: "Super Admin",
};

export type Permission =
  | "overview"
  | "users.view"
  | "users.manage"
  | "roles.manage"
  | "websites.view"
  | "websites.manage"
  | "reports.view"
  | "reports.manage"
  | "templates.view"
  | "templates.manage"
  | "packages.view"
  | "packages.manage"
  | "discounts.view"
  | "discounts.manage"
  | "promotions.view"
  | "promotions.manage"
  | "payments.view"
  | "payments.manage"
  | "storage.view"
  | "storage.manage"
  | "video.view"
  | "video.manage"
  | "settings.manage"
  | "seo.view"
  | "seo.manage"
  | "blog.view"
  | "blog.manage"
  | "audit.view";

const SUPPORT: Permission[] = [
  "overview",
  "users.view",
  "websites.view",
  "reports.view",
  "templates.view",
  "packages.view",
  "payments.view",
  "storage.view",
];

const MODERATOR: Permission[] = [
  ...SUPPORT,
  "websites.manage",
  "reports.manage",
  "storage.manage",
];

const ADMIN: Permission[] = [
  ...MODERATOR,
  "users.manage",
  "templates.manage",
  "packages.manage",
  "discounts.view",
  "discounts.manage",
  "promotions.view",
  "promotions.manage",
  "payments.manage",
  "seo.view",
  "seo.manage",
  "blog.view",
  "blog.manage",
  "video.view",
  "video.manage",
  "audit.view",
];

const SUPER_ADMIN: Permission[] = [...ADMIN, "roles.manage", "settings.manage"];

const MATRIX: Record<AdminRole, Set<Permission>> = {
  user: new Set(),
  support: new Set(SUPPORT),
  moderator: new Set(MODERATOR),
  admin: new Set(ADMIN),
  super_admin: new Set(SUPER_ADMIN),
};

export function isAdminRole(role: unknown): role is Exclude<AdminRole, "user"> {
  return typeof role === "string" && ADMIN_ROLES.includes(role as Exclude<AdminRole, "user">);
}

export function normalizeRole(role: unknown): AdminRole {
  return typeof role === "string" && role in MATRIX ? (role as AdminRole) : "user";
}

export function can(role: unknown, permission: Permission): boolean {
  const normalized = normalizeRole(role);
  return MATRIX[normalized].has(permission);
}

export function permissionsFor(role: unknown): Permission[] {
  return Array.from(MATRIX[normalizeRole(role)]);
}

/** Hierarchical comparison used to stop lower roles editing higher roles. */
export function roleRank(role: unknown): number {
  const order: AdminRole[] = ["user", "support", "moderator", "admin", "super_admin"];
  return order.indexOf(normalizeRole(role));
}
