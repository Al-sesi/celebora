import { describe, expect, it } from "vitest";
import {
  buildProfileSyncPatch,
  describeAuthCallbackError,
  extractOAuthProfile,
  safeNextPath,
} from "@/lib/auth-utils";

describe("safeNextPath", () => {
  it("keeps internal paths and query strings", () => {
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
    expect(safeNextPath("/dashboard/websites/123?tab=design")).toBe("/dashboard/websites/123?tab=design");
  });

  it("falls back for external, protocol-relative, backslash and empty values", () => {
    expect(safeNextPath("https://evil.example")).toBe("/dashboard");
    expect(safeNextPath("//evil.example")).toBe("/dashboard");
    expect(safeNextPath("/\\evil.example")).toBe("/dashboard");
    expect(safeNextPath("/dashboard\nSet-Cookie: x")).toBe("/dashboard");
    expect(safeNextPath("")).toBe("/dashboard");
    expect(safeNextPath(null)).toBe("/dashboard");
    expect(safeNextPath(undefined)).toBe("/dashboard");
  });
});

describe("extractOAuthProfile", () => {
  it("reads full name, email, picture and Google identifier from a Google account", () => {
    const info = extractOAuthProfile({
      email: "ada@example.com",
      app_metadata: { provider: "google" },
      user_metadata: { full_name: "Ada Lovelace", avatar_url: "https://lh3.googleusercontent.com/a/photo" },
      identities: [
        {
          provider: "google",
          provider_id: "109876543210987654321",
          identity_data: { sub: "109876543210987654321", email: "ada@example.com", email_verified: true },
        },
      ],
    });
    expect(info).toEqual({
      fullName: "Ada Lovelace",
      email: "ada@example.com",
      avatarUrl: "https://lh3.googleusercontent.com/a/photo",
      provider: "google",
      providerAccountId: "109876543210987654321",
      isGoogle: true,
    });
  });

  it("falls back to `name`/`picture` metadata and rejects non-http picture values", () => {
    const info = extractOAuthProfile({
      email: "grace@example.com",
      app_metadata: { provider: "google" },
      user_metadata: { name: "Grace Hopper", picture: "javascript:alert(1)" },
      identities: [{ provider: "google", provider_id: "42", identity_data: { sub: "42" } }],
    });
    expect(info.fullName).toBe("Grace Hopper");
    expect(info.avatarUrl).toBeNull();
    expect(info.providerAccountId).toBe("42");
  });

  it("handles email/password accounts without Google identities", () => {
    const info = extractOAuthProfile({
      email: "linus@example.com",
      app_metadata: { provider: "email" },
      user_metadata: { full_name: "Linus" },
      identities: [{ provider: "email", provider_id: "user-uuid", identity_data: { sub: "user-uuid" } }],
    });
    expect(info.isGoogle).toBe(false);
    expect(info.provider).toBe("email");
    expect(info.fullName).toBe("Linus");
    expect(info.avatarUrl).toBeNull();
  });
});

describe("buildProfileSyncPatch", () => {
  const google = {
    fullName: "Ada Lovelace",
    email: "ada@example.com",
    avatarUrl: "https://lh3.googleusercontent.com/a/photo",
    provider: "google",
    providerAccountId: "109876543210987654321",
    isGoogle: true,
  };

  it("fills an empty profile with Google details", () => {
    expect(buildProfileSyncPatch({ full_name: "", avatar_url: null, auth_provider: null }, google)).toEqual({
      full_name: "Ada Lovelace",
      avatar_url: "https://lh3.googleusercontent.com/a/photo",
      auth_provider: "google",
      provider_account_id: "109876543210987654321",
    });
  });

  it("never overwrites an existing name, avatar or provider link", () => {
    const patch = buildProfileSyncPatch(
      {
        full_name: "Ada Byron",
        avatar_url: "https://cdn.example.com/custom.jpg",
        auth_provider: "google",
        provider_account_id: "109876543210987654321",
      },
      google,
    );
    expect(patch).toEqual({});
  });

  it("omits provider columns when the migration is not applied", () => {
    expect(buildProfileSyncPatch(null, google, false)).toEqual({
      full_name: "Ada Lovelace",
      avatar_url: "https://lh3.googleusercontent.com/a/photo",
    });
  });

  it("falls back to the email local part when no name is provided", () => {
    const patch = buildProfileSyncPatch(null, { ...google, fullName: null }, false);
    expect(patch.full_name).toBe("ada");
  });
});

describe("describeAuthCallbackError", () => {
  it("returns null when there is no error", () => {
    expect(describeAuthCallbackError({})).toBeNull();
    expect(describeAuthCallbackError({ error: null, error_code: null })).toBeNull();
  });

  it("treats a cancelled / denied Google consent as a friendly notice", () => {
    for (const input of [
      { error: "access_denied" },
      { error_code: "access_denied", error_description: "User denied access" },
      { error: "cancelled" },
      { error: "server_error", error_description: "user_cancelled" },
    ]) {
      const notice = describeAuthCallbackError(input);
      expect(notice?.tone).toBe("notice");
      expect(notice?.message).toContain("cancelled");
    }
  });

  it("explains an invalid or expired sign-in link", () => {
    const notice = describeAuthCallbackError({ error: "auth" });
    expect(notice?.tone).toBe("error");
    expect(notice?.message).toContain("invalid or has expired");
  });

  it("explains an unavailable Google provider without leaking provider internals", () => {
    const notice = describeAuthCallbackError({ error: "google" });
    expect(notice?.tone).toBe("error");
    expect(notice?.message).toContain("Google sign-in is not available");
    expect(describeAuthCallbackError({ error: "server_error", error_description: "Provider is not enabled" })?.message).toContain(
      "not available",
    );
  });

  it("uses a generic message for any other failure", () => {
    const notice = describeAuthCallbackError({ error: "unexpected_failure" });
    expect(notice?.tone).toBe("error");
    expect(notice?.message).toContain("couldn't complete");
  });
});
