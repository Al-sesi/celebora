export const REPORT_REASONS = [
  { value: "spam", label: "Spam or misleading content" },
  { value: "impersonation", label: "Impersonation or a fake celebration" },
  { value: "harassment", label: "Harassment or hateful content" },
  { value: "inappropriate", label: "Inappropriate or explicit content" },
  { value: "privacy", label: "Privacy or copyright concern" },
  { value: "other", label: "Something else" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["value"];

export function isReportReason(value: unknown): value is ReportReason {
  return typeof value === "string" && REPORT_REASONS.some((item) => item.value === value);
}

export function reportReasonLabel(value: string): string {
  return REPORT_REASONS.find((item) => item.value === value)?.label ?? value;
}
