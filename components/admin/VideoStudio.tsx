"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Badge, Card, Empty, INPUT_CLASS, LABEL_CLASS, PageHead } from "@/components/admin/AdminKit";
import { Icon } from "@/components/ui/Icon";
import {
  AD_ASPECT_KEYS,
  AD_ASPECTS,
  AD_DURATIONS,
  AD_MUSIC,
  AD_MUSIC_KEYS,
  AD_TITLE_MAX,
  AD_VOICE_KEYS,
  AD_VOICES,
  durationLabel,
  isActiveStatus,
  mediaUrlFor,
  type AdAspect,
  type AdDuration,
  type AdMusic,
  type AdVideoRow,
  type AdVideoStatus,
  type AdVoice,
} from "@/lib/video-studio/types";

const GOLD_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-5 py-2.5 text-[0.82rem] font-semibold text-ink shadow-[var(--shadow-gold)] transition hover:brightness-[1.04] disabled:cursor-not-allowed disabled:opacity-60";
const GHOST_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-gold/70 disabled:cursor-not-allowed disabled:opacity-50";
const DURATION_LABELS: Record<AdDuration, string> = {
  60: "1 minute",
  90: "1.5 minutes",
  120: "2 minutes",
};
const DEFAULT_FORM = {
  title: "Celebora — Your Celebration Website",
  duration: 90 as AdDuration,
  aspect: "16:9" as AdAspect,
  voice: "female" as AdVoice,
  music: "warm" as AdMusic,
};

type FormState = typeof DEFAULT_FORM;

function formatWhen(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  }).format(date);
}

function formatSize(bytes: number | null): string {
  if (bytes == null) return "—";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function statusMeta(status: AdVideoStatus): { label: string; tone: "success" | "warning" | "gold" | "danger" } {
  switch (status) {
    case "ready":
      return { label: "Ready", tone: "success" };
    case "queued":
      return { label: "Queued", tone: "warning" };
    case "rendering":
      return { label: "Rendering", tone: "gold" };
    default:
      return { label: "Failed", tone: "danger" };
  }
}

function statusRank(status: AdVideoStatus): number {
  switch (status) {
    case "ready":
      return 3;
    case "failed":
      return 2;
    case "rendering":
      return 1;
    default:
      return 0;
  }
}

function sortVideos(list: AdVideoRow[]): AdVideoRow[] {
  return [...list].sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
}

function upsertVideo(list: AdVideoRow[], video: AdVideoRow): AdVideoRow[] {
  const existing = list.find((item) => item.id === video.id);
  if (!existing) return sortVideos([video, ...list]);
  const kept = statusRank(existing.status) > statusRank(video.status) ? existing : video;
  return sortVideos(list.map((item) => (item.id === video.id ? kept : item)));
}

function OptionButton({
  active,
  onClick,
  disabled,
  children,
}: {
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl border px-3 py-2.5 text-left transition ${
        active
          ? "border-gold bg-blush-soft text-ink shadow-[var(--shadow-gold)]"
          : "border-line bg-white text-charcoal hover:border-gold/60"
      } disabled:cursor-not-allowed disabled:opacity-60`}
    >
      {children}
    </button>
  );
}

function AspectGlyph({ aspect }: { aspect: AdAspect }) {
  const box = aspect === "16:9" ? "h-3.5 w-6" : aspect === "9:16" ? "h-6 w-3.5" : "h-5 w-5";
  return <span className={`inline-block shrink-0 rounded-[3px] border-[1.5px] border-current ${box}`} aria-hidden="true" />;
}

export function VideoStudio({ initialVideos, canManage }: { initialVideos: AdVideoRow[]; canManage: boolean }) {
  const [videos, setVideos] = useState<AdVideoRow[]>(() => sortVideos(initialVideos));
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const first = initialVideos.find((item) => item.status === "ready") ?? initialVideos[0];
    return first?.id ?? null;
  });
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [formOpen, setFormOpen] = useState(initialVideos.length === 0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLInputElement | null>(null);
  const drivingRef = useRef<string | null>(null);
  const mountedRef = useRef(true);

  const active = useMemo(() => videos.find((item) => isActiveStatus(item.status)) ?? null, [videos]);
  const selected = useMemo(() => videos.find((item) => item.id === selectedId) ?? null, [videos, selectedId]);
  const hasActive = Boolean(active);
  const busy = submitting || hasActive;

  useEffect(() => {
    if (!hasActive && !submitting) return;
    let stopped = false;
    const tick = async () => {
      try {
        const res = await fetch("/api/admin/video-studio", { cache: "no-store" });
        const data = await res.json();
        if (stopped || !res.ok || !data?.ok || !Array.isArray(data.videos)) return;
        const list = data.videos as AdVideoRow[];
        setVideos((prev) => list.reduce(upsertVideo, prev));
        if (data.activeId) {
          setSelectedId((current) => {
            if (!current) return data.activeId as string;
            const currentVideo = list.find((item) => item.id === current);
            return !currentVideo || isActiveStatus(currentVideo.status) ? (data.activeId as string) : current;
          });
        }
      } catch {
        // Transient polling failures are retried on the next tick.
      }
    };
    void tick();
    const timer = setInterval(tick, 1500);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [hasActive, submitting]);

  // Rendering is split into bounded server steps (one scene each, then final
  // assembly). The studio drives those steps for the active job, and picks a
  // paused job back up when the page is reopened.
  const activeId = active?.id ?? null;
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!canManage || !activeId) return;
    if (drivingRef.current === activeId) return;
    drivingRef.current = activeId;
    void (async () => {
      let failures = 0;
      while (mountedRef.current) {
        let retryDelay = 0;
        try {
          const res = await fetch(`/api/admin/video-studio/${activeId}/step`, { method: "POST" });
          const data = await res.json().catch(() => null);
          if (!mountedRef.current) break;
          const video = data?.video as AdVideoRow | undefined;
          if (res.ok && data?.ok && video) {
            failures = 0;
            if (video.status === "ready") {
              drivingRef.current = null;
              setVideos((prev) => upsertVideo(prev, video));
              setNotice("Your advertisement is ready. Preview it below or download the MP4.");
              break;
            }
            if (video.status === "failed") {
              drivingRef.current = null;
              setVideos((prev) => upsertVideo(prev, video));
              setError(video.error ?? "Video generation failed. Please try again.");
              break;
            }
            setVideos((prev) => upsertVideo(prev, video));
            continue;
          }
          if (res.status === 404) break;
          failures++;
          if (failures >= 3) {
            setError(data?.error ?? "Video generation was interrupted. Reload the page to resume.");
            break;
          }
          retryDelay = failures * 2000;
        } catch {
          if (!mountedRef.current) break;
          failures++;
          if (failures >= 3) {
            setError("The connection to the renderer was interrupted. Reload the page to resume generation.");
            break;
          }
          retryDelay = failures * 2000;
        }
        await new Promise((resolve) => window.setTimeout(resolve, retryDelay));
      }
      if (drivingRef.current === activeId) drivingRef.current = null;
    })();
  }, [activeId, canManage]);

  async function refresh() {
    try {
      const res = await fetch("/api/admin/video-studio", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data?.ok && Array.isArray(data.videos)) {
        setVideos((prev) => (data.videos as AdVideoRow[]).reduce(upsertVideo, prev));
      }
    } catch {
      // Ignore; the caller surfaces the original error.
    }
  }

  function openForm() {
    setFormOpen(true);
    setNotice(null);
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      titleRef.current?.focus();
      titleRef.current?.select();
    }, 60);
  }

  async function submitOptions(options: FormState) {
    if (!canManage || busy) return;
    const title = options.title.replace(/\s+/g, " ").trim();
    if (!title) {
      setError("Enter a title for the advertisement.");
      titleRef.current?.focus();
      return;
    }
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/video-studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...options, title }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.error ?? "The advertisement could not be generated. Please try again.");
        void refresh();
        return;
      }
      const video = data.video as AdVideoRow;
      setVideos((prev) => upsertVideo(prev, video));
      setSelectedId(video.id);
      if (video.status === "failed") setError(video.error ?? "Video generation failed. Please try again.");
      else if (video.status === "ready") setNotice("Your advertisement is ready. Preview it below or download the MP4.");
    } catch {
      setError("The request was interrupted before the video finished. Check the library for its status.");
      void refresh();
    } finally {
      setSubmitting(false);
    }
  }

  function handleGenerate(event: FormEvent) {
    event.preventDefault();
    void submitOptions(form);
  }

  function handleRegenerate(video: AdVideoRow) {
    setSelectedId(null);
    void submitOptions({
      title: video.title,
      duration: video.durationSeconds,
      aspect: video.aspect,
      voice: video.voice,
      music: video.music,
    });
  }

  function handleRevise(video: AdVideoRow) {
    setForm({
      title: video.title,
      duration: video.durationSeconds,
      aspect: video.aspect,
      voice: video.voice,
      music: video.music,
    });
    setError(null);
    setNotice(null);
    openForm();
  }

  async function handleDelete(video: AdVideoRow) {
    if (!canManage || busyId) return;
    const confirmed = window.confirm(`Delete "${video.title}"? The video file is removed permanently.`);
    if (!confirmed) return;
    setBusyId(video.id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/video-studio/${video.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.error ?? "The advertisement could not be deleted. Please try again.");
        return;
      }
      setVideos((prev) => prev.filter((item) => item.id !== video.id));
      setSelectedId((current) => {
        if (current !== video.id) return current;
        const next = videos.find((item) => item.id !== video.id && item.status === "ready") ?? videos.find((item) => item.id !== video.id);
        return next?.id ?? null;
      });
      setNotice("Advertisement deleted.");
    } catch {
      setError("The advertisement could not be deleted. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  const progressValue = active?.progress ?? (submitting ? 2 : 0);
  const progressStage = active?.stage ?? (submitting ? "Starting renderer" : "");

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Video Studio"
        description="Generate a finished Celebora advertisement video — narrated, captioned and scored — then preview it and download the MP4."
        actions={
          <button type="button" onClick={openForm} disabled={!canManage} className={GOLD_BUTTON}>
            <Icon name="video" size={17} />
            Create Advertisement
          </button>
        }
      />

      {error ? (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[0.84rem] text-red-800">
          <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
          <p className="min-w-0 flex-1 break-words">{error}</p>
          <button type="button" onClick={() => setError(null)} className="shrink-0 rounded-full px-2 py-0.5 text-[0.74rem] font-semibold hover:bg-red-100">
            Dismiss
          </button>
        </div>
      ) : null}

      {notice ? (
        <div role="status" className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[0.84rem] text-emerald-800">
          <Icon name="check-circle" size={18} className="mt-0.5 shrink-0" />
          <p className="min-w-0 flex-1 break-words">{notice}</p>
          <button type="button" onClick={() => setNotice(null)} className="shrink-0 rounded-full px-2 py-0.5 text-[0.74rem] font-semibold hover:bg-emerald-100">
            Dismiss
          </button>
        </div>
      ) : null}

      {busy ? (
        <Card>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-blush-soft text-gold-deep">
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gold-deep/30 border-t-gold-deep" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-[1.15rem] leading-tight text-ink">
                    {active ? `Generating “${active.title}”` : "Starting your advertisement"}
                  </p>
                  <p className="text-[0.78rem] text-muted">
                    {progressStage || "Queued"} · {active ? `${AD_ASPECTS[active.aspect].hint} · ${durationLabel(active.durationSeconds)}` : "preparing the renderer"}
                  </p>
                </div>
              </div>
              <span className="font-display text-[1.7rem] leading-none text-ink">{progressValue}%</span>
            </div>
            <div
              className="h-3 w-full overflow-hidden rounded-full bg-cream"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressValue}
              aria-label="Video generation progress"
            >
              <div
                className="h-full rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] transition-[width] duration-700"
                style={{ width: `${Math.max(4, progressValue)}%` }}
              />
            </div>
            <p className="text-[0.78rem] leading-relaxed text-muted">
              Rendering runs on the server in stages and usually takes a few minutes. Keep this page open — the preview and download
              appear here automatically when it finishes. If you close the page, generation resumes when you come back.
            </p>
          </div>
        </Card>
      ) : null}

      {formOpen ? (
        <div ref={formRef} className="scroll-mt-6">
          <Card
            title="Create Advertisement"
            description="Choose the length, format, voice-over and music. The video always follows the Celebora storyboard."
            actions={
              videos.length > 0 ? (
                <button type="button" onClick={() => setFormOpen(false)} className={GHOST_BUTTON}>
                  Close
                </button>
              ) : null
            }
          >
            <form onSubmit={handleGenerate} className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="ad-title" className={LABEL_CLASS}>
                  Video title
                </label>
                <input
                  id="ad-title"
                  ref={titleRef}
                  value={form.title}
                  onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                  maxLength={AD_TITLE_MAX}
                  placeholder="Celebora — Your Celebration Website"
                  className={INPUT_CLASS}
                  disabled={!canManage || busy}
                  required
                />
                <p className="text-[0.74rem] text-muted">Used to identify the advertisement in this library and in the downloaded file name.</p>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <fieldset className="flex flex-col gap-1.5">
                  <legend className={LABEL_CLASS}>Duration</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {AD_DURATIONS.map((seconds) => (
                      <OptionButton
                        key={seconds}
                        active={form.duration === seconds}
                        onClick={() => setForm((prev) => ({ ...prev, duration: seconds }))}
                        disabled={!canManage || busy}
                      >
                        <span className="block text-[0.84rem] font-semibold">{DURATION_LABELS[seconds]}</span>
                        <span className="block text-[0.72rem] text-muted">{seconds} seconds</span>
                      </OptionButton>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="flex flex-col gap-1.5">
                  <legend className={LABEL_CLASS}>Aspect ratio</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {AD_ASPECT_KEYS.map((aspect) => (
                      <OptionButton
                        key={aspect}
                        active={form.aspect === aspect}
                        onClick={() => setForm((prev) => ({ ...prev, aspect }))}
                        disabled={!canManage || busy}
                      >
                        <span className="flex items-center gap-1.5 text-[0.84rem] font-semibold">
                          <AspectGlyph aspect={aspect} />
                          {AD_ASPECTS[aspect].label}
                        </span>
                        <span className="mt-0.5 block text-[0.72rem] text-muted">{aspect} · {AD_ASPECTS[aspect].hint}</span>
                      </OptionButton>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="flex flex-col gap-1.5">
                  <legend className={LABEL_CLASS}>Voice-over</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {AD_VOICE_KEYS.map((voice) => (
                      <OptionButton
                        key={voice}
                        active={form.voice === voice}
                        onClick={() => setForm((prev) => ({ ...prev, voice }))}
                        disabled={!canManage || busy}
                      >
                        <span className="block text-[0.84rem] font-semibold">{AD_VOICES[voice].label}</span>
                        <span className="block text-[0.72rem] text-muted">{AD_VOICES[voice].narrator}</span>
                      </OptionButton>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="flex flex-col gap-1.5">
                  <legend className={LABEL_CLASS}>Background music</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {AD_MUSIC_KEYS.map((music) => (
                      <OptionButton
                        key={music}
                        active={form.music === music}
                        onClick={() => setForm((prev) => ({ ...prev, music }))}
                        disabled={!canManage || busy}
                      >
                        <span className="block text-[0.84rem] font-semibold">{AD_MUSIC[music].label}</span>
                        <span className="block text-[0.72rem] text-muted">{music === "none" ? "Voice only" : "Instrumental"}</span>
                      </OptionButton>
                    ))}
                  </div>
                </fieldset>
              </div>

              {!canManage ? (
                <p className="rounded-xl border border-line bg-ivory px-3.5 py-2.5 text-[0.8rem] text-muted">
                  Your role can view advertisements but cannot generate or delete them.
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-3">
                <button type="submit" disabled={!canManage || busy} className={GOLD_BUTTON}>
                  <Icon name={busy ? "refresh" : "sparkle"} size={17} />
                  {busy ? "Generating…" : "Generate Video"}
                </button>
                {busy ? <span className="text-[0.78rem] text-muted">Only one advertisement can be generated at a time.</span> : null}
              </div>
            </form>
          </Card>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <Card
          title="Preview"
          description={selected ? "Review the finished advertisement, then download the MP4." : "Select an advertisement from the library to preview it."}
        >
          {selected ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate font-display text-[1.25rem] leading-tight text-ink">{selected.title}</h3>
                  <p className="mt-0.5 text-[0.78rem] text-muted">Created {formatWhen(selected.createdAt)}</p>
                </div>
                <Badge tone={statusMeta(selected.status).tone}>{statusMeta(selected.status).label}</Badge>
              </div>

              {selected.status === "ready" ? (
                <>
                  <div className="flex justify-center overflow-hidden rounded-2xl border border-line bg-ink p-2.5">
                    <video
                      key={`${selected.id}:${selected.completedAt ?? ""}`}
                      src={mediaUrlFor(selected.id)}
                      controls
                      playsInline
                      preload="metadata"
                      className={
                        selected.aspect === "16:9"
                          ? "aspect-video w-full rounded-xl bg-black"
                          : selected.aspect === "9:16"
                            ? "aspect-[9/16] max-h-[560px] w-auto max-w-full rounded-xl bg-black"
                            : "aspect-square max-h-[520px] w-auto max-w-full rounded-xl bg-black"
                      }
                    />
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[0.8rem] sm:grid-cols-4">
                    <div>
                      <dt className={LABEL_CLASS}>Duration</dt>
                      <dd className="mt-0.5 text-charcoal">{durationLabel(selected.durationSeconds)} · {selected.durationSeconds}s</dd>
                    </div>
                    <div>
                      <dt className={LABEL_CLASS}>Resolution</dt>
                      <dd className="mt-0.5 text-charcoal">{selected.width} × {selected.height}</dd>
                    </div>
                    <div>
                      <dt className={LABEL_CLASS}>File size</dt>
                      <dd className="mt-0.5 text-charcoal">{formatSize(selected.fileSize)}</dd>
                    </div>
                    <div>
                      <dt className={LABEL_CLASS}>Format</dt>
                      <dd className="mt-0.5 text-charcoal">MP4 · H.264 · AAC</dd>
                    </div>
                    <div>
                      <dt className={LABEL_CLASS}>Aspect</dt>
                      <dd className="mt-0.5 text-charcoal">{selected.aspect} · {AD_ASPECTS[selected.aspect].label}</dd>
                    </div>
                    <div>
                      <dt className={LABEL_CLASS}>Voice</dt>
                      <dd className="mt-0.5 text-charcoal">{AD_VOICES[selected.voice].label} · {AD_VOICES[selected.voice].narrator}</dd>
                    </div>
                    <div>
                      <dt className={LABEL_CLASS}>Music</dt>
                      <dd className="mt-0.5 text-charcoal">{AD_MUSIC[selected.music].label}</dd>
                    </div>
                    <div>
                      <dt className={LABEL_CLASS}>Finished</dt>
                      <dd className="mt-0.5 text-charcoal">{formatWhen(selected.completedAt)}</dd>
                    </div>
                  </dl>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <a href={mediaUrlFor(selected.id, true)} className={GOLD_BUTTON} download>
                      <Icon name="download" size={17} />
                      Download MP4
                    </a>
                    {canManage ? (
                      <button type="button" onClick={() => handleRevise(selected)} disabled={busy} className={GHOST_BUTTON}>
                        <Icon name="edit" size={15} />
                        Revise settings
                      </button>
                    ) : null}
                  </div>
                </>
              ) : null}

              {selected.status === "failed" ? (
                <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-[0.84rem] text-red-800">
                  <p className="flex items-start gap-2">
                    <Icon name="x-circle" size={18} className="mt-0.5 shrink-0" />
                    <span className="min-w-0 break-words">{selected.error ?? "Video generation failed. Please try again."}</span>
                  </p>
                  {canManage ? (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => handleRegenerate(selected)} disabled={busy} className={GOLD_BUTTON}>
                        <Icon name="refresh" size={16} />
                        Regenerate
                      </button>
                      <button type="button" onClick={() => handleRevise(selected)} disabled={busy} className={GHOST_BUTTON}>
                        <Icon name="edit" size={15} />
                        Revise settings
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {isActiveStatus(selected.status) ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-ivory/70 px-4 py-10 text-center text-[0.84rem] text-muted">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-gold-deep/25 border-t-gold-deep" aria-hidden="true" />
                  <p className="font-medium text-charcoal">{selected.status === "queued" ? "Waiting to start" : "Rendering"} · {selected.progress}%</p>
                  <p>{selected.stage || "Working on it"} — the preview appears here when it is ready.</p>
                </div>
              ) : null}
            </div>
          ) : (
            <Empty>No advertisement selected yet.</Empty>
          )}
        </Card>

        <div className="flex flex-col gap-4">
          <div className="flex items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-[1.3rem] leading-tight text-ink">Previous Advertisements</h2>
              <p className="mt-0.5 text-[0.8rem] text-muted">
                {videos.length === 0 ? "Nothing generated yet." : `${videos.length} saved ${videos.length === 1 ? "advertisement" : "advertisements"}`}
              </p>
            </div>
          </div>

          {videos.length === 0 ? (
            <Empty>Your generated advertisements will appear here, ready to preview, re-download or delete.</Empty>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
              {videos.map((video) => {
                const meta = statusMeta(video.status);
                const isSelected = video.id === selectedId;
                const isBusy = busyId === video.id;
                return (
                  <article
                    key={video.id}
                    className={`flex flex-col overflow-hidden rounded-[1.3rem] border bg-white p-3 shadow-[var(--shadow-soft)] transition ${
                      isSelected ? "border-gold ring-1 ring-gold/40" : "border-line hover:border-gold/50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(video.id)}
                      className="group block text-left"
                      aria-label={`Preview ${video.title}`}
                    >
                      <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-ink">
                        {video.status === "ready" ? (
                          <video
                            src={`${mediaUrlFor(video.id)}#t=0.4`}
                            preload="metadata"
                            muted
                            playsInline
                            className="pointer-events-none h-full w-full object-cover opacity-90 transition group-hover:opacity-100"
                          />
                        ) : (
                          <span className="flex flex-col items-center gap-1.5 text-champagne">
                            <Icon name={video.status === "failed" ? "alert" : "video"} size={26} />
                            <span className="text-[0.72rem] font-medium uppercase tracking-[0.14em]">{meta.label}</span>
                          </span>
                        )}
                        <span className="absolute left-2 top-2">
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                        </span>
                        {video.status === "ready" ? (
                          <span className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-ivory transition group-hover:bg-black/80">
                            <Icon name="play" size={16} />
                          </span>
                        ) : null}
                        <span className="absolute bottom-2 right-2 rounded-full bg-black/70 px-2 py-0.5 text-[0.68rem] font-semibold text-ivory">
                          {video.aspect} · {durationLabel(video.durationSeconds)}
                        </span>
                      </div>
                      <div className="mt-2.5 px-0.5">
                        <h3 className="truncate text-[0.9rem] font-semibold text-ink">{video.title}</h3>
                        <p className="mt-0.5 text-[0.74rem] text-muted">
                          {formatWhen(video.createdAt)} · {video.width} × {video.height}
                          {video.fileSize != null ? ` · ${formatSize(video.fileSize)}` : ""}
                        </p>
                        {video.status === "failed" && video.error ? (
                          <p className="mt-1 line-clamp-2 text-[0.74rem] text-red-700">{video.error}</p>
                        ) : null}
                      </div>
                    </button>
                    <div className="mt-3 flex flex-wrap gap-2 px-0.5 pb-0.5">
                      {video.status === "ready" ? (
                        <a href={mediaUrlFor(video.id, true)} download className={`${GHOST_BUTTON} !px-3 !py-1.5 !text-[0.76rem]`}>
                          <Icon name="download" size={14} />
                          Download
                        </a>
                      ) : null}
                      {canManage && video.status === "failed" ? (
                        <button
                          type="button"
                          onClick={() => handleRegenerate(video)}
                          disabled={busy}
                          className={`${GHOST_BUTTON} !px-3 !py-1.5 !text-[0.76rem]`}
                        >
                          <Icon name="refresh" size={14} />
                          Regenerate
                        </button>
                      ) : null}
                      {canManage ? (
                        <button
                          type="button"
                          onClick={() => handleRevise(video)}
                          disabled={busy}
                          className={`${GHOST_BUTTON} !px-3 !py-1.5 !text-[0.76rem]`}
                        >
                          <Icon name="edit" size={14} />
                          Revise
                        </button>
                      ) : null}
                      {canManage ? (
                        <button
                          type="button"
                          onClick={() => void handleDelete(video)}
                          disabled={busy || isActiveStatus(video.status) || isBusy}
                          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-red-200 bg-white px-3 py-1.5 text-[0.76rem] font-medium text-red-700 transition hover:border-red-300 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Icon name="trash" size={14} />
                          {isBusy ? "Deleting…" : "Delete"}
                        </button>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
