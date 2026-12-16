export function safeNextPath(value: string | null | undefined): string {
  const raw = (value ?? "").trim();
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  if (raw.includes("\\") || /[\u0000-\u001f\u007f]/.test(raw)) return "/dashboard";
  return raw;
}

export type OAuthProfileInfo = {
  fullName: string | null;
  email: string | null;
  avatarUrl: string | null;
  provider: string | null;
  providerAccountId: string | null;
  isGoogle: boolean;
};

type ProfileLike = {
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
  app_metadata?: Record<string, unknown> | null;
  identities?: ReadonlyArray<{
    provider?: string | null;
    provider_id?: string | null;
    identity_data?: Record<string, unknown> | null;
  }> | null;
};

function cleanString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function cleanHttpUrl(value: unknown): string | null {
  const text = cleanString(value);
  if (!text) return null;
  return /^https?:\/\//i.test(text) ? text : null;
}

export function extractOAuthProfile(user: ProfileLike): OAuthProfileInfo {
  const meta = user.user_metadata ?? {};
  const appMeta = user.app_metadata ?? {};
  const identities = user.identities ?? [];
  const googleIdentity = identities.find((identity) => identity?.provider === "google");
  const googleData = googleIdentity?.identity_data ?? {};
  const isGoogle = Boolean(googleIdentity) || cleanString(appMeta.provider) === "google";
  const fullName =
    cleanString(meta.full_name) ??
    cleanString(meta.name) ??
    cleanString(googleData.full_name) ??
    cleanString(googleData.name);
  const avatarUrl =
    cleanHttpUrl(meta.avatar_url) ??
    cleanHttpUrl(meta.picture) ??
    cleanHttpUrl(googleData.avatar_url) ??
    cleanHttpUrl(googleData.picture);
  const provider = cleanString(appMeta.provider) ?? cleanString(identities[0]?.provider);
  const providerAccountId = isGoogle
    ? cleanString(googleIdentity?.provider_id) ??
      cleanString(googleData.sub) ??
      cleanString(meta.sub) ??
      cleanString(meta.provider_id)
    : cleanString(identities[0]?.provider_id) ?? cleanString(identities[0]?.identity_data?.sub);
  return {
    fullName,
    email: cleanString(user.email),
    avatarUrl,
    provider,
    providerAccountId,
    isGoogle,
  };
}

export type ProfileSyncSnapshot = {
  full_name?: string | null;
  avatar_url?: string | null;
  auth_provider?: string | null;
  provider_account_id?: string | null;
} | null;

export function buildProfileSyncPatch(
  existing: ProfileSyncSnapshot,
  info: OAuthProfileInfo,
  includeProviderColumns = true,
): Record<string, string> {
  const patch: Record<string, string> = {};

  const existingName = cleanString(existing?.full_name);
  if (!existingName) {
    const name = info.fullName ?? cleanString(info.email?.split("@")[0]);
    if (name) patch.full_name = name;
  }

  const existingAvatar = cleanString(existing?.avatar_url);
  if (!existingAvatar && info.avatarUrl) patch.avatar_url = info.avatarUrl;

  if (includeProviderColumns) {
    if (info.provider && !cleanString(existing?.auth_provider)) patch.auth_provider = info.provider;
    if (info.providerAccountId && !cleanString(existing?.provider_account_id)) {
      patch.provider_account_id = info.providerAccountId;
    }
  }

  return patch;
}

export type AuthCallbackNotice = { message: string; tone: "error" | "notice" };

export function describeAuthCallbackError(params: {
  error?: string | null;
  error_code?: string | null;
  error_description?: string | null;
}): AuthCallbackNotice | null {
  const error = cleanString(params.error)?.toLowerCase() ?? null;
  const code = cleanString(params.error_code)?.toLowerCase() ?? null;
  const description = cleanString(params.error_description)?.toLowerCase() ?? "";
  if (!error && !code) return null;

  const signal = `${error ?? ""} ${code ?? ""} ${description}`;
  if (
    error === "cancelled" ||
    error === "canceled" ||
    signal.includes("access_denied") ||
    signal.includes("user_cancelled") ||
    /\bcancel/.test(signal)
  ) {
    return {
      message: "Google sign-in was cancelled. You can try again or continue with email.",
      tone: "notice",
    };
  }
  if (error === "auth") {
    return {
      message: "That sign-in link is invalid or has expired. Please try again.",
      tone: "error",
    };
  }
  if (
    error === "google" ||
    signal.includes("provider is not enabled") ||
    signal.includes("unsupported provider") ||
    signal.includes("validation_failed")
  ) {
    return {
      message: "Google sign-in is not available right now. Please continue with email or try again shortly.",
      tone: "error",
    };
  }
  return {
    message: "We couldn't complete that sign-in. Please try again or continue with email.",
    tone: "error",
  };
}
