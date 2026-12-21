"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";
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
import { saveEvents, saveProject } from "@/lib/actions/projects";
import { PUBLISH_STATE_LABELS, projectDisplayState } from "@/lib/drafts";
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

export function EditorShell({
  project,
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
  const [content, setContent] = useState<SiteContent>(project.content);
  const [settings, setSettings] = useState<SiteSettings>(project.settings);
  const [templateSlug, setTemplateSlug] = useState(project.templateSlug);
  const [events, setEvents] = useState<EditorEvent[]>(project.events);
  const [localAssets, setLocalAssets] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"draft" | "published">(project.status);
  const [publishState, setPublishState] = useState<string>(project.publishState ?? "draft");
  const [slug, setSlug] = useState<string | null>(project.slug);
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "dirty" | "error">("saved");
  const [saveError, setSaveError] = useState("");
  const [lastSavedAt, setLastSavedAt] = useState(project.updatedAt ?? "");
  const [previewOpen, setPreviewOpen] = useState(false);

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

  useEffect(() => {
    latestRef.current = { content, settings, events, templateSlug };
  }, [content, settings, events, templateSlug]);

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

  const flush = useCallback(async () => {
    if (flushingRef.current) return;
    const latest = latestRef.current;
    const saved = savedRef.current;
    const projectChanged =
      latest.content !== saved.content || latest.settings !== saved.settings || latest.templateSlug !== saved.templateSlug;
    const eventsChanged = latest.events !== saved.events;
    if (!projectChanged && !eventsChanged) {
      setSaveState("saved");
      return;
    }

    flushingRef.current = true;
    setSaveState("saving");
    setSaveError("");
    let ok = true;
    let errorText = "";

    try {
      if (projectChanged) {
        const result = await saveProject({
          id: project.id,
          title: latest.content.title,
          content: latest.content,
          settings: latest.settings,
          templateSlug: latest.templateSlug,
        });
        if (!result.ok) {
          ok = false;
          errorText = result.error || "Your changes could not be saved. Please try again.";
        } else {
          savedRef.current = {
            ...savedRef.current,
            content: latest.content,
            settings: latest.settings,
            templateSlug: latest.templateSlug,
          };
          if (result.updatedAt) setLastSavedAt(result.updatedAt);
        }
      }

      if (ok && eventsChanged) {
        const result = await saveEvents({
          id: project.id,
          events: latest.events.map((e) => ({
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
        });
        if (!result.ok) {
          ok = false;
          errorText = result.error || "Your events could not be saved. Please try again.";
        } else {
          savedRef.current = { ...savedRef.current, events: latest.events };
        }
      }
    } catch {
      ok = false;
      errorText = "Your changes could not be saved. Check your connection and try again.";
    }

    flushingRef.current = false;
    if (!ok) {
      setSaveError(errorText);
      setSaveState("error");
      return;
    }
    if (snapshotDirty()) {
      void flushRef.current();
    } else {
      setSaveState("saved");
    }
  }, [project.id, snapshotDirty]);

  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);

  const firstRender = useRef(true);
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

  function onContentChange(next: SiteContent) {
    setContent(next);
    setSaveState("dirty");
  }

  function onSettingsChange(next: SiteSettings) {
    setSettings(next);
    setSaveState("dirty");
  }

  function onEventsChange(next: EditorEvent[]) {
    setEvents(next);
    setSaveState("dirty");
  }

  function onTemplateChange(next: string) {
    setTemplateSlug(next);
    setSaveState("dirty");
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
            <span className="mr-1 hidden text-[0.78rem] sm:inline" aria-live="polite">
              {saveState === "saving" ? (
                <span className="inline-flex items-center gap-1.5 text-muted"><span className="h-2 w-2 animate-pulse rounded-full bg-gold" /> Saving…</span>
              ) : saveState === "dirty" ? (
                <span className="inline-flex items-center gap-1.5 text-gold-deep"><span className="h-2 w-2 rounded-full bg-gold" /> Unsaved changes</span>
              ) : saveState === "error" ? (
                <button type="button" onClick={() => void flushRef.current()} className="font-medium text-red-700 underline underline-offset-4">
                  Save failed — Retry
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-muted"><Icon name="check" size={13} /> All changes saved</span>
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

        {saveState === "error" && saveError ? (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-[0.82rem] text-red-700">
            {saveError}{" "}
            <button type="button" onClick={() => void flushRef.current()} className="font-semibold underline underline-offset-4">
              Retry
            </button>
          </p>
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
                {saveState === "saved" && lastSavedAt
                  ? `Saved ${new Date(lastSavedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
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
