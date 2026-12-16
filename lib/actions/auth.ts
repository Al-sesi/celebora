"use server";

import { createSupabaseServerClient, getAuthUser } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/supabase/env";
import { sendEmail } from "@/lib/email";
import { safeNextPath } from "@/lib/auth-utils";

export type AuthResult = {
  ok: boolean;
  error?: string;
  code?: string;
  notice?: string;
  redirectTo?: string;
  url?: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function friendlyAuthError(message: string | undefined): { error: string; code?: string } {
  const text = (message ?? "").toLowerCase();
  if (text.includes("invalid login credentials")) return { error: "Incorrect email or password.", code: "invalid_credentials" };
  if (text.includes("email not confirmed")) {
    return { error: "Please verify your email address before signing in. Check your inbox for the verification link.", code: "email_not_confirmed" };
  }
  if (text.includes("already registered") || text.includes("already been registered")) {
    return { error: "An account with this email already exists. Try signing in instead.", code: "already_exists" };
  }
  if (text.includes("provider is not enabled") || text.includes("unsupported provider")) {
    return { error: "Google sign-in is not available right now. Please continue with email.", code: "google_unavailable" };
  }
  if (text.includes("identity is already linked") || text.includes("already linked") || text.includes("multiple identities")) {
    return {
      error: "This email is already linked to another sign-in method. Use the method you originally signed up with, or reset your password.",
      code: "identity_conflict",
    };
  }
  if (text.includes("rate limit") || text.includes("too many")) {
    return { error: "Too many attempts. Please wait a moment and try again.", code: "rate_limited" };
  }
  if (text.includes("password should be") || text.includes("password is too short")) {
    return { error: "Please choose a stronger password (at least 8 characters).", code: "weak_password" };
  }
  if (text.includes("unable to validate email") || text.includes("invalid email")) {
    return { error: "Please enter a valid email address.", code: "invalid_email" };
  }
  return { error: "Something went wrong. Please try again." };
}

function notConfigured(): AuthResult {
  return { ok: false, error: "Accounts are not available right now. Please try again shortly.", code: "not_configured" };
}

/* ---------------------------------------------------------------------------
   Register
--------------------------------------------------------------------------- */
export async function registerAccount(input: {
  fullName: string;
  email: string;
  password: string;
  next?: string;
}): Promise<AuthResult> {
  const fullName = String(input.fullName ?? "").trim().replace(/\s+/g, " ");
  const email = String(input.email ?? "").trim().toLowerCase();
  const password = String(input.password ?? "");

  if (fullName.length < 2) return { ok: false, error: "Please enter your full name." };
  if (fullName.length > 90) return { ok: false, error: "Please use a shorter name." };
  if (!EMAIL_RE.test(email)) return { ok: false, error: "Please enter a valid email address." };
  if (password.length < 8) return { ok: false, error: "Your password must be at least 8 characters." };
  if (password.length > 200) return { ok: false, error: "Please choose a shorter password." };

  try {
    const supabase = await createSupabaseServerClient();
    const next = safeNextPath(input.next);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${getSiteUrl()}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    if (error) return { ok: false, ...friendlyAuthError(error.message) };

    const user = data.user;
    if (user && Array.isArray(user.identities) && user.identities.length === 0) {
      return { ok: false, error: "An account with this email already exists. Try signing in instead.", code: "already_exists" };
    }

    try {
      await sendEmail({ to: email, template: "welcome", data: { name: fullName } });
    } catch {
      // Welcome mail is best-effort and never blocks registration.
    }

    if (data.session) {
      return { ok: true, redirectTo: next };
    }
    return {
      ok: true,
      notice: "We sent a verification link to your email address. Open it to activate your account and continue.",
      code: "verify_email",
    };
  } catch {
    return notConfigured();
  }
}

/* ---------------------------------------------------------------------------
   Login
--------------------------------------------------------------------------- */
export async function loginWithPassword(input: {
  email: string;
  password: string;
  next?: string;
}): Promise<AuthResult> {
  const email = String(input.email ?? "").trim().toLowerCase();
  const password = String(input.password ?? "");
  if (!EMAIL_RE.test(email)) return { ok: false, error: "Please enter a valid email address." };
  if (!password) return { ok: false, error: "Please enter your password." };

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, ...friendlyAuthError(error.message) };
    return { ok: true, redirectTo: safeNextPath(input.next) };
  } catch {
    return notConfigured();
  }
}

/* ---------------------------------------------------------------------------
   Logout
--------------------------------------------------------------------------- */
export async function logout(): Promise<AuthResult> {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
    return { ok: true, redirectTo: "/" };
  } catch {
    return { ok: true, redirectTo: "/" };
  }
}

/* ---------------------------------------------------------------------------
   Google OAuth
--------------------------------------------------------------------------- */
export async function signInWithGoogle(input: { next?: string } = {}): Promise<AuthResult> {
  try {
    const supabase = await createSupabaseServerClient();
    const next = safeNextPath(input.next);
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${getSiteUrl()}/auth/callback?next=${encodeURIComponent(next)}`,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error || !data.url) {
      const text = (error?.message ?? "").toLowerCase();
      if (text.includes("provider is not enabled") || text.includes("unsupported provider")) {
        return { ok: false, error: "Google sign-in is not available right now. Please continue with email.", code: "google_unavailable" };
      }
      return { ok: false, error: "Google sign-in could not be started. Please try again." };
    }
    return { ok: true, url: data.url };
  } catch {
    return notConfigured();
  }
}

/* ---------------------------------------------------------------------------
   Password reset
--------------------------------------------------------------------------- */
export async function requestPasswordReset(input: { email: string }): Promise<AuthResult> {
  const email = String(input.email ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, error: "Please enter a valid email address." };
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${getSiteUrl()}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
    });
    // Always report success so the form cannot be used to discover registered emails.
    return {
      ok: true,
      notice: "If an account exists for that email, a password reset link is on its way. Open the link to choose a new password.",
    };
  } catch {
    return notConfigured();
  }
}

export async function updatePasswordAfterReset(input: { password: string }): Promise<AuthResult> {
  const password = String(input.password ?? "");
  if (password.length < 8) return { ok: false, error: "Your password must be at least 8 characters." };
  if (password.length > 200) return { ok: false, error: "Please choose a shorter password." };
  try {
    const user = await getAuthUser();
    if (!user) return { ok: false, error: "Your reset link has expired. Please request a new one.", code: "no_session" };
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { ok: false, ...friendlyAuthError(error.message) };
    return { ok: true, redirectTo: "/dashboard" };
  } catch {
    return notConfigured();
  }
}

/* ---------------------------------------------------------------------------
   Email verification
--------------------------------------------------------------------------- */
export async function resendVerification(input: { email: string }): Promise<AuthResult> {
  const email = String(input.email ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, error: "Please enter a valid email address." };
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${getSiteUrl()}/auth/callback?next=${encodeURIComponent("/dashboard")}` },
    });
    if (error) return { ok: false, ...friendlyAuthError(error.message) };
    return { ok: true, notice: "A new verification link has been sent. Check your inbox." };
  } catch {
    return notConfigured();
  }
}

/* ---------------------------------------------------------------------------
   Profile & security (signed-in users)
--------------------------------------------------------------------------- */
export async function updateProfile(input: { fullName: string; phone?: string }): Promise<AuthResult> {
  const fullName = String(input.fullName ?? "").trim().replace(/\s+/g, " ");
  const phone = String(input.phone ?? "").trim();
  if (fullName.length < 2) return { ok: false, error: "Please enter your full name." };
  if (fullName.length > 90) return { ok: false, error: "Please use a shorter name." };
  if (phone && !/^[+\d][\d\s()-]{5,22}$/.test(phone)) return { ok: false, error: "Please enter a valid phone number." };

  try {
    const user = await getAuthUser();
    if (!user) return { ok: false, error: "Please sign in again to update your profile.", code: "no_session" };
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: fullName, phone: phone || null })
      .eq("id", user.id);
    if (error) return { ok: false, error: "Your profile could not be saved. Please try again." };
    await supabase.auth.updateUser({ data: { full_name: fullName } });
    return { ok: true, notice: "Profile saved." };
  } catch {
    return notConfigured();
  }
}

export async function updateAvatar(input: { path: string | null }): Promise<AuthResult> {
  try {
    const user = await getAuthUser();
    if (!user) return { ok: false, error: "Please sign in again.", code: "no_session" };
    const supabase = await createSupabaseServerClient();
    const path = input.path && input.path.startsWith(`${user.id}/`) ? input.path : null;
    const { error } = await supabase.from("profiles").update({ avatar_url: path }).eq("id", user.id);
    if (error) return { ok: false, error: "Your photo could not be saved. Please try again." };
    return { ok: true };
  } catch {
    return notConfigured();
  }
}

export async function changePassword(input: { currentPassword: string; newPassword: string }): Promise<AuthResult> {
  const currentPassword = String(input.currentPassword ?? "");
  const newPassword = String(input.newPassword ?? "");
  if (!currentPassword) return { ok: false, error: "Please enter your current password." };
  if (newPassword.length < 8) return { ok: false, error: "Your new password must be at least 8 characters." };
  if (newPassword === currentPassword) return { ok: false, error: "Choose a password that is different from your current one." };

  try {
    const user = await getAuthUser();
    if (!user?.email) return { ok: false, error: "Please sign in again.", code: "no_session" };
    const supabase = await createSupabaseServerClient();
    const verify = await supabase.auth.signInWithPassword({ email: user.email, password: currentPassword });
    if (verify.error) return { ok: false, error: "Your current password is not correct." };
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return { ok: false, ...friendlyAuthError(error.message) };
    return { ok: true, notice: "Password updated." };
  } catch {
    return notConfigured();
  }
}
