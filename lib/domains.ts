export type DomainStatus = "pending" | "verified" | "connected" | "error";
export type SslStatus = "pending" | "active" | "error";

export type DomainRecord = {
  id: string;
  projectId: string;
  domain: string;
  status: DomainStatus;
  verificationToken: string;
  verifiedAt: string | null;
  sslStatus: SslStatus;
  lastCheckedAt: string | null;
  error: string | null;
  createdAt: string;
  updatedAt: string;
};

const LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const RESERVED_SUFFIXES = [".vercel.app", ".celebora.com", ".celebora.app", ".local", ".localhost", ".example", ".invalid", ".test"];

/** Lowercases and strips scheme/path/trailing dot; returns null when not a valid public hostname. */
export function normalizeHostname(input: unknown): string | null {
  let value = String(input ?? "").trim().toLowerCase();
  if (!value) return null;
  value = value.replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/\.$/, "");
  if (value.length < 4 || value.length > 253) return null;
  if (value.includes("@") || value.includes(":") || /\s/.test(value)) return null;
  const labels = value.split(".");
  if (labels.length < 2) return null;
  if (!labels.every((label) => LABEL_RE.test(label))) return null;
  if (!/^[a-z]{2,}$/.test(labels[labels.length - 1])) return null;
  if (labels.every((label) => /^\d+$/.test(label))) return null;
  return value;
}

export function validateDomainInput(
  input: unknown,
  opts: { siteHost?: string | null } = {},
): { ok: true; domain: string } | { ok: false; error: string } {
  const raw = String(input ?? "").trim();
  if (!raw) return { ok: false, error: "Enter the domain you want to use, for example www.yourname.com." };
  const domain = normalizeHostname(raw);
  if (!domain) {
    return { ok: false, error: "Enter a valid domain name such as www.yourname.com — without http:// or a path." };
  }
  if (domain === "localhost" || RESERVED_SUFFIXES.some((suffix) => domain.endsWith(suffix))) {
    return { ok: false, error: "That address cannot be used as a custom domain. Use a domain you own." };
  }
  const siteHost = normalizeHostname(opts.siteHost ?? "");
  if (siteHost && (domain === siteHost || domain.endsWith(`.${siteHost}`))) {
    return { ok: false, error: "That domain belongs to this platform. Use a domain you own." };
  }
  return { ok: true, domain };
}

export function verificationRecordName(domain: string): string {
  return `_celebora-verify.${domain}`;
}

export function verificationRecordValue(token: string): string {
  return `celebora-verify=${token}`;
}

export function isVerifiedStatus(status: DomainStatus): boolean {
  return status === "verified" || status === "connected";
}

export function domainStatusLabel(status: DomainStatus): string {
  switch (status) {
    case "connected":
      return "Connected";
    case "verified":
      return "Verified · not connected";
    case "error":
      return "Needs attention";
    default:
      return "Waiting for verification";
  }
}

export function sslStatusLabel(status: SslStatus): string {
  switch (status) {
    case "active":
      return "SSL active";
    case "error":
      return "SSL error";
    default:
      return "SSL pending";
  }
}
