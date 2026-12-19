import { describe, expect, it } from "vitest";
import {
  ADMIN_ROLES,
  ROLE_LABELS,
  can,
  isAdminRole,
  normalizeRole,
  permissionsFor,
  roleRank,
  type AdminRole,
  type Permission,
} from "@/lib/admin-permissions";

const ALL_PERMISSIONS: Permission[] = [
  "overview",
  "users.view",
  "users.manage",
  "roles.manage",
  "websites.view",
  "websites.manage",
  "reports.view",
  "reports.manage",
  "templates.view",
  "templates.manage",
  "packages.view",
  "packages.manage",
  "discounts.view",
  "discounts.manage",
  "promotions.view",
  "promotions.manage",
  "payments.view",
  "payments.manage",
  "storage.view",
  "storage.manage",
  "settings.manage",
  "seo.view",
  "seo.manage",
  "blog.view",
  "blog.manage",
  "video.view",
  "video.manage",
  "audit.view",
];

describe("admin roles and permissions", () => {
  it("defines four admin roles plus ordinary members", () => {
    expect(ADMIN_ROLES).toEqual(["support", "moderator", "admin", "super_admin"]);
    expect(Object.keys(ROLE_LABELS).sort()).toEqual(["admin", "moderator", "super_admin", "support", "user"]);
    expect(isAdminRole("admin")).toBe(true);
    expect(isAdminRole("user")).toBe(false);
    expect(isAdminRole("root")).toBe(false);
  });

  it("gives ordinary users and unknown roles no permissions", () => {
    expect(permissionsFor("user")).toEqual([]);
    expect(permissionsFor("nonsense")).toEqual([]);
    expect(can("user", "overview")).toBe(false);
    expect(normalizeRole("SuperAdmin")).toBe("user");
    expect(normalizeRole(null)).toBe("user");
    expect(normalizeRole("moderator")).toBe("moderator");
  });

  it("scopes support to read-only access", () => {
    expect(can("support", "overview")).toBe(true);
    expect(can("support", "users.view")).toBe(true);
    expect(can("support", "payments.view")).toBe(true);
    expect(can("support", "users.manage")).toBe(false);
    expect(can("support", "payments.manage")).toBe(false);
    expect(can("support", "settings.manage")).toBe(false);
    expect(can("support", "audit.view")).toBe(false);
  });

  it("lets moderators manage websites, reports and media only", () => {
    expect(can("moderator", "websites.manage")).toBe(true);
    expect(can("moderator", "reports.manage")).toBe(true);
    expect(can("moderator", "storage.manage")).toBe(true);
    expect(can("moderator", "packages.manage")).toBe(false);
    expect(can("moderator", "users.manage")).toBe(false);
    expect(can("moderator", "discounts.manage")).toBe(false);
    expect(can("moderator", "roles.manage")).toBe(false);
  });

  it("gives admins catalogue, pricing, discount, payment and audit control but not role or settings control", () => {
    expect(can("admin", "packages.manage")).toBe(true);
    expect(can("admin", "templates.manage")).toBe(true);
    expect(can("admin", "discounts.manage")).toBe(true);
    expect(can("admin", "payments.manage")).toBe(true);
    expect(can("admin", "users.manage")).toBe(true);
    expect(can("admin", "audit.view")).toBe(true);
    expect(can("admin", "seo.manage")).toBe(true);
    expect(can("admin", "blog.manage")).toBe(true);
    expect(can("moderator", "seo.view")).toBe(false);
    expect(can("support", "blog.view")).toBe(false);
    expect(can("admin", "roles.manage")).toBe(false);
    expect(can("admin", "settings.manage")).toBe(false);
  });

  it("restricts the Video Studio to admins and super admins", () => {
    for (const role of ["user", "support", "moderator"] as AdminRole[]) {
      expect(can(role, "video.view")).toBe(false);
      expect(can(role, "video.manage")).toBe(false);
    }
    expect(can("admin", "video.view")).toBe(true);
    expect(can("admin", "video.manage")).toBe(true);
    expect(can("super_admin", "video.view")).toBe(true);
    expect(can("super_admin", "video.manage")).toBe(true);
  });

  it("keeps roles.manage and settings.manage exclusive to super admins", () => {
    const superOnly: Permission[] = ["roles.manage", "settings.manage"];
    for (const perm of superOnly) {
      expect(can("super_admin", perm)).toBe(true);
      for (const role of ["user", "support", "moderator", "admin"] as AdminRole[]) {
        expect(can(role, perm)).toBe(false);
      }
    }
    for (const perm of ALL_PERMISSIONS) {
      expect(can("super_admin", perm)).toBe(true);
    }
    expect(permissionsFor("super_admin").length).toBe(ALL_PERMISSIONS.length);
  });

  it("keeps the permission matrix strictly nested", () => {
    const chain: AdminRole[] = ["user", "support", "moderator", "admin", "super_admin"];
    for (let i = 0; i < chain.length - 1; i += 1) {
      const lower = new Set(permissionsFor(chain[i]));
      const upper = new Set(permissionsFor(chain[i + 1]));
      for (const perm of lower) expect(upper.has(perm)).toBe(true);
      expect(upper.size).toBeGreaterThan(lower.size);
    }
  });

  it("ranks roles for hierarchy checks", () => {
    expect(roleRank("user")).toBe(0);
    expect(roleRank("support")).toBe(1);
    expect(roleRank("moderator")).toBe(2);
    expect(roleRank("admin")).toBe(3);
    expect(roleRank("super_admin")).toBe(4);
    expect(roleRank("admin")).toBeGreaterThan(roleRank("moderator"));
    expect(roleRank("unknown")).toBe(0);
  });
});
