"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";
import { usePwa } from "@/components/pwa/PwaProvider";
import { TemplateSite } from "@/components/templates/TemplateSite";
import { ContentTab } from "@/components/editor/ContentTab";
import { DesignTab } from "@/components/editor/DesignTab";
import { SectionsTab } from "@/components/editor/SectionsTab";
import { EventsTab } from "@/components/editor/EventsTab";
import { GalleryTab } from "@/components/editor/GalleryTab";
import { PrivacyTab } from "@/components/editor/PrivacyTab";
import { PublishTab } from "@/components/editor/PublishTab";
import { DraftExpiryNotice } from "@/components/ui/DraftExpiry";
import type { EditorEvent, EditorProject } from "@/components/editor/types";
import { PUBLISH_STATE_LABELS, projectDisplayState } from "@/lib/drafts";
import {
  draftKey,
  snapshotsEqual,
  type DraftSnapshot,
  type OfflineDraft,
} from "@/lib/pwa/offline-core";
import { SYNC_STATUS_LABELS } from "@/lib/pwa/policy";
import { getDraft } from "@/lib/pwa/db";
import {
  claimOfflineOwner,
  discardDraft,
  resolveDraftKeepLocal,
  saveDraftLocal,
  syncDraft,
} from "@/lib/pwa/sync";
import { isCelebrationOver } from "@/lib/countdown-schedule";
import type { TemplateDef } from "@/lib/templates";
import type { ProjectEvent, SiteContent, SiteRenderData, SiteSettings } from "@/lib/types";

type TabKey = "content" | "design" | "sections" | "events" | "gallery" | "privacy" | "publish";

const TABS: { key: TabKey; label: string; icon: IconName }[] = [
  { key: "content", label: "Content", icon: "edit" },
  { key: "design", label: "Design", icon: "palette" },
  { key: "sections", label: "Sections", icon: "layout" },
  { key: "events", label: "Events", icon: "calendar" },
  { key: "gallery", label: "Gallery", icon: "camera" },
  { key: "privacy", label: "Privacy", icon: "shield" },
  { key: "publish", label: "Publish", icon: "globe" },
];

type Snapshot = { content: SiteContent; settings: SiteSettings; events: EditorEvent[]; templateSlug: string };

type SyncUiState = "dirty" | "saving" | "local" | "waiting" | "synced" | "failed" | "conflict";

function snapshotToDraft(snapshot: Snapshot): DraftSnapshot {
  return {
    title: snapshot.content.title,
    content: snapshot.content,
    settings: snapshot.settings,
    templateSlug: snapshot.templateSlug,
    events: snapshot.events.map((e) => ({
      name: e.name,
      event_date: e.event_date,
      start_time: e.start_time,
      end_time: e.end_time,
      venue: e.venue,
      address: e.address,
      description: e.description,
      dress_code: e.dress_code,
      image_url: e.image_url,
    })),
  };
}

function draftToSnapshot(draft: DraftSnapshot, fallback: Snapshot): Snapshot {
  return {
    content: draft.content,
    settings: draft.settings ?? fallback.settings,
    templateSlug: draft.templateSlug ?? fallback.templateSlug,
    events: draft.events
      ? draft.events.map((e, index) => ({
          key: fallback.events[index]?.key ?? `synced-${index}`,
          ...e,
        }))
      : fallback.events,
  };
}

export function EditorShell({
  project,
  ownerId,
  templates,
  planActive,
  planName,
  planStatus,
  serverNowMs,
  initialTab = "content",
  justPaid = false,
  autoPublish = false,
}: {
  project: EditorProject;
  ownerId: string;
  templates: TemplateDef[];
  planActive: boolean;
  planName: string;
  planStatus: "none" | "active" | "expired" | "cancelled";
  serverNowMs: number;
  initialTab?: TabKey;
  justPaid?: boolean;
  autoPublish?: boolean;
}) {
  const router = useRouter();
  const { online } = usePwa();
  const [content, setContent] = useState<SiteContent>(project.content);
  const [settings, setSettings] = useState<SiteSettings>(project.settings);
  const [templateSlug, setTemplateSlug] = useState(project.templateSlug);
  const [events, setEvents] = useState<EditorEvent[]>(project.events);
  const [localAssets, setLocalAssets] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"draft" | "published">(project.status);
  const [publishState, setPublishState] = useState<string>(project.publishState ?? "draft");
  const [slug, setSlug] = useState<string | null>(project.slug);
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [saveState, setSaveState] = useState<SyncUiState>("synced");
  const saveStateRef = useRef<SyncUiState>("synced");
  const [saveError, setSaveError] = useState("");
  const [lastSavedAt, setLastSavedAt] = useState(project.updatedAt ?? "");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [conflictBusy, setConflictBusy] = useState(false);
  const draftStorageKey = draftKey(ownerId, project.id);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.slug === templateSlug) ?? templates.find((t) => t.slug === project.templateSlug) ?? templates[0],
    [templates, templateSlug, project.templateSlug],
  );

  const albums = project.albums;
  const mediaUrls = useMemo(() => ({ ...project.assetUrls, ...localAssets }), [project.assetUrls, localAssets]);

  const latestRef = useRef<Snapshot>({ content, settings, events, templateSlug });
  const savedRef = useRef<Snapshot>({ content, settings, events, templateSlug });
  const flushingRef = useRef(false);
  const flushRef = useRef<() => Promise<void>>(async () => undefined);
  const baseUpdatedAtRef = useRef<string | null>(project.updatedAt ?? null);
  const pausedRef = useRef(false);
  const changeVersionRef = useRef(0);

  useEffect(() => {
    latestRef.current = { content, settings, events, templateSlug };
  }, [content, settings, events, templateSlug]);

  useEffect(() => {
    saveStateRef.current = saveState;
  }, [saveState]);

  const snapshotDirty = useCallback((): boolean => {
    const latest = latestRef.current;
    const saved = savedRef.current;
    return (
      latest.content !== saved.content ||
      latest.settings !== saved.settings ||
      latest.events !== saved.events ||
      latest.templateSlug !== saved.templateSlug
    );
  }, []);

  const firstRender = useRef(true);

  const flush = useCallback(async () => {
    if (flushingRef.current) return;
    if (pausedRef.current) return;
    const latest = latestRef.current;
    if (!snapshotDirty()) {
      setSaveState("synced");
      return;
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      await saveDraftLocal({
        ownerId,
        projectId: project.id,
        kind: "editor",
        snapshot: snapshotToDraft(latest),
        baseUpdatedAt: baseUpdatedAtRef.current,
        status: "waiting",
      });
      setSaveError("");
      setSaveState("waiting");
      return;
    }

    flushingRef.current = true;
    let resync = false;
    setSaveState("saving");
    setSaveError("");
    try {
      const snapshot = snapshotToDraft(latest);
      const versionAtStart = changeVersionRef.current;
      await saveDraftLocal({
        ownerId,
        projectId: project.id,
        kind: "editor",
        snapshot,
        baseUpdatedAt: baseUpdatedAtRef.current,
        status: "waiting",
      });
      const result = await syncDraft({ key: draftStorageKey });
      if (result.ok) {
        if (result.updatedAt) {
          baseUpdatedAtRef.current = result.updatedAt;
          setLastSavedAt(result.updatedAt);
        }
        const savedSnapshot = draftToSnapshot(result.snapshot, savedRef.current);
        if (changeVersionRef.current === versionAtStart && snapshotsEqual(result.snapshot, snapshot)) {
          savedRef.current = {
            content: latest.content,
            settings: latest.settings,
            templateSlug: latest.templateSlug,
            events: latest.events,
          };
        } else {
          savedRef.current = savedSnapshot;
          resync = true;
        }
        setSaveError("");
        setSaveState("synced");
        return;
      }
      if (result.updatedAt) baseUpdatedAtRef.current = result.updatedAt;
      if (result.code === "conflict") {
        pausedRef.current = true;
        setSaveError(result.error || "This website was changed somewhere else since you opened it.");
        setSaveState("conflict");
        return;
      }
      if (result.code === "offline") {
        setSaveError("");
        setSaveState("waiting");
        return;
      }
      setSaveError(result.error || "Your changes could not be synced. Please try again.");
      setSaveState("failed");
    } catch {
      setSaveError("Your changes could not be synced. They are still saved on this device.");
      setSaveState("failed");
    } finally {
      flushingRef.current = false;
      if (resync) window.setTimeout(() => void flushRef.current(), 0);
    }
  }, [draftStorageKey, ownerId, project.id, snapshotDirty]);

  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);

  const localSaveReady = useRef(false);
  useEffect(() => {
    if (!localSaveReady.current) {
      localSaveReady.current = true;
      return;
    }
    if (!ownerId) return;
    const timer = window.setTimeout(() => {
      const snapshot = snapshotToDraft(latestRef.current);
      const onlineNow = typeof navigator === "undefined" ? true : navigator.onLine;
      const status = pausedRef.current ? undefined : onlineNow ? "local" : "waiting";
      void saveDraftLocal({
        ownerId,
        projectId: project.id,
        kind: "editor",
        snapshot,
        baseUpdatedAt: baseUpdatedAtRef.current,
        status,
      })
        .then((record) => {
          if (pausedRef.current) return;
          const nextState = record.status as SyncUiState;
          setSaveState((prev) => (prev === "dirty" || prev === "local" || prev === "waiting" ? nextState : prev));
        })
        .catch(() => undefined);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [content, settings, events, templateSlug, ownerId, project.id]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        await claimOfflineOwner(ownerId);
        const draft: OfflineDraft | null = await getDraft(draftStorageKey);
        if (cancelled || !draft || draft.kind !== "editor") return;
        if (draft.baseUpdatedAt) baseUpdatedAtRef.current = draft.baseUpdatedAt;
        const snap = draftToSnapshot(draft.snapshot, latestRef.current);
        latestRef.current = snap;
        setContent(snap.content);
        setSettings(snap.settings);
        setTemplateSlug(snap.templateSlug);
        setEvents(snap.events);
        if (draft.status === "failed" || draft.status === "conflict") {
          pausedRef.current = true;
          setSaveError(draft.error || "Your saved changes could not be synced. Please try again.");
          setSaveState(draft.status);
        } else if (draft.status === "syncing") {
          setSaveState(typeof navigator !== "undefined" && !navigator.onLine ? "waiting" : "local");
        } else {
          setSaveState(draft.status);
        }
      } catch {
        // Offline draft storage is optional; the editor still works online.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [draftStorageKey, ownerId]);

  useEffect(() => {
    const onOnline = () => {
      if (pausedRef.current) {
        if (saveStateRef.current === "failed") {
          pausedRef.current = false;
          setSaveError("");
          setSaveState("local");
          void flushRef.current();
        }
        return;
      }
      if (snapshotDirty()) void flushRef.current();
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [snapshotDirty]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (!snapshotDirty()) return;
    const timer = setTimeout(() => {
      void flushRef.current();
    }, 1000);
    return () => clearTimeout(timer);
  }, [content, settings, events, templateSlug, snapshotDirty]);

  function markDirty() {
    changeVersionRef.current += 1;
    if (!pausedRef.current) setSaveState("dirty");
  }

  function onContentChange(next: SiteContent) {
    setContent(next);
    markDirty();
  }

  function onSettingsChange(next: SiteSettings) {
    setSettings(next);
    markDirty();
  }

  function onEventsChange(next: EditorEvent[]) {
    setEvents(next);
    markDirty();
  }

  function onTemplateChange(next: string) {
    setTemplateSlug(next);
    markDirty();
  }

  async function handleRetrySync() {
    pausedRef.current = false;
    setSaveError("");
    setSaveState("local");
    await flushRef.current();
  }

  async function handleKeepLocal() {
    if (conflictBusy) return;
    setConflictBusy(true);
    setSaveError("");
    try {
      const result = await resolveDraftKeepLocal(draftStorageKey);
      if (result.ok) {
        pausedRef.current = false;
        if (result.updatedAt) {
          baseUpdatedAtRef.current = result.updatedAt;
          setLastSavedAt(result.updatedAt);
        }
        const latest = latestRef.current;
        const savedSnapshot = draftToSnapshot(result.snapshot, savedRef.current);
        savedRef.current = snapshotsEqual(result.snapshot, snapshotToDraft(latest))
          ? { content: latest.content, settings: latest.settings, templateSlug: latest.templateSlug, events: latest.events }
          : savedSnapshot;
        setSaveState("synced");
        if (snapshotDirty()) void flushRef.current();
        return;
      }
      if (result.code === "offline" || result.code === "network") {
        setSaveError("Connect to the internet to resolve this sync conflict.");
        return;
      }
      if (result.updatedAt) baseUpdatedAtRef.current = result.updatedAt;
      setSaveError(result.error || "Your changes could not be synced. Please try again.");
      if (result.code !== "conflict") {
        pausedRef.current = false;
        setSaveState("failed");
      }
    } finally {
      setConflictBusy(false);
    }
  }

  async function handleUseServer() {
    if (conflictBusy) return;
    setConflictBusy(true);
    try {
      await discardDraft(draftStorageKey);
    } catch {
      // ignore
    }
    window.location.reload();
  }

  function onAsset(path: string, url: string) {
    setLocalAssets((prev) => ({ ...prev, [path]: url }));
  }

  const previewData: SiteRenderData = useMemo(() => {
    const previewEvents: ProjectEvent[] = events.map((e, index) => ({
      id: e.key,
      project_id: project.id,
      name: e.name || "Event",
      event_date: e.event_date,
      start_time: e.start_time,
      end_time: e.end_time,
      venue: e.venue,
      address: e.address,
      description: e.description,
      dress_code: e.dress_code,
      image_url: e.image_url,
      sort_order: index,
    }));
    const visibleAlbums = albums
      .map((album) => ({ ...album, media: album.media.filter((m) => m.status !== "pending" && m.status !== "rejected") }))
      .filter((album) => album.media.length > 0);
    return {
      content,
      settings: {
        ...settings,
        privacy: { ...settings.privacy, sitePasswordHash: undefined, galleryPasswordHash: undefined },
      },
      events: previewEvents,
      albums: visibleAlbums,
      mediaUrls,
      slug: undefined,
      occasionName: project.occasionLabel,
      categorySlug: project.categorySlug,
      isPastEvent: isCelebrationOver(content.date, previewEvents),
      galleryUnlocked: true,
      mode: "preview",
    };
  }, [content, settings, events, albums, mediaUrls, project.id, project.occasionLabel, project.categorySlug]);

  const published = status === "published" && Boolean(slug);
  const displayState = projectDisplayState({
    status,
    published_at: project.publishedAt ?? null,
    publish_state: publishState,
  });

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/dashboard"
              aria-label="Back to dashboard"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-white text-ink transition hover:border-ink"
            >
              <Icon name="arrow-left" size={16} />
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate font-display text-[1.5rem] leading-tight text-ink sm:text-[1.75rem]">
                  {content.title.trim() || "Untitled website"}
                </h1>
                <span
                  className={`rounded-full px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.14em] ${
                    displayState === "published"
                      ? "bg-ink text-ivory"
                      : displayState === "paid"
                        ? "bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] text-ink"
                        : "bg-cream text-gold-deep"
                  }`}
                >
                  {PUBLISH_STATE_LABELS[displayState]}
                </span>
              </div>
              <p className="mt-0.5 text-[0.8rem] text-muted">
                {project.occasionLabel} · {activeTemplate?.name ?? templateSlug} design
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[0.72rem] sm:text-[0.78rem]" aria-live="polite">
              {saveState === "saving" ? (
                <span className="inline-flex items-center gap-1.5 text-muted"><span className="h-2 w-2 animate-pulse rounded-full bg-gold" /> Syncing…</span>
              ) : saveState === "dirty" ? (
                <span className="inline-flex items-center gap-1.5 text-gold-deep"><span className="h-2 w-2 rounded-full bg-gold" /> Unsaved changes</span>
              ) : saveState === "local" ? (
                <span className="inline-flex items-center gap-1.5 text-muted"><Icon name="check" size={13} /> Saved on this device</span>
              ) : saveState === "waiting" ? (
                <span className="inline-flex items-center gap-1.5 text-gold-deep"><span className="h-2 w-2 rounded-full bg-gold" /> Waiting to sync</span>
              ) : saveState === "failed" ? (
                <button type="button" onClick={() => void handleRetrySync()} className="inline-flex items-center gap-1.5 font-medium text-red-700 underline underline-offset-4">
                  Sync failed — Retry
                </button>
              ) : saveState === "conflict" ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-red-700"><span className="h-2 w-2 rounded-full bg-red-600" /> Sync conflict</span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-muted"><Icon name="check" size={13} /> Synced</span>
              )}
            </span>
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink xl:hidden"
            >
              <Icon name="eye" size={14} />
              Preview
            </button>
            {published && slug ? (
              <a
                href={`/w/${slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink"
              >
                <Icon name="external" size={14} />
                View live
              </a>
            ) : null}
            <button
              type="button"
              onClick={() => setTab("publish")}
              className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-4 py-2 text-[0.8rem] font-semibold text-ink shadow-[var(--shadow-gold)] transition hover:brightness-[1.04]"
            >
              <Icon name={published ? "share" : "globe"} size={14} />
              {published ? "Share" : "Publish"}
            </button>
          </div>
        </div>

        {displayState !== "published" && project.expiresAt ? (
          <DraftExpiryNotice expiresAt={project.expiresAt} serverNowMs={serverNowMs} />
        ) : null}

        {!online ? (
          <p role="status" className="rounded-2xl border border-line bg-blush-soft px-4 py-2.5 text-[0.82rem] text-gold-deep">
            You&apos;re offline. Keep editing — changes are saved on this device and sync when you reconnect. Photo uploads, publishing, payments and password changes need an internet connection.
          </p>
        ) : null}

        {saveState === "failed" ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-[0.82rem] text-red-700">
            <span>
              {saveError || "Your changes could not be synced."} Your changes are saved on this device and have not been published yet.{" "}
              <span className="font-medium">{SYNC_STATUS_LABELS.local}</span> — they will sync when you reconnect.
            </span>
            <button type="button" onClick={() => void handleRetrySync()} className="font-semibold underline underline-offset-4">
              Retry sync
            </button>
          </div>
        ) : null}

        {saveState === "waiting" ? (
          <p role="status" className="rounded-2xl border border-gold/40 bg-gold/10 px-4 py-2.5 text-[0.82rem] text-ink">
            {SYNC_STATUS_LABELS.local}. {SYNC_STATUS_LABELS.waiting} — your changes are not live yet. They will sync automatically when you reconnect.
          </p>
        ) : null}

        {saveState === "conflict" ? (
          <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-[0.82rem] text-amber-900">
            <div>
              <p className="font-semibold">Sync conflict — this website was changed somewhere else since you opened it.</p>
              <p className="mt-1">
                {saveError ? `${saveError} ` : ""}Your changes are saved on this device only and are not live yet. Choose which version to keep.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={conflictBusy}
                onClick={() => void handleKeepLocal()}
                className="rounded-full bg-ink px-4 py-1.5 text-[0.78rem] font-semibold text-ivory transition hover:bg-charcoal disabled:opacity-60"
              >
                {conflictBusy ? "Syncing…" : "Keep my changes"}
              </button>
              <button
                type="button"
                disabled={conflictBusy}
                onClick={() => void handleUseServer()}
                className="rounded-full border border-ink/20 bg-white px-4 py-1.5 text-[0.78rem] font-semibold text-ink transition hover:border-ink disabled:opacity-60"
              >
                Use the latest server version
              </button>
            </div>
          </div>
        ) : null}

        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Editor sections">
          {TABS.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.key)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[0.82rem] font-medium transition ${
                  active ? "bg-ink text-ivory shadow-[var(--shadow-soft)]" : "border border-line bg-white text-charcoal/80 hover:border-gold/60 hover:text-ink"
                }`}
              >
                <Icon name={item.icon} size={14} />
                {item.label}
                {item.key === "gallery" && albums.some((a) => a.media.some((m) => m.status === "pending")) ? (
                  <span className="ml-0.5 h-1.5 w-1.5 rounded-full bg-[#d98a6c]" aria-label="Pending guest photos" />
                ) : null}
              </button>
            );
          })}
        </div>
      </header>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,430px)_minmax(0,1fr)]">
        <div className="min-w-0">
          {tab === "content" ? (
            <ContentTab
              projectId={project.id}
              categorySlug={project.categorySlug}
              content={content}
              mediaUrls={mediaUrls}
              onChange={onContentChange}
              onAsset={onAsset}
            />
          ) : null}
          {tab === "design" ? (
            <DesignTab
              projectId={project.id}
              settings={settings}
              templateSlug={templateSlug}
              templates={templates}
              mediaUrls={mediaUrls}
              onChange={onSettingsChange}
              onTemplateChange={onTemplateChange}
              onAsset={onAsset}
            />
          ) : null}
          {tab === "sections" ? <SectionsTab settings={settings} categorySlug={project.categorySlug} onChange={onSettingsChange} /> : null}
          {tab === "events" ? (
            <EventsTab projectId={project.id} events={events} mediaUrls={mediaUrls} onChange={onEventsChange} onAsset={onAsset} />
          ) : null}
          {tab === "gallery" ? (
            <GalleryTab
              projectId={project.id}
              ownerId={ownerId}
              albums={albums}
              guestUploadsEnabled={settings.privacy.guestUploadsEnabled}
              onToggleGuestUploads={(next) =>
                onSettingsChange({ ...settings, privacy: { ...settings.privacy, guestUploadsEnabled: next } })
              }
            />
          ) : null}
          {tab === "privacy" ? <PrivacyTab projectId={project.id} settings={settings} onChange={onSettingsChange} /> : null}
          {tab === "publish" ? (
            <PublishTab
              projectId={project.id}
              title={content.title}
              status={status}
              slug={slug}
              planActive={planActive}
              planName={planName}
              planStatus={planStatus}
              publishState={publishState}
              expiresAt={project.expiresAt ?? null}
              publishedAt={project.publishedAt ?? null}
              serverNowMs={serverNowMs}
              justPaid={justPaid}
              autoPublish={autoPublish}
              onBeforePublish={() => flushRef.current()}
              onStatusChange={(next) => {
                setStatus(next.status);
                setSlug(next.slug);
                if (next.publishState) setPublishState(next.publishState);
                router.refresh();
              }}
            />
          ) : null}

          {tab !== "publish" ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[0.76rem] text-muted">
              <span>
                {saveState === "synced" && lastSavedAt
                  ? `Saved ${new Date(lastSavedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                  : saveState === "local" || saveState === "waiting" || saveState === "failed" || saveState === "conflict"
                    ? `${SYNC_STATUS_LABELS.local} — not synced yet`
                    : saveState === "saving"
                      ? "Syncing…"
                      : "Changes save automatically."}
              </span>
              <Link href={`/dashboard/websites/${project.id}/preview`} className="inline-flex items-center gap-1.5 font-medium text-ink underline-offset-4 hover:underline">
                <Icon name="eye" size={13} />
                Open full preview
              </Link>
            </div>
          ) : null}
        </div>

        {/* Desktop live preview beside controls */}
        <div className="hidden min-w-0 xl:block">
          <div className="sticky top-6">
            <div className="overflow-hidden rounded-[1.5rem] border border-line bg-white shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
                <span className="eyebrow text-gold-deep">
                  <Icon name="eye" size={13} />
                  Live preview
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[0.72rem] text-muted">Updates as you type</span>
                  <Link
                    href={`/dashboard/websites/${project.id}/preview`}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1 text-[0.74rem] font-medium text-ink transition hover:border-ink"
                  >
                    <Icon name="external" size={12} />
                    Full page
                  </Link>
                </div>
              </div>
              <div className="max-h-[calc(100vh-13rem)] overflow-y-auto overflow-x-hidden bg-cream/40">
                <div style={{ zoom: 0.56 }} aria-label="Website preview">
                  <TemplateSite data={previewData} templateSlug={templateSlug} template={activeTemplate} animate={false} countdownDownload />
                </div>
              </div>
            </div>
            <p className="mt-2 text-center text-[0.72rem] text-muted">
              Previewed at a reduced scale. Open the full page to see it at real size.
            </p>
          </div>
        </div>
      </div>

      {/* Mobile / tablet preview overlay */}
      {previewOpen ? (
        <div className="fixed inset-0 z-[80] flex flex-col bg-ink/70 backdrop-blur-sm xl:hidden" role="dialog" aria-modal="true" aria-label="Website preview">
          <div className="flex items-center justify-between gap-3 bg-ink px-4 py-3 text-ivory">
            <span className="inline-flex items-center gap-2 text-[0.85rem] font-medium">
              <Icon name="eye" size={15} />
              Live preview
            </span>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-full bg-ivory px-4 py-1.5 text-[0.8rem] font-semibold text-ink"
            >
              <Icon name="close" size={14} />
              Close
            </button>
          </div>
          <div className="flex-1 overflow-y-auto bg-ivory">
            <TemplateSite data={previewData} templateSlug={templateSlug} template={activeTemplate} animate={false} countdownDownload />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function EditorFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-10 w-64 animate-pulse rounded-full bg-cream" />
      <div className="h-10 w-full animate-pulse rounded-full bg-cream" />
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="h-[520px] animate-pulse rounded-[1.5rem] bg-cream" />
        <div className="hidden h-[520px] animate-pulse rounded-[1.5rem] bg-cream xl:block" />
      </div>
    </div>
  );
}
