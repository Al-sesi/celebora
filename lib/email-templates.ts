import { formatMoney } from "@/lib/currencies";
import { DEFAULT_PLATFORM_SETTINGS } from "@/lib/platform";

export type EmailTemplateKey =
  | "welcome"
  | "payment_success"
  | "payment_failed"
  | "website_published"
  | "rsvp_received"
  | "guest_contribution"
  | "storage_warning"
  | "package_expiry";

export type EmailContent = { subject: string; html: string; text: string };

export function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function layout(brand: string, heading: string, body: string, cta?: { href: string; label: string }): string {
  const safeBrand = escapeHtml(brand);
  const button = cta
    ? `<p style="margin:28px 0 8px"><a href="${escapeHtml(cta.href)}" style="display:inline-block;background:#1c1a17;color:#fffaf0;text-decoration:none;padding:12px 22px;border-radius:999px;font-size:14px;font-weight:600">${escapeHtml(cta.label)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#faf6ee;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#2a241c">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:20px;padding:32px;border:1px solid #ece3d3">
<tr><td>
<p style="margin:0 0 18px;font-size:12px;letter-spacing:0.16em;text-transform:uppercase;color:#9d7a38;font-weight:700">${safeBrand}</p>
<h1 style="margin:0 0 14px;font-size:24px;line-height:1.25;font-family:Georgia,'Times New Roman',serif;color:#1c1a17">${escapeHtml(heading)}</h1>
<div style="font-size:15px;line-height:1.65;color:#4a4237">${body}</div>
${button}
<p style="margin:32px 0 0;font-size:12px;color:#8a7f6d">You are receiving this email because you have an account on ${safeBrand}.</p>
</td></tr></table>
</td></tr></table></body></html>`;
}

function p(text: string): string {
  return `<p style="margin:0 0 14px">${text}</p>`;
}

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "") || "http://localhost:3000";
}

export function buildEmail(
  key: EmailTemplateKey,
  data: Record<string, unknown>,
  brand: string = DEFAULT_PLATFORM_SETTINGS.platformName,
): EmailContent {
  const name = escapeHtml(String(data.name ?? "there"));
  const base = siteUrl();

  switch (key) {
    case "welcome": {
      const heading = `Welcome to ${brand}`;
      const text = `Hi ${name}, your account is ready. Create a celebration website, choose a package when you are ready to publish, and share one link with everyone you love.`;
      return {
        subject: `Welcome to ${brand}`,
        text,
        html: layout(brand, heading, p(`Hi ${name},`) + p(`Your account is ready. Create a celebration website, choose a package when you are ready to publish, and share one link with everyone you love.`), {
          href: `${base}/dashboard`,
          label: "Open your dashboard",
        }),
      };
    }
    case "payment_success": {
      const packageName = escapeHtml(String(data.packageName ?? "package"));
      const amount = escapeHtml(String(data.amount ?? ""));
      const reference = escapeHtml(String(data.reference ?? ""));
      const expires = data.expiresAt ? escapeHtml(new Date(String(data.expiresAt)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })) : "";
      const text = `We confirmed your payment of ${amount} for ${packageName}. Reference: ${reference}.${expires ? ` Your plan is active until ${expires}.` : ""}`;
      return {
        subject: `Payment confirmed — ${packageName}`,
        text: text.replace(/<[^>]+>/g, ""),
        html: layout(
          brand,
          "Payment confirmed",
          p(`Hi ${name}, thank you. We received ${escapeHtml(String(data.amountText ?? String(data.amount ?? "")))} for the <strong>${packageName}</strong> package.`) +
            p(`Reference: <strong>${reference}</strong>${expires ? `<br/>Active until: <strong>${expires}</strong>` : ""}`),
          { href: `${base}/dashboard/billing`, label: "View your plan" },
        ),
      };
    }
    case "payment_failed": {
      const packageName = escapeHtml(String(data.packageName ?? "package"));
      const reason = data.reason ? escapeHtml(String(data.reason)) : "The payment was not completed.";
      const text = `Your payment for ${packageName} was not successful. ${reason} You can try again from your billing page.`;
      return {
        subject: `Payment not completed — ${packageName}`,
        text,
        html: layout(brand, "Payment not completed", p(`Hi ${name},`) + p(`We could not confirm your payment for the <strong>${packageName}</strong> package. ${reason}`) + p(`No plan was activated and you have not been charged by us for this attempt.`), {
          href: `${base}/dashboard/billing`,
          label: "Try again",
        }),
      };
    }
    case "website_published": {
      const title = escapeHtml(String(data.title ?? "Your website"));
      const url = String(data.url ?? `${base}/dashboard`);
      const text = `${title} is now live: ${url}`;
      return {
        subject: `${title} is live`,
        text,
        html: layout(brand, "Your website is live", p(`Hi ${name},`) + p(`<strong>${title}</strong> has been published. Share this link with your guests:`) + p(`<a href="${escapeHtml(url)}" style="color:#9d7a38;word-break:break-all">${escapeHtml(url)}</a>`), {
          href: url,
          label: "View live website",
        }),
      };
    }
    case "rsvp_received": {
      const guest = escapeHtml(String(data.guestName ?? "A guest"));
      const title = escapeHtml(String(data.title ?? "your website"));
      const attending = data.attending === false ? "cannot attend" : "will attend";
      const guests = Number(data.guests ?? 1);
      const text = `${guest} responded to ${title}: ${attending}${data.attending === false ? "" : ` (${guests} guest${guests === 1 ? "" : "s"})`}.`;
      return {
        subject: `New RSVP for ${String(data.title ?? "your website")}`,
        text,
        html: layout(brand, "New RSVP", p(`Hi ${name},`) + p(`${guest} responded: <strong>${attending}</strong>${data.attending === false ? "" : ` · ${guests} guest${guests === 1 ? "" : "s"}`}.`) + (data.message ? p(`Message: &ldquo;${escapeHtml(String(data.message))}&rdquo;`) : ""), {
          href: `${base}/dashboard/websites/${encodeURIComponent(String(data.projectId ?? ""))}`,
          label: "Open guest list",
        }),
      };
    }
    case "guest_contribution": {
      const guest = escapeHtml(String(data.guestName ?? "A guest"));
      const title = escapeHtml(String(data.title ?? "your website"));
      const count = Number(data.count ?? 1);
      const text = `${guest} uploaded ${count} item${count === 1 ? "" : "s"} of guest media to ${title}. They are waiting for your review.`;
      return {
        subject: `New guest uploads for ${String(data.title ?? "your website")}`,
        text,
        html: layout(brand, "New guest uploads", p(`Hi ${name},`) + p(`${guest} contributed ${count} item${count === 1 ? "" : "s"} to <strong>${title}</strong>. Review them in the Gallery tab.`), {
          href: `${base}/dashboard/websites/${encodeURIComponent(String(data.projectId ?? ""))}`,
          label: "Review uploads",
        }),
      };
    }
    case "storage_warning": {
      const percent = Math.round(Number(data.percent ?? 0));
      const used = escapeHtml(String(data.used ?? ""));
      const limit = escapeHtml(String(data.limit ?? ""));
      const text = `Your storage is ${percent}% full (${used} of ${limit}). Upgrade your plan or remove files to keep uploading.`;
      return {
        subject: `Storage is ${percent}% full`,
        text,
        html: layout(brand, "Your storage is nearly full", p(`Hi ${name},`) + p(`You have used <strong>${used}</strong> of your <strong>${limit}</strong> allowance (${percent}%).`) + p(`Upgrade your package or remove a few files to keep uploading.`), {
          href: `${base}/dashboard/billing`,
          label: "Manage storage",
        }),
      };
    }
    case "package_expiry": {
      const packageName = escapeHtml(String(data.packageName ?? "your package"));
      const expires = data.expiresAt ? escapeHtml(new Date(String(data.expiresAt)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })) : "";
      const days = Number(data.daysLeft ?? 0);
      const when = days <= 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`;
      const text = `Your ${packageName} package expires ${when}${expires ? ` (${expires})` : ""}. Your website stays readable, but RSVP, uploads and downloads pause until you renew.`;
      return {
        subject: days <= 0 ? `Your ${String(data.packageName ?? "package")} package has expired` : `Your ${String(data.packageName ?? "package")} package expires ${when}`,
        text,
        html: layout(brand, "Your package is expiring soon", p(`Hi ${name},`) + p(`Your <strong>${packageName}</strong> package expires ${when}${expires ? ` (${expires})` : ""}.`) + p(`Your website stays online and readable. RSVP, guest uploads and downloads pause until you renew.`), {
          href: `${base}/dashboard/billing`,
          label: "Renew your package",
        }),
      };
    }
  }
}

export function formatPaymentAmount(amountMinor: number, currency: string): string {
  return formatMoney(amountMinor, currency);
}
