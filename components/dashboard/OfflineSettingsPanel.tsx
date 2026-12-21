"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";
import { usePwa } from "@/components/pwa/PwaProvider";
import {
  clearCachedContent,
  formatStorageSize,
  getOfflineCacheSummary,
  type OfflineCacheSummary,
} from "@/lib/pwa/cache-manager";
import { listDrafts, listUploads } from "@/lib/pwa/db";
import { SYNC_STATUS_LABELS, UPLOAD_STATUS_LABELS } from "@/lib/pwa/policy";
import type { OfflineDraft, OfflineUpload } from "@/lib/pwa/offline-core";
import {
  discardAllPendingChanges,
  discardDraft,
  getActiveOfflineOwner,
  removeUpload,
  resolveDraftKeepLocal,
  retryDraft,
  retryUpload,
  subscribeOfflineChange,
  syncAllPending,
} from "@/lib/pwa/sync";

type PanelSnapshot = {
  summary: OfflineCacheSummary;
  drafts: OfflineDraft[];
  uploads: OfflineUpload[];
};

function statusTone(status: string): string {
  if (status === "failed" || status === "conflict") return "bg-red-50 text-red-700 border-red-200";
  if (status === "syncing") return "bg-cream text-gold-deep border-line";
  if (status === "waiting" || status === "local") return "bg-[#fdf6e8] text-gold-deep border-gold/30";
  return "bg-cream text-charcoal/75 border-line";
}

export function OfflineSettingsPanel({ ownerId }: { ownerId: string }) {
  const { online, isStandalone, isIos } = usePwa();
  const [snapshot, setSnapshot] = useState<PanelSnapshot | null>(null);
  const [busy, setBusy] = useState<"" | "sync" | "clear" | "discard" | "item">("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const refresh = useCallback(async () => {
    const [summary, drafts, uploads] = await Promise.all([
      getOfflineCacheSummary(),
      listDrafts(),
      listUploads(),
    ]);
    setSnapshot({
      summary,
      drafts: drafts
        .filter((draft) => !ownerId || draft.ownerId === ownerId)
        .sort((a, b) => b.savedAt - a.savedAt),
      uploads: uploads
        .filter((upload) => (!ownerId || upload.ownerId === ownerId) && upload.status !== "synced")
        .sort((a, b) => b.createdAt - a.createdAt),
    });
  }, [ownerId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refresh();
    }, 0);
    const unsubscribe = subscribeOfflineChange(() => {
      void refresh();
    });
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [refresh]);

  const pendingCount = (snapshot?.drafts.length ?? 0) + (snapshot?.uploads.length ?? 0);

  async function handleSync() {
    if (!online) {
      setMessage({ ok: false, text: "Connect to the internet to sync your saved changes." });
      return;
    }
    setBusy("sync");
    setMessage(null);
    try {
      await syncAllPending(ownerId || undefined);
      await refresh();
      setMessage({ ok: true, text: "Sync check complete. Anything still listed below needs attention." });
    } finally {
      setBusy("");
    }
  }

  async function handleClearCaches() {
    setBusy("clear");
    setMessage(null);
    try {
      await clearCachedContent();
      await refresh();
      setMessage({ ok: true, text: "Cached pages, images and media were cleared. Your saved drafts and queued uploads are still on this device." });
    } finally {
      setBusy("");
    }
  }

  async function handleDiscardAll() {
    const owner = ownerId || getActiveOfflineOwner() || "";
    if (!owner) return;
    if (!window.confirm("Delete all unsynced drafts and queued uploads stored on this device? This cannot be undone.")) {
      return;
    }
    setBusy("discard");
    setMessage(null);
    try {
      await discardAllPendingChanges(owner);
      await refresh();
      setMessage({ ok: true, text: "Saved offline changes were removed from this device." });
    } finally {
      setBusy("");
    }
  }

  async function handleDraftAction(draft: OfflineDraft, action: "sync" | "force" | "discard") {
    setBusy("item");
    setMessage(null);
    try {
      if (action === "discard") {
        await discardDraft(draft.key);
      } else {
        const result = action === "force" ? await resolveDraftKeepLocal(draft.key) : await retryDraft(draft.key);
        if (result.ok) {
          setMessage({ ok: true, text: `"${draft.snapshot.title || "Untitled website"}" is synced.` });
        } else {
          setMessage({ ok: false, text: result.error });
        }
      }
      await refresh();
    } finally {
      setBusy("");
    }
  }

  async function handleUploadAction(upload: OfflineUpload, action: "retry" | "remove") {
    setBusy("item");
    setMessage(null);
    try {
      if (action === "remove") {
        await removeUpload(upload.id);
      } else {
        const outcome = await retryUpload(upload.id);
        if (!outcome.ok) {
          setMessage({
            ok: false,
            text:
              outcome.code === "waiting"
                ? "Still offline — this photo stays saved on this device and will upload when you reconnect."
                : "The upload could not be completed yet. Check the note below and try again.",
          });
        } else {
          setMessage({ ok: true, text: `${upload.fileName} uploaded.` });
        }
      }
      await refresh();
    } finally {
      setBusy("");
    }
  }

  const statCards: { label: string; value: string; detail: string; icon: IconName }[] = [
    {
      label: "App",
      value: isStandalone ? "Installed" : "Not installed yet",
      detail: isStandalone
        ? "Celebora opens from your Home Screen or app list."
        : isIos
          ? "Add Celebora to your Home Screen from Safari."
          : "Install Celebora for quick access and offline use.",
      icon: "download",
    },
    {
      label: "Saved on this device",
      value: snapshot ? `${snapshot.summary.totalEntries} cached items` : "Checking…",
      detail: snapshot
        ? `${formatStorageSize(snapshot.summary.usageBytes)} used by Celebora on this browser${snapshot.summary.quotaBytes ? ` of ${formatStorageSize(snapshot.summary.quotaBytes)} available` : ""}.`
        : "Counting cached pages, images and styles.",
      icon: "layers",
    },
    {
      label: "Offline changes",
      value: pendingCount === 0 ? "Nothing pending" : `${pendingCount} item${pendingCount === 1 ? "" : "s"} to sync`,
      detail:
        pendingCount === 0
          ? "Drafts and queued uploads appear here until they reach Celebora."
          : online
            ? "Syncing happens automatically when you're online."
            : "Waiting for an internet connection.",
      icon: "refresh",
    },
  ];

  return (
    <section className="rounded-[1.75rem] border border-line bg-white p-6 shadow-[var(--shadow-soft)] sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <h2 className="font-display text-[1.35rem] text-ink">Offline &amp; app</h2>
          <p className="mt-2 text-[0.9rem] leading-relaxed text-muted">
            Install Celebora on your phone or computer, keep pages you visit available without a connection, and manage what is stored on this device.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isStandalone ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-4 py-2 text-[0.8rem] font-medium text-gold-deep">
              <Icon name="check-circle" size={14} />
              Installed on this device
            </span>
          ) : (
            <InstallAppButton
              tone="gold"
              showWhenUnavailable
              label={isIos ? "How to install on iPhone" : "Install Celebora"}
            />
          )}
        </div>
      </div>

      {message ? (
        <p
          role="status"
          className={`mt-4 rounded-2xl border px-4 py-3 text-[0.86rem] ${
            message.ok ? "border-line bg-blush-soft text-gold-deep" : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </p>
      ) : null}

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {statCards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-line bg-cream/40 p-4">
            <span className="inline-flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-muted">
              <Icon name={card.icon} size={13} />
              {card.label}
            </span>
            <p className="mt-2 text-[0.98rem] font-semibold text-ink">{card.value}</p>
            <p className="mt-1 text-[0.78rem] leading-relaxed text-muted">{card.detail}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void handleSync()}
          disabled={busy !== "" || !online}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink disabled:opacity-50"
          title={online ? undefined : "Connect to the internet to sync"}
        >
          <Icon name="refresh" size={14} />
          {busy === "sync" ? "Syncing…" : "Sync now"}
        </button>
        <button
          type="button"
          onClick={() => void handleClearCaches()}
          disabled={busy !== ""}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink disabled:opacity-50"
        >
          <Icon name="trash" size={14} />
          {busy === "clear" ? "Clearing…" : "Clear cached pages & images"}
        </button>
        {pendingCount > 0 ? (
          <button
            type="button"
            onClick={() => void handleDiscardAll()}
            disabled={busy !== ""}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-[0.8rem] font-medium text-red-700 transition hover:border-red-300 disabled:opacity-50"
          >
            <Icon name="trash" size={14} />
            {busy === "discard" ? "Removing…" : "Delete saved offline changes"}
          </button>
        ) : null}
      </div>

      {!online ? (
        <p className="mt-3 text-[0.8rem] text-muted">
          You&apos;re offline. Saving drafts and queueing photos still works; syncing, publishing, payments and sign-in need an internet connection.
        </p>
      ) : null}

      {pendingCount > 0 ? (
        <div className="mt-6 flex flex-col gap-3">
          <h3 className="text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-muted">
            Waiting on this device
          </h3>
          {snapshot?.drafts.map((draft) => (
            <div key={draft.key} className="rounded-2xl border border-line bg-cream/30 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[0.88rem] font-medium text-ink">
                    {draft.snapshot.title || "Untitled website"}
                  </p>
                  <p className="text-[0.76rem] text-muted">
                    {draft.kind === "editor" ? "Website draft" : "Website details"} · saved{" "}
                    {new Date(draft.savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <span className={`rounded-full border px-2.5 py-1 text-[0.66rem] font-semibold uppercase tracking-[0.12em] ${statusTone(draft.status)}`}>
                  {SYNC_STATUS_LABELS[draft.status]}
                </span>
              </div>
              {draft.error ? <p className="mt-2 text-[0.78rem] leading-relaxed text-red-700">{draft.error}</p> : null}
              <div className="mt-3 flex flex-wrap gap-2">
                {draft.status === "conflict" ? (
                  <button
                    type="button"
                    onClick={() => void handleDraftAction(draft, "force")}
                    disabled={busy !== "" || !online}
                    className="rounded-full bg-ink px-3.5 py-1.5 text-[0.75rem] font-medium text-ivory transition hover:bg-charcoal disabled:opacity-50"
                  >
                    Keep my changes
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleDraftAction(draft, "sync")}
                    disabled={busy !== "" || !online}
                    className="rounded-full bg-ink px-3.5 py-1.5 text-[0.75rem] font-medium text-ivory transition hover:bg-charcoal disabled:opacity-50"
                  >
                    {draft.status === "failed" ? "Retry sync" : "Sync now"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleDraftAction(draft, "discard")}
                  disabled={busy !== ""}
                  className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[0.75rem] font-medium text-muted transition hover:border-ink hover:text-ink disabled:opacity-50"
                >
                  {draft.status === "conflict" ? "Discard mine" : "Discard draft"}
                </button>
              </div>
            </div>
          ))}

          {snapshot?.uploads.map((upload) => (
            <div key={upload.id} className="rounded-2xl border border-line bg-cream/30 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[0.88rem] font-medium text-ink">{upload.fileName}</p>
                  <p className="text-[0.76rem] text-muted">
                    Gallery photo · {formatStorageSize(upload.size)}
                  </p>
                </div>
                <span className={`rounded-full border px-2.5 py-1 text-[0.66rem] font-semibold uppercase tracking-[0.12em] ${statusTone(upload.status)}`}>
                  {UPLOAD_STATUS_LABELS[upload.status]}
                </span>
              </div>
              {upload.error ? <p className="mt-2 text-[0.78rem] leading-relaxed text-red-700">{upload.error}</p> : null}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleUploadAction(upload, "retry")}
                  disabled={busy !== "" || !online}
                  className="rounded-full bg-ink px-3.5 py-1.5 text-[0.75rem] font-medium text-ivory transition hover:bg-charcoal disabled:opacity-50"
                >
                  {upload.status === "failed" ? "Retry upload" : "Upload now"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleUploadAction(upload, "remove")}
                  disabled={busy !== ""}
                  className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[0.75rem] font-medium text-muted transition hover:border-ink hover:text-ink disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
