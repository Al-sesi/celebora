export const AD_FPS = 25;
export const AD_BUCKET = "marketing-videos";
export const AD_TITLE_MAX = 100;

export const AD_DURATIONS = [60, 90, 120] as const;
export type AdDuration = (typeof AD_DURATIONS)[number];

export const AD_ASPECTS = {
  "16:9": { label: "Landscape", hint: "1920 × 1080", width: 1920, height: 1080 },
  "9:16": { label: "Vertical", hint: "1080 × 1920", width: 1080, height: 1920 },
  "1:1": { label: "Square", hint: "1080 × 1080", width: 1080, height: 1080 },
} as const;
export type AdAspect = keyof typeof AD_ASPECTS;
export const AD_ASPECT_KEYS = Object.keys(AD_ASPECTS) as AdAspect[];

export const AD_VOICES = {
  female: { label: "Female", narrator: "Ezinne" },
  male: { label: "Male", narrator: "Abeo" },
} as const;
export type AdVoice = keyof typeof AD_VOICES;
export const AD_VOICE_KEYS = Object.keys(AD_VOICES) as AdVoice[];

export const AD_MUSIC = {
  warm: { label: "Warm" },
  elegant: { label: "Elegant" },
  none: { label: "No music" },
} as const;
export type AdMusic = keyof typeof AD_MUSIC;
export const AD_MUSIC_KEYS = Object.keys(AD_MUSIC) as AdMusic[];

export type AdVideoStatus = "queued" | "rendering" | "ready" | "failed";

export type AdOptions = {
  title: string;
  duration: AdDuration;
  aspect: AdAspect;
  voice: AdVoice;
  music: AdMusic;
};

export type AdVideoRow = {
  id: string;
  title: string;
  status: AdVideoStatus;
  progress: number;
  stage: string;
  error: string | null;
  durationSeconds: AdDuration;
  aspect: AdAspect;
  width: number;
  height: number;
  fps: number;
  voice: AdVoice;
  music: AdMusic;
  storagePath: string | null;
  fileSize: number | null;
  createdByEmail: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
};

export type PricingEntry = { name: string; price: string };

export function isActiveStatus(status: unknown): boolean {
  return status === "queued" || status === "rendering";
}

export function normaliseTitle(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const title = input.replace(/\s+/g, " ").trim();
  if (!title || title.length > AD_TITLE_MAX) return null;
  return title;
}

export function validateAdOptions(
  input: unknown,
): { ok: true; options: AdOptions } | { ok: false; error: string } {
  if (!input || typeof input !== "object") return { ok: false, error: "Invalid request." };
  const body = input as Record<string, unknown>;

  const title = normaliseTitle(body.title);
  if (!title) {
    return { ok: false, error: `Enter a title for the advertisement (1–${AD_TITLE_MAX} characters).` };
  }

  const duration = Number(body.duration);
  if (!AD_DURATIONS.includes(duration as AdDuration)) {
    return { ok: false, error: "Choose a duration of 60, 90 or 120 seconds." };
  }

  if (typeof body.aspect !== "string" || !AD_ASPECT_KEYS.includes(body.aspect as AdAspect)) {
    return { ok: false, error: "Choose a valid aspect ratio." };
  }

  if (typeof body.voice !== "string" || !AD_VOICE_KEYS.includes(body.voice as AdVoice)) {
    return { ok: false, error: "Choose a valid voice-over." };
  }

  if (typeof body.music !== "string" || !AD_MUSIC_KEYS.includes(body.music as AdMusic)) {
    return { ok: false, error: "Choose a valid music option." };
  }

  return {
    ok: true,
    options: {
      title,
      duration: duration as AdDuration,
      aspect: body.aspect as AdAspect,
      voice: body.voice as AdVoice,
      music: body.music as AdMusic,
    },
  };
}

export function mediaUrlFor(id: string, download = false): string {
  return `/api/admin/video-studio/${encodeURIComponent(id)}/media${download ? "?download=1" : ""}`;
}

export function durationLabel(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function rowToAdVideo(row: Record<string, unknown>): AdVideoRow {
  return {
    id: String(row.id),
    title: String(row.title),
    status: row.status as AdVideoStatus,
    progress: Number(row.progress ?? 0),
    stage: String(row.stage ?? ""),
    error: (row.error as string | null) ?? null,
    durationSeconds: Number(row.duration_seconds) as AdDuration,
    aspect: row.aspect as AdAspect,
    width: Number(row.width),
    height: Number(row.height),
    fps: Number(row.fps ?? AD_FPS),
    voice: row.voice as AdVoice,
    music: row.music as AdMusic,
    storagePath: (row.storage_path as string | null) ?? null,
    fileSize: row.file_size == null ? null : Number(row.file_size),
    createdByEmail: (row.created_by_email as string | null) ?? null,
    createdAt: String(row.created_at),
    startedAt: (row.started_at as string | null) ?? null,
    completedAt: (row.completed_at as string | null) ?? null,
  };
}
