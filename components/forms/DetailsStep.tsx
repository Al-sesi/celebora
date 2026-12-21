"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { usePwa } from "@/components/pwa/PwaProvider";
import { WizardProgress } from "@/components/forms/WizardProgress";
import { DraftExpiryNotice } from "@/components/ui/DraftExpiry";
import { getOccasionCategory, contentFieldLabel } from "@/lib/occasions";
import { saveProject } from "@/lib/actions/projects";
import { prepareImage } from "@/lib/image-client";
import { draftKey } from "@/lib/pwa/offline-core";
import { SYNC_STATUS_LABELS } from "@/lib/pwa/policy";
import { getDraft } from "@/lib/pwa/db";
import {
  claimOfflineOwner,
  discardDraft,
  resolveDraftKeepLocal,
  saveDraftLocal,
  syncDraft,
} from "@/lib/pwa/sync";
import type { ContentFieldKey, OccasionCategorySlug, SiteContent, Speaker } from "@/lib/types";

export type DetailsProject = {
  id: string;
  ownerId: string;
  updatedAt: string;
  categorySlug: OccasionCategorySlug;
  occasionLabel: string;
  templateName: string;
  status: "draft" | "published";
  expiresAt?: string | null;
  publishedAt?: string | null;
  serverNowMs: number;
  content: SiteContent;
  heroImageUrl: string;
};

type DetailsSyncState = "idle" | "local" | "waiting" | "syncing" | "synced" | "failed" | "conflict";
type PersistOutcome = "synced" | "offline" | "failed" | "conflict";

const TEXTAREAS = new Set<ContentFieldKey>([
  "story",
  "description",
  "birthdayMessage",
  "message",
  "achievementMessage",
  "thankYouMessage",
  "giftInfo",
  "rsvpNote",
]);

const PLACEHOLDERS: Partial<Record<ContentFieldKey, string>> = {
  title: "e.g. Amara & Tunde",
  hostName: "e.g. The Adeyemi Family",
  description: "A short welcome for your guests…",
  story: "How it all began, in your own words…",
  birthdayMessage: "A few words for the celebrant…",
  message: "Share a message with your guests…",
  achievementMessage: "Celebrate the milestone…",
  thankYouMessage: "Thank you for celebrating with us…",
  age: "e.g. 30",
  location: "e.g. Lagos, Nigeria",
  venueName: "e.g. The Grand Hall",
  venueAddress: "Street address for directions",
  venueUrl: "https://maps.google.com/…",
  dressCode: "e.g. Black tie · Emerald & gold",
  giftInfo: "Registry details or bank transfer note",
  rsvpNote: "e.g. Kindly respond by 1 March",
  institution: "e.g. University of Lagos",
  course: "e.g. BSc Computer Science",
  companyName: "e.g. Horizon Technologies",
  brideName: "e.g. Amara",
  groomName: "e.g. Tunde",
  parentsNames: "e.g. Mr & Mrs Okoye",
  babyName: "e.g. Ayomide",
};

const inputClass =
  "w-full rounded-2xl border border-line bg-white px-4 py-3 text-[0.92rem] text-ink outline-none transition placeholder:text-muted/60 focus:border-gold";
const labelClass = "text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-muted";

function newId() {
  return `id-${Math.random().toString(36).slice(2, 9)}`;
}

export function DetailsStep({ project }: { project: DetailsProject }) {
  const router = useRouter();
  const { online } = usePwa();
  const category = getOccasionCategory(project.categorySlug);
  const [content, setContent] = useState<SiteContent>(project.content);
  const [heroUrl, setHeroUrl] = useState(project.heroImageUrl);
  const [busy, setBusy] = useState<"" | "save" | "later" | "hero" | "conflict">("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [error, setError] = useState("");
  const [syncState, setSyncState] = useState<DetailsSyncState>("idle");
  const syncStateRef = useRef<DetailsSyncState>("idle");
  const [syncError, setSyncError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const storageKey = draftKey(project.ownerId, project.id);

  const latestRef = useRef<SiteContent>(project.content);
  const savedRef = useRef<SiteContent>(project.content);
  const baseUpdatedAtRef = useRef<string | null>(project.updatedAt ?? null);
  const pausedRef = useRef(false);
  const localReadyRef = useRef(false);
  const syncingRef = useRef(false);

  useEffect(() => {
    latestRef.current = content;
  }, [content]);

  useEffect(() => {
    syncStateRef.current = syncState;
  }, [syncState]);

  function setField<K extends keyof SiteContent>(key: K, value: SiteContent[K]) {
    setContent((prev) => {
      const next = { ...prev, [key]: value };
      latestRef.current = next;
      return next;
    });
  }

  async function saveDetailsDraft(
    next: SiteContent,
    status: "local" | "waiting" | "failed" | "conflict",
    detail?: string,
  ): Promise<void> {
    try {
      await saveDraftLocal({
        ownerId: project.ownerId,
        projectId: project.id,
        kind: "details",
        snapshot: { title: next.title, content: next },
        baseUpdatedAt: baseUpdatedAtRef.current,
        status,
        error: detail,
      });
      if (status === "local" || status === "waiting" || status === "conflict") setSyncState(status);
    } catch {
      // Local storage may be unavailable; server saves still work online.
    }
  }

  async function pushDraft(): Promise<PersistOutcome> {
    if (syncingRef.current || pausedRef.current) return "failed";
    const contentNow = latestRef.current;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      await saveDetailsDraft(contentNow, "waiting");
      return "offline";
    }
    syncingRef.current = true;
    setSyncState("syncing");
    setSyncError("");
    try {
      await saveDetailsDraft(contentNow, "waiting");
      const result = await syncDraft({ key: storageKey });
      if (result.ok) {
        if (result.updatedAt) baseUpdatedAtRef.current = result.updatedAt;
        savedRef.current = result.snapshot.content;
        const changedMidFlight = latestRef.current !== contentNow;
        setSyncState(changedMidFlight ? "local" : "synced");
        return changedMidFlight ? "failed" : "synced";
      }
      if (result.updatedAt) baseUpdatedAtRef.current = result.updatedAt;
      if (result.code === "conflict") {
        pausedRef.current = true;
        setSyncError(result.error || "This website was changed somewhere else since you opened it.");
        setSyncState("conflict");
        return "conflict";
      }
      if (result.code === "offline") {
        setSyncState("waiting");
        return "offline";
      }
      setSyncError(result.error || "Your details could not be synced. They are saved on this device.");
      setSyncState("failed");
      return "failed";
    } catch {
      setSyncError("Your details could not be synced. They are saved on this device.");
      setSyncState("failed");
      return "failed";
    } finally {
      syncingRef.current = false;
    }
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        await claimOfflineOwner(project.ownerId);
        const draft = await getDraft(storageKey);
        if (cancelled) return;
        if (draft && draft.kind === "details") {
          if (draft.baseUpdatedAt) baseUpdatedAtRef.current = draft.baseUpdatedAt;
          const draftContent = draft.snapshot.content;
          latestRef.current = draftContent;
          setContent(draftContent);
          if (draftContent.heroImage !== project.content.heroImage) {
            setHeroUrl(/^https?:\/\//i.test(draftContent.heroImage || "") ? draftContent.heroImage : "");
          }
          if (draft.status === "failed" || draft.status === "conflict") {
            pausedRef.current = true;
            setSyncError(draft.error || "Your saved changes could not be synced.");
            setSyncState(draft.status);
          } else {
            setSyncState(draft.status === "syncing" ? (navigator.onLine ? "local" : "waiting") : draft.status);
            if (navigator.onLine && draft.status !== "syncing") {
              await pushDraft();
            }
          }
        }
      } catch {
        // Offline draft storage is optional; the form still works online.
      } finally {
        if (!cancelled) localReadyRef.current = true;
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  useEffect(() => {
    if (!localReadyRef.current) return;
    if (content === savedRef.current) return;
    const timer = window.setTimeout(() => {
      if (pausedRef.current) return;
      const onlineNow = typeof navigator === "undefined" ? true : navigator.onLine;
      const status = onlineNow ? "local" : "waiting";
      setSyncState(status);
      void saveDetailsDraft(latestRef.current, status);
    }, 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content]);

  useEffect(() => {
    const onOnline = () => {
      if (pausedRef.current) {
        if (syncStateRef.current === "failed") {
          pausedRef.current = false;
          setSyncError("");
          if (latestRef.current === savedRef.current) {
            setSyncState("synced");
            return;
          }
          void pushDraft();
        }
        return;
      }
      if (latestRef.current !== savedRef.current) void pushDraft();
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function persist(): Promise<PersistOutcome> {
    setError("");
    setMessage(null);
    const contentNow = latestRef.current;
    const onlineNow = typeof navigator === "undefined" ? true : navigator.onLine;
    if (!onlineNow) {
      await saveDetailsDraft(contentNow, "waiting");
      setSyncError("");
      return "offline";
    }
    try {
      await saveDetailsDraft(contentNow, "local");
      const result = await saveProject({
        id: project.id,
        title: contentNow.title,
        content: contentNow,
        baseUpdatedAt: baseUpdatedAtRef.current,
      });
      if (result.ok) {
        if (result.updatedAt) baseUpdatedAtRef.current = result.updatedAt;
        savedRef.current = contentNow;
        try {
          await discardDraft(storageKey);
        } catch {
          // ignore
        }
        setSyncError("");
        setSyncState("synced");
        setMessage({ ok: true, text: "Saved." });
        return "synced";
      }
      if (result.updatedAt) baseUpdatedAtRef.current = result.updatedAt;
      if (result.code === "conflict") {
        pausedRef.current = true;
        await saveDetailsDraft(contentNow, "conflict", result.error);
        setSyncError(result.error || "This website was changed somewhere else since you opened it.");
        setSyncState("conflict");
        return "conflict";
      }
      await saveDetailsDraft(contentNow, "local", result.error);
      setError(result.error || "Your details could not be saved. Please try again.");
      setSyncState("failed");
      return "failed";
    } catch {
      await saveDetailsDraft(contentNow, "failed", "Your details could not be synced. They are saved on this device.");
      setSyncError("Your details could not be synced. They are saved on this device.");
      setSyncState("failed");
      return "failed";
    }
  }

  async function handleSave(destination: "editor" | "dashboard") {
    setBusy(destination === "editor" ? "save" : "later");
    setMessage(null);
    const outcome = await persist();
    setBusy("");
    if (outcome === "offline") {
      if (destination === "dashboard") {
        router.push("/dashboard");
        return;
      }
      setMessage({
        ok: true,
        text: `${SYNC_STATUS_LABELS.local}. ${SYNC_STATUS_LABELS.waiting} — your details are not live yet. They will sync automatically when you reconnect and open the editor.`,
      });
      return;
    }
    if (outcome !== "synced") return;
    if (destination === "editor") {
      router.push(`/dashboard/websites/${project.id}`);
    } else {
      router.push("/dashboard");
    }
  }

  async function handleRetrySync() {
    if (syncingRef.current) return;
    pausedRef.current = false;
    setError("");
    setSyncError("");
    if (latestRef.current === savedRef.current) {
      setSyncState("synced");
      return;
    }
    await pushDraft();
  }

  async function handleKeepLocal() {
    if (busy !== "") return;
    setBusy("conflict");
    setSyncError("");
    try {
      const contentNow = latestRef.current;
      try {
        await saveDraftLocal({
          ownerId: project.ownerId,
          projectId: project.id,
          kind: "details",
          snapshot: { title: contentNow.title, content: contentNow },
          baseUpdatedAt: baseUpdatedAtRef.current,
          status: "conflict",
          error: syncError,
        });
      } catch {
        // ignore
      }
      const result = await resolveDraftKeepLocal(storageKey);
      if (result.ok) {
        pausedRef.current = false;
        if (result.updatedAt) baseUpdatedAtRef.current = result.updatedAt;
        savedRef.current = result.snapshot.content;
        latestRef.current = result.snapshot.content;
        setContent(result.snapshot.content);
        setSyncError("");
        setSyncState("synced");
        setMessage({ ok: true, text: "Your changes were saved and synced." });
        return;
      }
      if (result.updatedAt) baseUpdatedAtRef.current = result.updatedAt;
      setSyncError(result.error || "Your details could not be synced. They are saved on this device.");
      setSyncState(result.code === "offline" ? "waiting" : result.code === "conflict" ? "conflict" : "failed");
    } finally {
      setBusy("");
    }
  }

  async function handleUseServer() {
    if (busy !== "") return;
    setBusy("conflict");
    try {
      await discardDraft(storageKey);
    } catch {
      // ignore
    }
    window.location.reload();
  }

  async function handleHero(file: File | undefined) {
    if (!file) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setError("Connect to the internet to upload a cover photo. You can still edit and save your details on this device.");
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setError("");
    setBusy("hero");
    try {
      const prepared = await prepareImage(file);
      const form = new FormData();
      form.append("file", new File([prepared.main], "cover.jpg", { type: "image/jpeg" }));
      form.append("purpose", "cover");
      form.append("projectId", project.id);
      let response: Response;
      try {
        response = await fetch("/api/upload", { method: "POST", body: form });
      } catch {
        throw new Error("The photo could not be uploaded. Check your connection and try again.");
      }
      let data: { ok: boolean; path?: string; url?: string; error?: string };
      try {
        data = (await response.json()) as typeof data;
      } catch {
        throw new Error("The photo could not be uploaded. Check your connection and try again.");
      }
      if (!data.ok || !data.path) throw new Error(data.error || "The photo could not be uploaded.");
      setField("heroImage", data.path);
      setHeroUrl(data.url ?? "");
      setMessage({ ok: true, text: "Photo added. Save to keep it." });
    } catch (err) {
      setError(err instanceof Error ? err.message : "The photo could not be uploaded.");
    } finally {
      setBusy("");
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const fields = category.contentFields.filter((key) => {
    if (project.categorySlug === "weddings" && key === "hostName") return false;
    return true;
  });

  return (
    <div className="flex flex-col gap-8">
      <div className="rounded-[1.5rem] border border-line bg-white/80 px-5 py-4 sm:px-7">
        <WizardProgress step={3} />
      </div>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link href="/create?reset=1" className="inline-flex items-center gap-1.5 text-[0.82rem] text-muted transition hover:text-ink">
            <Icon name="arrow-left" size={14} />
            Start over
          </Link>
          <h2 className="mt-2 font-display text-[1.7rem] leading-tight text-ink sm:text-[2rem]">
            Tell us about your celebration
          </h2>
          <p className="mt-1.5 text-[0.93rem] text-muted">
            {project.occasionLabel} · {project.templateName} design. Fill in what you know — you can polish everything in the editor.
          </p>
        </div>
      </header>

      {project.status !== "published" && project.expiresAt ? (
        <DraftExpiryNotice
          expiresAt={project.expiresAt}
          serverNowMs={project.serverNowMs}
        />
      ) : null}

      {error ? (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[0.88rem] text-red-700">
          {error}
        </p>
      ) : null}
      {message ? (
        <p role="status" className={`rounded-2xl border px-4 py-3 text-[0.88rem] ${message.ok ? "border-line bg-blush-soft text-gold-deep" : "border-red-200 bg-red-50 text-red-700"}`}>
          {message.text}
        </p>
      ) : null}
      {syncState === "local" ? (
        <p role="status" className="rounded-2xl border border-line bg-blush-soft px-4 py-3 text-[0.88rem] text-gold-deep">
          {SYNC_STATUS_LABELS.local}. Choose a save option below to sync your details to your website.
        </p>
      ) : null}
      {syncState === "waiting" ? (
        <p role="status" className="rounded-2xl border border-gold/40 bg-gold/10 px-4 py-3 text-[0.88rem] text-ink">
          {SYNC_STATUS_LABELS.local}. {SYNC_STATUS_LABELS.waiting} — your details are not live yet. They will sync automatically when you reconnect.
        </p>
      ) : null}
      {syncState === "syncing" ? (
        <p role="status" className="rounded-2xl border border-line bg-white px-4 py-3 text-[0.88rem] text-muted">
          {SYNC_STATUS_LABELS.syncing}
        </p>
      ) : null}
      {syncState === "failed" ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[0.88rem] text-red-700">
          <span>
            Sync failed — {syncError || "your details could not be synced."} Your changes are saved on this device and are not live yet.
          </span>
          <button type="button" onClick={() => void handleRetrySync()} className="font-semibold underline underline-offset-4">
            Retry sync
          </button>
        </div>
      ) : null}
      {syncState === "conflict" ? (
        <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-[0.88rem] text-amber-900">
          <div>
            <p className="font-semibold">Sync conflict — this website was changed somewhere else since you opened it.</p>
            <p className="mt-1">
              {syncError ? `${syncError} ` : ""}Your changes are saved on this device only and are not live yet. Choose which version to keep.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy !== ""}
              onClick={() => void handleKeepLocal()}
              className="rounded-full bg-ink px-4 py-1.5 text-[0.8rem] font-semibold text-ivory transition hover:bg-charcoal disabled:opacity-60"
            >
              {busy === "conflict" ? "Syncing…" : "Keep my changes"}
            </button>
            <button
              type="button"
              disabled={busy !== ""}
              onClick={() => void handleUseServer()}
              className="rounded-full border border-ink/20 bg-white px-4 py-1.5 text-[0.8rem] font-semibold text-ink transition hover:border-ink disabled:opacity-60"
            >
              Use the latest server version
            </button>
          </div>
        </div>
      ) : null}

      <div className="rounded-[1.75rem] border border-line bg-white p-5 shadow-[var(--shadow-soft)] sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          {fields.map((key) => {
            const label = contentFieldLabel(key, category);
            if (key === "heroImage") {
              return (
                <div key={key} className="flex flex-col gap-2 sm:col-span-2">
                  <span className={labelClass}>{label}</span>
                  <div className="flex flex-col gap-4 rounded-[1.25rem] border border-dashed border-line bg-cream/40 p-4 sm:flex-row sm:items-center">
                    <div className="relative h-28 w-full overflow-hidden rounded-2xl bg-cream sm:w-44">
                      {heroUrl ? (
                        <Image src={heroUrl} alt="" fill sizes="(max-width: 640px) 100vw, 176px" className="object-cover" />
                      ) : (
                        <span className="grid h-full w-full place-items-center text-muted">
                          <Icon name="image" size={22} />
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="text-[0.86rem] text-charcoal/80">A cover photo sets the mood for your whole website.</p>
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(event) => void handleHero(event.target.files?.[0])}
                      />
                      <div className="mt-3 flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          onClick={() => fileRef.current?.click()}
                          disabled={busy === "hero" || !online}
                          className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink disabled:opacity-50"
                        >
                          <Icon name="upload" size={14} />
                          {busy === "hero" ? "Uploading…" : heroUrl ? "Replace photo" : "Upload photo"}
                        </button>
                        {heroUrl ? (
                          <button
                            type="button"
                            onClick={() => {
                              setField("heroImage", "");
                              setHeroUrl("");
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[0.8rem] text-muted transition hover:text-ink"
                          >
                            Remove
                          </button>
                        ) : null}
                      </div>
                      {!online ? (
                        <p className="mt-2 text-[0.78rem] text-muted">Cover photo uploads need an internet connection. Your text details can still be edited and saved on this device.</p>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            }

            if (key === "date") {
              return (
                <label key={key} className="flex flex-col gap-2">
                  <span className={labelClass}>{label}</span>
                  <input type="date" className={inputClass} value={content.date} onChange={(event) => setField("date", event.target.value)} />
                </label>
              );
            }

            if (TEXTAREAS.has(key)) {
              return (
                <label key={key} className="flex flex-col gap-2 sm:col-span-2">
                  <span className={labelClass}>{label}</span>
                  <textarea
                    rows={key === "story" || key === "description" ? 5 : 4}
                    className={`${inputClass} resize-y`}
                    value={String(content[key] ?? "")}
                    placeholder={PLACEHOLDERS[key]}
                    onChange={(event) => setField(key, event.target.value as never)}
                  />
                </label>
              );
            }

            if (key === "achievements" || key === "sponsors") {
              const list = content[key];
              const noun = key === "achievements" ? "achievement" : "sponsor";
              return (
                <div key={key} className="flex flex-col gap-2 sm:col-span-2">
                  <span className={labelClass}>{label}</span>
                  <div className="flex flex-col gap-2">
                    {list.map((item, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          className={inputClass}
                          value={item}
                          placeholder={key === "achievements" ? "e.g. First Class Honours" : "e.g. Horizon Bank"}
                          onChange={(event) => {
                            const next = [...list];
                            next[index] = event.target.value;
                            setField(key, next);
                          }}
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${noun}`}
                          onClick={() => setField(key, list.filter((_, i) => i !== index))}
                          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-muted transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                        >
                          <Icon name="trash" size={15} />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => setField(key, [...list, ""])}
                      className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-line px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-gold"
                    >
                      <Icon name="plus" size={14} />
                      Add {noun}
                    </button>
                  </div>
                </div>
              );
            }

            if (key === "speakers") {
              const list = content.speakers;
              return (
                <div key={key} className="flex flex-col gap-2 sm:col-span-2">
                  <span className={labelClass}>{label}</span>
                  <div className="flex flex-col gap-3">
                    {list.map((speaker, index) => (
                      <div key={speaker.id} className="rounded-[1.25rem] border border-line bg-cream/30 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-gold-deep">
                            Speaker {index + 1}
                          </span>
                          <button
                            type="button"
                            aria-label="Remove speaker"
                            onClick={() => setField("speakers", list.filter((s) => s.id !== speaker.id))}
                            className="grid h-8 w-8 place-items-center rounded-full border border-line text-muted transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                          >
                            <Icon name="trash" size={14} />
                          </button>
                        </div>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          <input
                            className={inputClass}
                            value={speaker.name}
                            placeholder="Full name"
                            onChange={(event) => updateSpeaker(setField, list, speaker.id, { name: event.target.value })}
                          />
                          <input
                            className={inputClass}
                            value={speaker.role}
                            placeholder="Role or title"
                            onChange={(event) => updateSpeaker(setField, list, speaker.id, { role: event.target.value })}
                          />
                          <textarea
                            rows={2}
                            className={`${inputClass} resize-y sm:col-span-2`}
                            value={speaker.bio}
                            placeholder="Short bio"
                            onChange={(event) => updateSpeaker(setField, list, speaker.id, { bio: event.target.value })}
                          />
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => setField("speakers", [...list, { id: newId(), name: "", role: "", bio: "" }])}
                      className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-line px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-gold"
                    >
                      <Icon name="plus" size={14} />
                      Add speaker
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <label key={key} className={`flex flex-col gap-2 ${key === "title" ? "sm:col-span-2" : ""}`}>
                <span className={labelClass}>{label}</span>
                <input
                  className={inputClass}
                  value={String(content[key] ?? "")}
                  placeholder={PLACEHOLDERS[key]}
                  onChange={(event) => setField(key, event.target.value as never)}
                />
              </label>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => void handleSave("dashboard")}
          disabled={busy !== ""}
          className="inline-flex items-center justify-center gap-2 rounded-full border border-line bg-white px-6 py-3 text-sm font-medium text-ink transition hover:border-ink disabled:opacity-50"
        >
          <Icon name="save" size={15} />
          {busy === "later" ? "Saving…" : "Save & continue later"}
        </button>
        <button
          type="button"
          onClick={() => void handleSave("editor")}
          disabled={busy !== ""}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[linear-gradient(100deg,#d9be7f,#c3a05b_45%,#9d7a38)] px-7 py-3 text-sm font-medium text-ink shadow-[var(--shadow-gold)] transition hover:-translate-y-0.5 hover:brightness-[1.04] disabled:opacity-50"
        >
          {busy === "save" ? "Saving…" : "Save & open editor"}
          {busy !== "save" && <Icon name="arrow-right" size={16} />}
        </button>
      </div>
    </div>
  );
}

function updateSpeaker(
  setField: <K extends keyof SiteContent>(key: K, value: SiteContent[K]) => void,
  list: Speaker[],
  id: string,
  patch: Partial<Speaker>,
) {
  setField(
    "speakers",
    list.map((s) => (s.id === id ? { ...s, ...patch } : s)),
  );
}
