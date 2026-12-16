import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/supabase/env";
import { safeNextPath } from "@/lib/auth-utils";
import { sendProviderWelcome, syncProfileAfterAuth } from "@/lib/auth-profile";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = safeNextPath(searchParams.get("next"));
  const siteUrl = getSiteUrl();

  const failure = (reason: string) => {
    const params = new URLSearchParams({ error: reason });
    if (next !== "/dashboard") params.set("next", next);
    return NextResponse.redirect(new URL(`/login?${params.toString()}`, siteUrl));
  };

  if (!code && !(tokenHash && type)) {
    const providerSignal = [
      searchParams.get("error") ?? "",
      searchParams.get("error_code") ?? "",
      searchParams.get("error_description") ?? "",
    ]
      .join(" ")
      .toLowerCase();
    if (
      providerSignal.includes("access_denied") ||
      providerSignal.includes("cancel") ||
      providerSignal.includes("denied")
    ) {
      return failure("access_denied");
    }
    if (searchParams.get("error") || searchParams.get("error_code")) {
      return failure("google");
    }
    return failure("auth");
  }

  try {
    const supabase = await createSupabaseServerClient();

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) return failure("auth");
    } else if (tokenHash && type) {
      const allowedTypes = ["signup", "email", "recovery", "magiclink", "invite", "email_change"];
      if (!allowedTypes.includes(type)) return failure("auth");
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        type: type as any,
      });
      if (error) return failure("auth");
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        await syncProfileAfterAuth(user);
        await sendProviderWelcome(user);
      }
    } catch {
      // Profile sync is best-effort; a provider hiccup must not block sign-in.
    }

    const target = new URL(next, siteUrl);
    return NextResponse.redirect(target);
  } catch {
    return failure("auth");
  }
}
