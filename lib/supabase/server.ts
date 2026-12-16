import "server-only";

import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabaseEnv } from "./env";

export class SupabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local (see supabase/README.md).",
    );
    this.name = "SupabaseNotConfiguredError";
  }
}

/** Request-scoped Supabase client that acts as the signed-in user (RLS enforced). */
export async function createSupabaseServerClient(): Promise<SupabaseClient> {
  const { url, anonKey, configured } = getSupabaseEnv();
  if (!configured) throw new SupabaseNotConfiguredError();

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component render: proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

/** Service-role client. Server-side only — bypasses RLS. Never send to the browser. */
export function createSupabaseAdminClient(): SupabaseClient {
  const { url, serviceKey, adminConfigured } = getSupabaseEnv();
  if (!adminConfigured) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not configured. It is required for public site rendering, RSVPs, guest uploads and signed media URLs.",
    );
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Returns the signed-in auth user for the current request, or null. */
export async function getAuthUser(): Promise<User | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user;
  } catch {
    return null;
  }
}
