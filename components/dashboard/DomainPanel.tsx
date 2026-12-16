"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Field, MiniButton, Notice, Panel, inputClass } from "@/components/editor/ui";
import { formatDateTime } from "@/lib/format";
import { checkDomain, removeDomain, saveDomain } from "@/lib/actions/domains";
import {
  domainStatusLabel,
  isVerifiedStatus,
  sslStatusLabel,
  verificationRecordName,
  verificationRecordValue,
  type DomainRecord,
} from "@/lib/domains";

function Step({
  done,
  pendingLabel,
  doneLabel,
  title,
}: {
  done: boolean;
  pendingLabel: string;
  doneLabel: string;
  title: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span
        className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border ${
          done ? "border-ink bg-ink text-ivory" : "border-line bg-white text-muted"
        }`}
      >
        <Icon name={done ? "check" : "clock"} size={12} />
      </span>
      <div className="min-w-0">
        <p className="text-[0.86rem] font-medium text-ink">{title}</p>
        <p className={`text-[0.78rem] ${done ? "text-gold-deep" : "text-muted"}`}>{done ? doneLabel : pendingLabel}</p>
      </div>
    </div>
  );
}

function DnsRow({ type, name, value, hint }: { type: string; name: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-cream/40 p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-ink px-2.5 py-0.5 text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-ivory">{type}</span>
        <span className="text-[0.72rem] uppercase tracking-[0.12em] text-muted">Host</span>
        <code className="break-all rounded-lg bg-white px-2 py-1 font-mono text-[0.78rem] text-ink">{name}</code>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="text-[0.72rem] uppercase tracking-[0.12em] text-muted">Value</span>
        <code className="break-all rounded-lg bg-white px-2 py-1 font-mono text-[0.78rem] text-ink">{value}</code>
      </div>
      {hint ? <p className="mt-2 text-[0.76rem] leading-relaxed text-muted">{hint}</p> : null}
    </div>
  );
}

export function DomainPanel({
  projectId,
  published,
  initialDomain,
  enabled,
  planName,
  target,
  hostingNote,
  lockedHref,
  backHref,
}: {
  projectId: string;
  published: boolean;
  initialDomain: DomainRecord | null;
  enabled: boolean;
  planName: string;
  target: string;
  hostingNote: string;
  lockedHref: string;
  backHref: string;
}) {
  const router = useRouter();
  const [domain, setDomain] = useState(initialDomain);
  const [value, setValue] = useState(initialDomain?.domain ?? "");
  const [busy, setBusy] = useState<"" | "save" | "check" | "remove">("");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  if (!enabled) {
    return (
      <div className="flex flex-col gap-4">
        <section className="rounded-[1.4rem] border border-gold/50 bg-blush-soft p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-ivory">
              <Icon name="lock" size={16} />
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-[1.15rem] leading-tight text-ink">Custom domains are included with Luxury</h3>
              <p className="mt-1 text-[0.84rem] leading-relaxed text-charcoal/80">
                {planName && planName !== "Free draft"
                  ? `Your ${planName} package serves your website at its Celebora link. Upgrade to Luxury to connect a domain you own.`
                  : "Connect a domain you own once a Luxury package is active on your account."}
              </p>
              <Link
                href={lockedHref}
                className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[0.8rem] font-medium text-ivory transition hover:bg-charcoal"
              >
                <Icon name="star" size={14} />
                View packages
              </Link>
            </div>
          </div>
        </section>
        <Link href={backHref} className="text-[0.82rem] text-muted underline-offset-2 hover:underline">
          Back to editor
        </Link>
      </div>
    );
  }

  const connected = domain?.status === "connected";
  const verified = domain ? isVerifiedStatus(domain.status) : false;

  async function handleSave() {
    setNotice(null);
    setBusy("save");
    const result = await saveDomain({ projectId, domain: value });
    setBusy("");
    setNotice({ ok: result.ok, text: result.ok ? result.message ?? "Domain saved." : result.error });
    if (result.ok) router.refresh();
  }

  async function handleCheck() {
    setNotice(null);
    setBusy("check");
    const result = await checkDomain({ projectId });
    setBusy("");
    setNotice({ ok: result.ok, text: result.ok ? result.message ?? "Check complete." : result.error });
    if (result.ok) router.refresh();
  }

  async function handleRemove() {
    if (!window.confirm(`Remove ${domain?.domain ?? "this domain"} from this website? Visitors will no longer reach it at this address.`)) {
      return;
    }
    setNotice(null);
    setBusy("remove");
    const result = await removeDomain({ projectId });
    setBusy("");
    if (!result.ok) {
      setNotice({ ok: false, text: result.error });
      return;
    }
    setDomain(null);
    setValue("");
    setNotice({ ok: true, text: result.message ?? "Domain removed." });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      {notice ? <Notice ok={notice.ok} text={notice.text} /> : null}

      {!published ? (
        <p className="rounded-2xl border border-line bg-cream/40 px-4 py-3 text-[0.8rem] leading-relaxed text-charcoal/80">
          This website is still a draft. You can prepare the domain now — visitors will reach your website on it once the website is published.
        </p>
      ) : null}

      {domain ? (
        <Panel
          title={domain.domain}
          description={`Status: ${domainStatusLabel(domain.status)}`}
          actions={
            <span
              className={`rounded-full px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.12em] ${
                domain.status === "connected"
                  ? "bg-ink text-ivory"
                  : domain.status === "verified"
                    ? "bg-blush-soft text-gold-deep"
                    : domain.status === "error"
                      ? "bg-red-50 text-red-700"
                      : "bg-cream text-gold-deep"
              }`}
            >
              {sslStatusLabel(domain.sslStatus)}
            </span>
          }
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <Step done doneLabel="Domain saved" pendingLabel="Not entered" title="1 · Entered" />
            <Step
              done={verified}
              doneLabel="TXT record confirmed"
              pendingLabel="Waiting for TXT record"
              title="2 · Verified"
            />
            <Step
              done={connected && domain.sslStatus === "active"}
              doneLabel="Serving your website with SSL"
              pendingLabel={verified ? "Not connected yet" : "Waiting for verification"}
              title="3 · Connected"
            />
          </div>

          {domain.error ? (
            <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[0.8rem] leading-relaxed text-amber-900">
              {domain.error}
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <MiniButton tone="gold" onClick={() => void handleCheck()} disabled={busy !== ""}>
              <Icon name="refresh" size={14} />
              {busy === "check" ? "Checking…" : "Check connection"}
            </MiniButton>
            <MiniButton tone="danger" onClick={() => void handleRemove()} disabled={busy !== ""}>
              <Icon name="trash" size={14} />
              {busy === "remove" ? "Removing…" : "Remove domain"}
            </MiniButton>
            {domain.lastCheckedAt ? (
              <span className="text-[0.76rem] text-muted">Last checked {formatDateTime(domain.lastCheckedAt)}</span>
            ) : (
              <span className="text-[0.76rem] text-muted">Not checked yet</span>
            )}
          </div>

          {!connected ? (
            <div className="mt-5">
              <h4 className="text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-muted">DNS records to add</h4>
              <div className="mt-2.5 grid gap-2.5">
                <DnsRow
                  type="TXT"
                  name={verificationRecordName(domain.domain)}
                  value={verificationRecordValue(domain.verificationToken)}
                  hint="Proves you own the domain. Verification only passes once this record is publicly visible."
                />
                <DnsRow
                  type="CNAME"
                  name={domain.domain.startsWith("www.") ? "www" : "@"}
                  value={target}
                  hint="Points the domain at our hosting. If your DNS provider does not allow a CNAME on the root (@), use its ALIAS/ANAME/CNAME flattening option, or connect the www subdomain."
                />
              </div>
              <p className="mt-2.5 text-[0.76rem] leading-relaxed text-muted">
                DNS changes can take a few minutes to a few hours to propagate. After adding the records, press Check connection.
              </p>
            </div>
          ) : null}
        </Panel>
      ) : (
        <Panel title="Your domain" description="Enter a domain you own. You will be shown the DNS records to add next.">
          <p className="text-[0.84rem] leading-relaxed text-charcoal/80">
            No domain has been entered for this website yet.
          </p>
        </Panel>
      )}

      <Panel
        title={domain ? "Change domain" : "Enter your domain"}
        description="Enter the address without http:// — for example www.yourname.com or yourname.com."
      >
        <form
          className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSave();
          }}
        >
          <Field label="Domain">
            <input
              className={inputClass}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="www.yourname.com"
              maxLength={253}
              spellCheck={false}
              autoCapitalize="none"
              inputMode="url"
            />
          </Field>
          <MiniButton type="submit" tone="ink" disabled={busy !== ""}>
            {busy === "save" ? "Saving…" : domain ? "Update domain" : "Save domain"}
          </MiniButton>
        </form>
        <p className="mt-3 text-[0.78rem] leading-relaxed text-muted">{hostingNote}</p>
      </Panel>

      <Link href={backHref} className="text-[0.82rem] text-muted underline-offset-2 hover:underline">
        Back to editor
      </Link>
    </div>
  );
}
