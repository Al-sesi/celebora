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
  | "package_expiry"
  | "draft_expiring_3d"
  | "draft_expiring_24h"
  | "draft_expired";

export type EmailContent = { subject: string; html: string; text: string };

export function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const INK = "#1c1a17";
const CREAM = "#f6f1e7";
const CARD = "#ffffff";
const LINE = "#e8ddc9";
const GOLD = "#9d7a38";
const GOLD_LINE = "#c9a253";
const BODY = "#4a4237";
const MUTED = "#8a7f6d";
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const SERIF = "Georgia,'Times New Roman',serif";

type DetailRow = { label: string; value: string };

function detailTable(rows: DetailRow[]): string {
  const trs = rows
    .filter((r) => r.value)
    .map(
      (r, i) =>
        `<tr><td style="padding:10px 18px;${i > 0 ? `border-top:1px solid ${LINE};` : ""}font-size:13px;color:${MUTED};width:42%">${escapeHtml(r.label)}</td><td style="padding:10px 18px;${i > 0 ? `border-top:1px solid ${LINE};` : ""}font-size:14px;font-weight:600;color:${INK};text-align:right">${r.value}</td></tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0 4px;background:${CREAM};border:1px solid ${LINE};border-radius:12px">${trs}</table>`;
}

function quoteBlock(text: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:16px 0 4px"><tr><td style="border-left:3px solid ${GOLD_LINE};padding:6px 0 6px 16px;font-size:14px;line-height:1.6;color:${BODY};font-style:italic">&ldquo;${escapeHtml(text)}&rdquo;</td></tr></table>`;
}

function pill(text: string, tone: "good" | "bad"): string {
  const bg = tone === "good" ? "#eef4ea" : "#f7ece8";
  const fg = tone === "good" ? "#2f6b3f" : "#8a4a3d";
  return `<span style="display:inline-block;background:${bg};color:${fg};font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;padding:5px 12px;border-radius:999px">${escapeHtml(text)}</span>`;
}

function progressBar(percent: number): string {
  const clamped = Math.max(2, Math.min(100, Math.round(percent)));
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0 4px"><tr><td width="${clamped}%" height="6" bgcolor="${GOLD_LINE}" style="border-radius:999px;font-size:0;line-height:0">&nbsp;</td><td width="${100 - clamped}%" height="6" bgcolor="${LINE}" style="border-radius:999px;font-size:0;line-height:0">&nbsp;</td></tr></table>`;
}

function steps(items: string[]): string {
  const trs = items
    .map(
      (item, i) =>
        `<tr><td width="30" valign="top" style="padding:0 0 12px;font-family:${SERIF};font-size:16px;color:${GOLD};font-weight:700">${i + 1}.</td><td valign="top" style="padding:0 0 12px;font-size:15px;line-height:1.6;color:${BODY}">${item}</td></tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0 4px">${trs}</table>`;
}

function layout(
  brand: string,
  heading: string,
  body: string,
  cta?: { href: string; label: string },
  opts?: { eyebrow?: string; preheader?: string; signOff?: string },
): string {
  const safeBrand = escapeHtml(brand);
  const eyebrow = escapeHtml(opts?.eyebrow ?? "Notification");
  const preheader = escapeHtml(opts?.preheader ?? heading);
  const button = cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 6px"><tr><td align="center" bgcolor="${INK}" style="border-radius:999px;padding:13px 30px"><a href="${escapeHtml(cta.href)}" style="display:inline-block;color:#fffaf0;text-decoration:none;font-size:14px;font-weight:600;letter-spacing:0.01em">${escapeHtml(cta.label)}</a></td></tr></table>`
    : "";
  return `<!doctype html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background:${CREAM};font-family:${SANS};color:${BODY}">
<span style="display:none;max-height:0;overflow:hidden;mso-hide:all">${preheader}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${CREAM}"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:${CARD};border:1px solid ${LINE};border-radius:16px;overflow:hidden">
<tr><td bgcolor="${INK}" style="padding:22px 36px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="font-family:${SERIF};font-size:21px;color:#fffaf0;letter-spacing:0.02em">${safeBrand}</td>
<td align="right" style="font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${GOLD_LINE}">${eyebrow}</td>
</tr></table>
</td></tr>
<tr><td height="3" bgcolor="${GOLD_LINE}" style="font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:32px 36px 8px">
<h1 style="margin:0 0 16px;font-size:26px;line-height:1.25;font-weight:700;font-family:${SERIF};color:${INK}">${escapeHtml(heading)}</h1>
<div style="font-size:15px;line-height:1.7;color:${BODY}">${body}</div>
${button}
${opts?.signOff ?? ""}
</td></tr>
<tr><td style="padding:24px 36px 30px;border-top:1px solid ${LINE}">
<p style="margin:0 0 6px;font-size:12px;line-height:1.6;color:${MUTED}">${safeBrand} &mdash; your special moments deserve a beautiful place.</p>
<p style="margin:0;font-size:12px;line-height:1.6;color:${MUTED}">You are receiving this email because you have an account on <a href="${escapeHtml(siteUrl())}" style="color:${GOLD};text-decoration:none">${safeBrand}</a>.</p>
</td></tr>
</table>
</td></tr></table></body></html>`;
}

function p(text: string): string {
  return `<p style="margin:0 0 14px">${text}</p>`;
}

function signOff(brand: string): string {
  const safeBrand = escapeHtml(brand);
  return `<p style="margin:26px 0 0;font-size:15px;line-height:1.7;color:${BODY}">Thanks for choosing ${safeBrand},</p>
<p style="margin:12px 0 0;font-family:${SERIF};font-size:17px;line-height:1.4;color:${INK}">Abdulmajeed Sesi Adam</p>
<p style="margin:2px 0 0;font-size:13px;line-height:1.6;color:${MUTED}">CEO, ${safeBrand}</p>`;
}

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "") || "http://localhost:3000";
}

function longDate(value: unknown): string {
  if (!value) return "";
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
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
      const text = `Hi ${name}, your account is ready. 1. Create your celebration website. 2. Choose a package when you are ready to publish. 3. Share one link with everyone you love.\n\nThanks for choosing ${brand},\nAbdulmajeed Sesi Adam\nCEO, ${brand}`;
      return {
        subject: `Welcome to ${brand}`,
        text,
        html: layout(
          brand,
          heading,
          p(`Hi ${name},`) +
            p(`Your account is ready. Here is how a celebration comes together on ${escapeHtml(brand)}:`) +
            steps([
              `Create your celebration website and pick a design that feels like you.`,
              `Choose a package when you are ready to publish &mdash; no pressure until then.`,
              `Share one link with everyone you love, and watch the RSVPs arrive.`,
            ]),
          { href: `${base}/dashboard`, label: "Open your dashboard" },
          { eyebrow: "Welcome", preheader: `Your ${brand} account is ready.`, signOff: signOff(brand) },
        ),
      };
    }
    case "payment_success": {
      const packageName = escapeHtml(String(data.packageName ?? "package"));
      const amountText = escapeHtml(String(data.amountText ?? String(data.amount ?? "")));
      const reference = escapeHtml(String(data.reference ?? ""));
      const expires = escapeHtml(longDate(data.expiresAt));
      const text = `We confirmed your payment of ${amountText} for ${packageName}. Reference: ${reference}.${expires ? ` Your plan is active until ${expires}.` : ""}`;
      return {
        subject: `Payment confirmed — ${packageName}`,
        text,
        html: layout(
          brand,
          "Payment confirmed",
          p(`Hi ${name}, thank you. Your payment went through and your package is active.`) +
            detailTable([
              { label: "Package", value: packageName },
              { label: "Amount", value: amountText },
              { label: "Reference", value: reference },
              { label: "Active until", value: expires },
            ]),
          { href: `${base}/dashboard/billing`, label: "View your plan" },
          { eyebrow: "Billing", preheader: `Payment confirmed for ${packageName}.` },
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
        html: layout(
          brand,
          "Payment not completed",
          p(`Hi ${name},`) +
            p(`We could not confirm your payment for the <strong>${packageName}</strong> package. ${reason}`) +
            p(`Nothing was activated and you have not been charged by us for this attempt. You can try again whenever you are ready.`),
          { href: `${base}/dashboard/billing`, label: "Try again" },
          { eyebrow: "Billing", preheader: `Your ${packageName} payment was not completed.` },
        ),
      };
    }
    case "website_published": {
      const title = escapeHtml(String(data.title ?? "Your website"));
      const url = String(data.url ?? `${base}/dashboard`);
      const text = `${title} is now live: ${url}`;
      return {
        subject: `${title} is live`,
        text,
        html: layout(
          brand,
          "Your website is live",
          p(`Hi ${name},`) +
            p(`<strong>${title}</strong> has been published. This one link is all your guests need:`) +
            detailTable([{ label: "Live link", value: `<a href="${escapeHtml(url)}" style="color:${GOLD};text-decoration:none;word-break:break-all">${escapeHtml(url)}</a>` }]),
          { href: url, label: "View live website" },
          { eyebrow: "Published", preheader: `${title} is now live.` },
        ),
      };
    }
    case "rsvp_received": {
      const guest = escapeHtml(String(data.guestName ?? "A guest"));
      const title = escapeHtml(String(data.title ?? "your website"));
      const attending = data.attending !== false;
      const guests = Number(data.guests ?? 1);
      const status = attending ? "Will attend" : "Cannot attend";
      const text = `${guest} responded to ${title}: ${attending ? "will attend" : "cannot attend"}${attending ? ` (${guests} guest${guests === 1 ? "" : "s"})` : ""}.`;
      return {
        subject: `New RSVP for ${String(data.title ?? "your website")}`,
        text,
        html: layout(
          brand,
          "New RSVP",
          p(`Hi ${name},`) +
            p(`<strong>${guest}</strong> responded to <strong>${title}</strong>.`) +
            p(pill(status, attending ? "good" : "bad")) +
            (attending
              ? detailTable([{ label: "Party size", value: `${guests} guest${guests === 1 ? "" : "s"}` }])
              : "") +
            (data.message ? quoteBlock(String(data.message)) : ""),
          { href: `${base}/dashboard/websites/${encodeURIComponent(String(data.projectId ?? ""))}`, label: "Open guest list" },
          { eyebrow: "Guests", preheader: `${guest} responded to ${title}.` },
        ),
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
        html: layout(
          brand,
          "New guest uploads",
          p(`Hi ${name},`) +
            p(`<strong>${guest}</strong> contributed photos or videos to <strong>${title}</strong>. They are waiting for your review in the Gallery tab.`) +
            detailTable([{ label: "New items", value: `${count}` }]),
          { href: `${base}/dashboard/websites/${encodeURIComponent(String(data.projectId ?? ""))}`, label: "Review uploads" },
          { eyebrow: "Gallery", preheader: `${guest} added ${count} item${count === 1 ? "" : "s"} to ${title}.` },
        ),
      };
    }
    case "storage_warning": {
      const percent = Math.round(Number(data.percent ?? 0));
      const used = escapeHtml(String(data.used ?? ""));
      const limit = escapeHtml(String(data.limit ?? ""));
      const remaining = data.remaining ? escapeHtml(String(data.remaining)) : "";
      const packageName = data.packageName ? escapeHtml(String(data.packageName)) : "";
      const heading = percent >= 95 ? "Your storage is almost full" : "Your storage is nearly full";
      const rows = [
        { label: "Used", value: used },
        { label: "Allowance", value: limit },
        ...(remaining ? [{ label: "Remaining", value: remaining }] : []),
        ...(packageName ? [{ label: "Package", value: packageName }] : []),
      ];
      const text = `Your storage is ${percent}% full — ${used} of ${limit} used${remaining ? `, ${remaining} remaining` : ""}. Upgrade your package or remove a few files to keep uploading.`;
      return {
        subject: `Storage is ${percent}% full`,
        text,
        html: layout(
          brand,
          heading,
          p(`Hi ${name},`) +
            p(`Your uploads are using <strong>${percent}%</strong> of your ${packageName ? `<strong>${packageName}</strong> ` : ""}storage allowance.`) +
            progressBar(percent) +
            detailTable(rows) +
            p(`Upgrade your package or remove a few files to keep uploading.`),
          { href: `${base}/dashboard/billing`, label: "Manage storage" },
          { eyebrow: "Storage", preheader: `Storage is ${percent}% full.` },
        ),
      };
    }
    case "package_expiry": {
      const packageName = escapeHtml(String(data.packageName ?? "your package"));
      const expires = escapeHtml(longDate(data.expiresAt));
      const days = Number(data.daysLeft ?? 0);
      const when = days <= 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`;
      const text = `Your ${packageName} package expires ${when}${expires ? ` (${expires})` : ""}. Your website stays readable, but RSVP, uploads and downloads pause until you renew.`;
      return {
        subject: days <= 0 ? `Your ${String(data.packageName ?? "package")} package has expired` : `Your ${String(data.packageName ?? "package")} package expires ${when}`,
        text,
        html: layout(
          brand,
          days <= 0 ? "Your package has expired" : "Your package is expiring soon",
          p(`Hi ${name},`) +
            p(`Your <strong>${packageName}</strong> package expires ${when}.`) +
            detailTable([
              { label: "Package", value: packageName },
              { label: "Expiry date", value: expires },
            ]) +
            p(`Your website stays online and readable. RSVP, guest uploads and downloads pause until you renew.`),
          { href: `${base}/dashboard/billing`, label: "Renew your package" },
          { eyebrow: "Your plan", preheader: `${packageName} expires ${when}.` },
        ),
      };
    }
    case "draft_expiring_3d": {
      const rawTitle = String(data.title ?? "your website");
      const title = escapeHtml(rawTitle);
      const expires = escapeHtml(longDate(data.expiresAt));
      const days = Math.max(1, Math.round(Number(data.daysLeft ?? 3) || 3));
      const text = `Hi ${String(data.name ?? "there")}, your unpublished draft "${rawTitle}" will be permanently deleted${expires ? ` on ${longDate(data.expiresAt)}` : ""} — about ${days} day${days === 1 ? "" : "s"} from now. Publish it before then to keep it online. Editing or saving does not extend the 14-day limit; only publishing does.`;
      return {
        subject: `"${rawTitle}" will be deleted in ${days} day${days === 1 ? "" : "s"}`,
        text,
        html: layout(
          brand,
          "Your draft expires in a few days",
          p(`Hi ${name},`) +
            p(`Your unpublished draft <strong>${title}</strong> has about <strong>${days} day${days === 1 ? "" : "s"}</strong> left before it is permanently deleted, together with its photos and files.`) +
            detailTable([
              { label: "Draft", value: title },
              { label: "Deletes on", value: expires },
            ]) +
            p(`Publish before then to keep it online. Editing, saving or paying does not extend the 14-day limit — only publishing does.`),
          { href: `${base}/dashboard/websites/${encodeURIComponent(String(data.projectId ?? ""))}?publish=1`, label: "Publish your website" },
          { eyebrow: "Draft expiry", preheader: `${rawTitle} will be deleted in ${days} day${days === 1 ? "" : "s"}.` },
        ),
      };
    }
    case "draft_expiring_24h": {
      const rawTitle = String(data.title ?? "your website");
      const title = escapeHtml(rawTitle);
      const expires = escapeHtml(longDate(data.expiresAt));
      const hours = Math.max(1, Math.round(Number(data.hoursLeft ?? 24) || 24));
      const text = `Hi ${String(data.name ?? "there")}, your unpublished draft "${rawTitle}" will be permanently deleted within ${hours} hour${hours === 1 ? "" : "s"}${expires ? ` (${longDate(data.expiresAt)})` : ""}. Publish it now to keep it online — editing or paying does not extend the 14-day limit.`;
      return {
        subject: `Last chance: "${rawTitle}" is deleted within ${hours} hour${hours === 1 ? "" : "s"}`,
        text,
        html: layout(
          brand,
          "Your draft is deleted within 24 hours",
          p(`Hi ${name},`) +
            p(`Your unpublished draft <strong>${title}</strong> will be permanently deleted within <strong>${hours} hour${hours === 1 ? "" : "s"}</strong>, along with its photos and files.`) +
            detailTable([
              { label: "Draft", value: title },
              { label: "Deletes on", value: expires },
            ]) +
            p(`Publish it now to keep it online. Editing, saving or paying does not extend the 14-day limit — only publishing does.`),
          { href: `${base}/dashboard/websites/${encodeURIComponent(String(data.projectId ?? ""))}?publish=1`, label: "Publish your website" },
          { eyebrow: "Draft expiry", preheader: `${rawTitle} is deleted within ${hours} hour${hours === 1 ? "" : "s"}.` },
        ),
      };
    }
    case "draft_expired": {
      const rawTitle = String(data.title ?? "your draft");
      const title = escapeHtml(rawTitle);
      const expiredOn = escapeHtml(longDate(data.expiresAt));
      const text = `Hi ${String(data.name ?? "there")}, your unpublished draft "${rawTitle}" reached the end of its 14-day limit${expiredOn ? ` on ${longDate(data.expiresAt)}` : ""} and has been permanently deleted, along with its photos and files. Published websites are not affected. You can start a new website any time at ${base}.`;
      return {
        subject: `"${rawTitle}" has been deleted`,
        text,
        html: layout(
          brand,
          "Your draft has been deleted",
          p(`Hi ${name},`) +
            p(`Your unpublished draft <strong>${title}</strong> reached the end of its <strong>14-day</strong> limit and has been permanently deleted, together with its photos and files.`) +
            detailTable([
              { label: "Draft", value: title },
              { label: "Reached its limit", value: expiredOn },
            ]) +
            p(`Published websites are not affected. You can start a new website whenever you are ready.`),
          { href: `${base}/create`, label: "Start a new website" },
          { eyebrow: "Draft deleted", preheader: `${rawTitle} has been permanently deleted.` },
        ),
      };
    }
  }
}

export function formatPaymentAmount(amountMinor: number, currency: string): string {
  return formatMoney(amountMinor, currency);
}