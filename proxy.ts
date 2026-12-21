import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseEnv } from "@/lib/supabase/env";

const PROTECTED_PREFIXES = ["/dashboard", "/create", "/admin"];
const AUTH_ONLY_PAGES = ["/login", "/register", "/forgot-password"];

function copyCookies(from: NextResponse, to: NextResponse) {
  for (const cookie of from.cookies.getAll()) {
    to.cookies.set(cookie);
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  const isAuthOnly = AUTH_ONLY_PAGES.includes(pathname);

  // Public pages (marketing, published celebrations, guest APIs) never need the
  // session, so they skip the Supabase Auth round-trip entirely.
  if (!isProtected && !isAuthOnly) {
    const response = NextResponse.next({ request });
    // Password-unlocked celebration sites must never be stored by the service worker.
    if (pathname.startsWith("/w/")) {
      const hasUnlockCookie = request.cookies
        .getAll()
        .some((cookie) => cookie.name.startsWith("celebora_site_") || cookie.name.startsWith("celebora_gallery_"));
      if (hasUnlockCookie) response.headers.set("X-Celebora-Cache", "no-store");
    }
    return response;
  }

  const hasSessionCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("auth-token"));

  if (!hasSessionCookie) {
    if (isProtected && request.method === "GET") {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/login";
      redirectUrl.search = "";
      redirectUrl.searchParams.set("next", `${pathname}${search ?? ""}`);
      return NextResponse.redirect(redirectUrl);
    }
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
  const { url, anonKey, configured } = getSupabaseEnv();
  if (!configured) return response;

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  let user = null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch {
    user = null;
  }

  if (!user && isProtected && request.method === "GET") {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.search = "";
    redirectUrl.searchParams.set("next", `${pathname}${search ?? ""}`);
    const redirect = NextResponse.redirect(redirectUrl);
    copyCookies(response, redirect);
    return redirect;
  }

  if (user && isAuthOnly && request.method === "GET") {
    const redirect = NextResponse.redirect(new URL("/dashboard", request.url));
    copyCookies(response, redirect);
    return redirect;
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|css|js|map|txt|xml)$).*)",
  ],
};
