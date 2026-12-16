export type SupabaseEnv = {
  url: string;
  anonKey: string;
  serviceKey: string;
  configured: boolean;
  adminConfigured: boolean;
};

/**
 * Reads Supabase configuration from the environment. Safe to call at module
 * scope: missing values simply report as `configured: false` so the marketing
 * site and previews keep rendering before credentials are supplied.
 */
export function getSupabaseEnv(): SupabaseEnv {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    ""
  ).trim();
  const serviceKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY ?? ""
  ).trim();
  return {
    url,
    anonKey,
    serviceKey,
    configured: Boolean(url && anonKey),
    adminConfigured: Boolean(url && serviceKey),
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv().configured;
}

export function isSupabaseAdminConfigured(): boolean {
  return getSupabaseEnv().adminConfigured;
}

export function getSiteUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  return configured || "http://localhost:3000";
}
