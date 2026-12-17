/* ---------------------------------------------------------------------------
   Draft lifecycle math shared by the editor, dashboard, cron and tests.
   Pure functions only — safe to import from client and server components.
--------------------------------------------------------------------------- */

export const DRAFT_RETENTION_DAYS = 14;
export const DRAFT_RETENTION_HOURS = 336;
export const DRAFT_MAX_RETENTION_DAYS = 14;
export const DRAFT_STORAGE_LIMIT_MB_DEFAULT = 100;
export const DRAFT_STORAGE_LIMIT_MB_MIN = 10;
export const DRAFT_STORAGE_LIMIT_MB_MAX = 2048;

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const THREE_DAYS_MS = 3 * DAY_MS;

export type PublishState = "draft" | "awaiting_payment" | "paid" | "published" | "unpublished";

export const PUBLISH_STATES: PublishState[] = ["draft", "awaiting_payment", "paid", "published", "unpublished"];

export const PUBLISH_STATE_LABELS: Record<PublishState, string> = {
  draft: "Draft",
  awaiting_payment: "Awaiting payment",
  paid: "Paid",
  published: "Published",
  unpublished: "Unpublished",
};

export function isPublishState(value: unknown): value is PublishState {
  return typeof value === "string" && (PUBLISH_STATES as string[]).includes(value);
}

/** The user-facing lifecycle state for a project row. */
export function projectDisplayState(project: {
  status: "draft" | "published";
  published_at?: string | null;
  publish_state?: string | null;
}): PublishState {
  if (project.status === "published") return "published";
  if (project.published_at) return "unpublished";
  if (project.publish_state === "paid") return "paid";
  if (project.publish_state === "awaiting_payment") return "awaiting_payment";
  return "draft";
}

/** Published or previously published websites are never expired as drafts. */
export function isExpiryExempt(project: { status: string; published_at?: string | null }): boolean {
  return project.status === "published" || Boolean(project.published_at);
}

/** Exact expiration timestamp: creation time + retention days (14 days = 336 hours). */
export function draftExpiresAt(createdAt: string | Date, retentionDays: number = DRAFT_RETENTION_DAYS): string {
  const base = typeof createdAt === "string" ? new Date(createdAt) : createdAt;
  const baseMs = base.getTime();
  if (!Number.isFinite(baseMs)) return "";
  const raw = Number(retentionDays);
  const days = Math.min(DRAFT_MAX_RETENTION_DAYS, Math.max(1, Number.isFinite(raw) ? Math.round(raw) : DRAFT_RETENTION_DAYS));
  return new Date(baseMs + days * DAY_MS).toISOString();
}

function formatUtcDate(ms: number): string {
  return new Date(ms).toLocaleString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }) + " UTC";
}

export type DraftRemaining = {
  expiresAtMs: number;
  msLeft: number;
  expired: boolean;
  days: number;
  hours: number;
  minutes: number;
  /** Compact label such as "3 days left", "23 hours left", "12 min left" or "Expired". */
  shortLabel: string;
  /** Sentence fragment: "3 days", "23 hours", "12 minutes", "less than a minute". */
  leftPhrase: string;
  /** Fixed-format expiry moment, e.g. "3 January 2027, 14:30 UTC". */
  dateLabel: string;
};

export function draftRemaining(expiresAt: string | null | undefined, nowMs: number): DraftRemaining | null {
  if (!expiresAt) return null;
  const expiresAtMs = new Date(expiresAt).getTime();
  if (!Number.isFinite(expiresAtMs)) return null;
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const msLeft = Math.max(0, expiresAtMs - safeNow);
  const expired = msLeft <= 0;
  const totalMinutes = Math.floor(msLeft / MINUTE_MS);
  const days = Math.floor(msLeft / DAY_MS);
  const hours = Math.floor((msLeft % DAY_MS) / HOUR_MS);
  const minutes = Math.floor((msLeft % HOUR_MS) / MINUTE_MS);
  const leftPhrase = expired
    ? "0 minutes"
    : days >= 1
      ? `${days} day${days === 1 ? "" : "s"}`
      : hours >= 1
        ? `${hours} hour${hours === 1 ? "" : "s"}`
        : totalMinutes >= 1
          ? `${totalMinutes} minute${totalMinutes === 1 ? "" : "s"}`
          : "less than a minute";
  const shortLabel = expired
    ? "Expired"
    : days >= 1
      ? `${days} day${days === 1 ? "" : "s"} left`
      : hours >= 1
        ? `${hours} hour${hours === 1 ? "" : "s"} left`
        : `${Math.max(1, totalMinutes)} min left`;
  return {
    expiresAtMs,
    msLeft,
    expired,
    days,
    hours,
    minutes,
    shortLabel,
    leftPhrase,
    dateLabel: formatUtcDate(expiresAtMs),
  };
}

export type DraftReminderStage = "3d" | "24h" | "expired" | null;

/**
 * Which reminder/cleanup action is due for a draft. Reminder windows:
 * 3 days before expiry and 24 hours before expiry; once expired, deletion.
 * `threeDaySent` / `daySent` are the database marker columns.
 */
export function draftReminderStage(
  expiresAt: string | Date | null | undefined,
  nowMs: number,
  flags: { threeDaySent?: boolean; daySent?: boolean } = {},
): DraftReminderStage {
  if (!expiresAt) return null;
  const ms = (typeof expiresAt === "string" ? new Date(expiresAt) : expiresAt).getTime();
  if (!Number.isFinite(ms)) return null;
  const left = ms - nowMs;
  if (left <= 0) return "expired";
  if (left <= DAY_MS) return flags.daySent ? null : "24h";
  if (left <= THREE_DAYS_MS) return flags.threeDaySent ? null : "3d";
  return null;
}

export function draftReminderEmailKey(stage: Exclude<DraftReminderStage, null>): "draft_expiring_3d" | "draft_expiring_24h" | "draft_expired" {
  if (stage === "expired") return "draft_expired";
  if (stage === "24h") return "draft_expiring_24h";
  return "draft_expiring_3d";
}

export function draftReminderMarkerColumn(stage: "3d" | "24h"): "draft_reminder_3d_sent_at" | "draft_reminder_24h_sent_at" {
  return stage === "24h" ? "draft_reminder_24h_sent_at" : "draft_reminder_3d_sent_at";
}

export function draftStorageLimitBytesFromMb(mb: number): number {
  const clamped = Math.min(
    DRAFT_STORAGE_LIMIT_MB_MAX,
    Math.max(DRAFT_STORAGE_LIMIT_MB_MIN, Math.round(Number(mb) || DRAFT_STORAGE_LIMIT_MB_DEFAULT)),
  );
  return clamped * 1024 * 1024;
}
