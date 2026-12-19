import "server-only";

import { readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { AdminSession } from "@/lib/admin";
import { formatMoney } from "@/lib/currencies";
import { DEFAULT_PACKAGES, priceLabelFor } from "@/lib/packages";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { assetsDir, assembleClips, prepareWorkDir, removeRenderWorkDir, renderSceneClip } from "./render";
import { parseAdScript, type AdScript } from "./script";
import { buildPlan, buildRenderStages } from "./timeline";
import {
  AD_ASPECTS,
  AD_BUCKET,
  AD_FPS,
  isActiveStatus,
  rowToAdVideo,
  type AdOptions,
  type AdVideoRow,
  type PricingEntry,
} from "./types";

// A step refreshes started_at when it begins and is capped at 300s, so anything
// older than this has been abandoned by its client.
const RENDERING_STALE_MS = 315_000;
const QUEUED_STALE_MS = 90_000;
const LIST_LIMIT = 40;
const SIGNED_URL_TTL_SECONDS = 3600;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toRow(data: unknown): AdVideoRow {
  return rowToAdVideo(data as Record<string, unknown>);
}

function errorText(err: unknown, fallback: string): string {
  if (!(err instanceof Error) || !err.message) return fallback;
  const text = err.message.replace(/\s+/g, " ").trim();
  return text.length > 420 ? `${text.slice(0, 417)}…` : text;
}

export function loadAdScript(): AdScript {
  const file = path.join(assetsDir(), "script.json");
  return parseAdScript(JSON.parse(readFileSync(file, "utf8")));
}

export async function loadAdPricing(): Promise<PricingEntry[]> {
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("packages")
      .select("slug, name, price_minor, currency, status, sort_order")
      .eq("status", "active")
      .order("sort_order", { ascending: true });
    const rows = (data ?? []) as Array<{ slug: string; name: string; price_minor: number; currency: string }>;
    const chosen: typeof rows = [];
    for (const slug of ["classic", "premium", "luxury"]) {
      const hit = rows.find((row) => row.slug === slug);
      if (hit) chosen.push(hit);
    }
    for (const row of rows) {
      if (chosen.length >= 3) break;
      if (!chosen.includes(row)) chosen.push(row);
    }
    if (chosen.length > 0) {
      return chosen.slice(0, 3).map((row) => ({
        name: row.name,
        price: formatMoney(row.price_minor, row.currency),
      }));
    }
  } catch {
    // Fall through to the built-in defaults so the ad always shows current-looking prices.
  }
  return DEFAULT_PACKAGES.filter((pkg) => pkg.status === "active")
    .slice(0, 3)
    .map((pkg) => ({ name: pkg.name, price: priceLabelFor(pkg) }));
}

export async function reapStaleAdVideos(): Promise<void> {
  try {
    const admin = createSupabaseAdminClient();
    const now = Date.now();
    const renderCutoff = new Date(now - RENDERING_STALE_MS).toISOString();
    const queuedCutoff = new Date(now - QUEUED_STALE_MS).toISOString();
    const { data: staleRendering } = await admin
      .from("ad_videos")
      .select("id")
      .eq("status", "rendering")
      .lt("started_at", renderCutoff);
    const { data: staleQueued } = await admin
      .from("ad_videos")
      .select("id")
      .eq("status", "queued")
      .lt("created_at", queuedCutoff);
    await admin
      .from("ad_videos")
      .update({
        status: "failed",
        stage: "Failed",
        error: "Generation timed out before the renderer finished. Please try again.",
        completed_at: new Date().toISOString(),
      })
      .eq("status", "rendering")
      .lt("started_at", renderCutoff);
    await admin
      .from("ad_videos")
      .update({
        status: "failed",
        stage: "Failed",
        error: "Generation was interrupted before it started. Please try again.",
        completed_at: new Date().toISOString(),
      })
      .eq("status", "queued")
      .lt("created_at", queuedCutoff);
    const staleIds = [...((staleRendering ?? []) as Array<{ id: string }>), ...((staleQueued ?? []) as Array<{ id: string }>)];
    for (const item of staleIds) await removeSceneClips(String(item.id));
  } catch {
    // Reaping stale jobs is best-effort.
  }
}

export async function listAdVideos(): Promise<AdVideoRow[]> {
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("ad_videos")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(LIST_LIMIT);
    return (data ?? []).map(toRow);
  } catch {
    return [];
  }
}

export async function getAdVideo(id: string): Promise<AdVideoRow | null> {
  if (!UUID_RE.test(id)) return null;
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin.from("ad_videos").select("*").eq("id", id).maybeSingle();
    return data ? toRow(data) : null;
  } catch {
    return null;
  }
}

export async function getActiveAdVideo(): Promise<AdVideoRow | null> {
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from("ad_videos")
      .select("*")
      .in("status", ["queued", "rendering"])
      .order("created_at", { ascending: false })
      .limit(1);
    const row = (data ?? [])[0];
    return row ? toRow(row) : null;
  } catch {
    return null;
  }
}

export type CreateAdResult =
  | { ok: true; row: AdVideoRow }
  | { ok: false; status: number; error: string; active?: AdVideoRow | null };

export async function createAdVideo(options: AdOptions, session: AdminSession): Promise<CreateAdResult> {
  await reapStaleAdVideos();
  const existing = await getActiveAdVideo();
  if (existing) {
    return {
      ok: false,
      status: 409,
      error: "An advertisement is already being generated. Wait for it to finish, then try again.",
      active: existing,
    };
  }
  const admin = createSupabaseAdminClient();
  const dims = AD_ASPECTS[options.aspect];
  const { data, error } = await admin
    .from("ad_videos")
    .insert({
      title: options.title,
      status: "queued",
      stage: "Queued",
      progress: 0,
      duration_seconds: options.duration,
      aspect: options.aspect,
      width: dims.width,
      height: dims.height,
      fps: AD_FPS,
      voice: options.voice,
      music: options.music,
      created_by: session.profile.id,
      created_by_email: session.user.email ?? null,
    })
    .select("*")
    .single();
  if (error || !data) {
    if (error?.code === "23505") {
      return {
        ok: false,
        status: 409,
        error: "An advertisement is already being generated. Wait for it to finish, then try again.",
      };
    }
    return { ok: false, status: 500, error: "The advertisement could not be queued. Please try again." };
  }
  return { ok: true, row: toRow(data) };
}

const scenePrefix = (id: string) => `ad-scenes/${id}`;

async function uploadToBucket(objectPath: string, buffer: Buffer, failureMessage: string): Promise<void> {
  const admin = createSupabaseAdminClient();
  const doUpload = () =>
    admin.storage.from(AD_BUCKET).upload(objectPath, buffer, { contentType: "video/mp4", upsert: true });
  let { error } = await doUpload();
  if (error && /bucket not found/i.test(error.message)) {
    await admin.storage.createBucket(AD_BUCKET, {
      public: false,
      fileSizeLimit: 512 * 1024 * 1024,
      allowedMimeTypes: ["video/mp4"],
    });
    ({ error } = await doUpload());
  }
  if (error) throw new Error(failureMessage);
}

async function uploadAdFile(id: string, filePath: string): Promise<{ path: string; bytes: number }> {
  const bytes = statSync(filePath).size;
  const objectPath = `ad-videos/${id}.mp4`;
  await uploadToBucket(objectPath, readFileSync(filePath), "The finished video could not be saved to private storage. Please try again.");
  return { path: objectPath, bytes };
}

async function listSceneClips(id: string): Promise<Set<number>> {
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin.storage.from(AD_BUCKET).list(scenePrefix(id));
    const scenes = new Set<number>();
    for (const item of data ?? []) {
      const match = /^s(\d+)\.mp4$/.exec(item.name);
      if (match) scenes.add(Number(match[1]));
    }
    return scenes;
  } catch {
    return new Set();
  }
}

async function uploadSceneClip(id: string, scene: number, filePath: string): Promise<void> {
  await uploadToBucket(
    `${scenePrefix(id)}/s${scene}.mp4`,
    readFileSync(filePath),
    "A rendered scene could not be saved to private storage. Please try again.",
  );
}

async function downloadSceneClip(id: string, scene: number, destPath: string): Promise<void> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.storage.from(AD_BUCKET).download(`${scenePrefix(id)}/s${scene}.mp4`);
  if (error || !data) throw new Error("A rendered scene could not be loaded for assembly. Please try again.");
  writeFileSync(destPath, Buffer.from(await data.arrayBuffer()));
}

async function removeSceneClips(id: string): Promise<void> {
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin.storage.from(AD_BUCKET).list(scenePrefix(id));
    const paths = (data ?? []).map((item) => `${scenePrefix(id)}/${item.name}`);
    if (paths.length > 0) await admin.storage.from(AD_BUCKET).remove(paths);
  } catch {
    // Cleaning up intermediate scene clips is best-effort.
  }
}

/**
 * Advances a job by one bounded unit of work: renders the next missing scene
 * clip, or — once every scene is stored — assembles and uploads the final MP4.
 * Each call fits comfortably inside one serverless request, and a job resumes
 * from wherever it stopped if a call is interrupted. Never throws.
 */
export async function runAdRenderStep(id: string): Promise<AdVideoRow | null> {
  const admin = createSupabaseAdminClient();
  const patch = async (values: Record<string, unknown>) => {
    const { error } = await admin.from("ad_videos").update(values).eq("id", id);
    if (error) throw new Error(error.message);
  };
  let workDir: string | null = null;
  try {
    const row = await getAdVideo(id);
    if (!row) return null;
    if (row.status === "ready" || row.status === "failed") return row;

    const options: AdOptions = {
      title: row.title,
      duration: row.durationSeconds,
      aspect: row.aspect,
      voice: row.voice,
      music: row.music,
    };
    const plan = buildPlan({ options, script: loadAdScript(), pricing: await loadAdPricing() });
    const stages = buildRenderStages(plan);
    const sceneIds = stages.scenes.map((stage) => stage.scene);

    await patch({ status: "rendering", started_at: new Date().toISOString(), error: null });

    const stored = await listSceneClips(id);
    const missing = sceneIds.filter((scene) => !stored.has(scene));

    if (missing.length > 0) {
      const scene = missing[0];
      const stageIndex = sceneIds.indexOf(scene);
      const done = sceneIds.length - missing.length;
      const sceneLabel = `Rendering scene ${stageIndex + 1} of ${sceneIds.length}`;
      const base = 6 + Math.round((done / sceneIds.length) * 80);
      await patch({ stage: sceneLabel, progress: Math.max(row.progress, base) });

      workDir = prepareWorkDir(plan);
      const span = 80 / sceneIds.length;
      let lastWrite = 0;
      let best = base;
      await renderSceneClip(plan, workDir, scene, {
        onProgress: ({ percent }) => {
          const mapped = Math.min(86, base + Math.round((percent / 100) * span));
          if (mapped <= best) return;
          best = mapped;
          const now = Date.now();
          if (now - lastWrite < 1500 && percent < 100) return;
          lastWrite = now;
          patch({ stage: sceneLabel, progress: mapped }).catch(() => {});
        },
      });
      await uploadSceneClip(id, scene, path.join(workDir, "scenes", `s${scene}.mp4`));
      await patch({
        stage: `Rendered scene ${stageIndex + 1} of ${sceneIds.length}`,
        progress: Math.min(86, Math.round(6 + ((done + 1) / sceneIds.length) * 80)),
      });
      return await getAdVideo(id);
    }

    await patch({ stage: "Assembling final video", progress: 88 });
    workDir = prepareWorkDir(plan);
    for (const scene of sceneIds) {
      await downloadSceneClip(id, scene, path.join(workDir, "scenes", `s${scene}.mp4`));
    }
    let bestFinal = 88;
    let lastWrite = 0;
    const outPath = await assembleClips(plan, workDir, {
      onProgress: ({ percent }) => {
        const mapped = Math.min(97, 88 + Math.round((percent / 100) * 9));
        if (mapped <= bestFinal) return;
        bestFinal = mapped;
        const now = Date.now();
        if (now - lastWrite < 1500 && percent < 100) return;
        lastWrite = now;
        patch({ stage: "Assembling final video", progress: mapped }).catch(() => {});
      },
    });
    await patch({ stage: "Uploading video", progress: 98 });
    const storedFile = await uploadAdFile(id, outPath);
    await patch({
      status: "ready",
      stage: "Ready",
      progress: 100,
      storage_path: storedFile.path,
      file_size: storedFile.bytes,
      completed_at: new Date().toISOString(),
      error: null,
    });
    await removeSceneClips(id);
    return await getAdVideo(id);
  } catch (err) {
    await patch({
      status: "failed",
      stage: "Failed",
      error: errorText(err, "The video could not be generated. Please try again."),
      completed_at: new Date().toISOString(),
    }).catch(() => {});
    await removeSceneClips(id);
    return await getAdVideo(id);
  } finally {
    if (workDir) removeRenderWorkDir(workDir);
  }
}

export async function deleteAdVideo(row: AdVideoRow): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isActiveStatus(row.status)) {
    return { ok: false, error: "This advertisement is still being generated. Wait for it to finish before deleting it." };
  }
  try {
    const admin = createSupabaseAdminClient();
    if (row.storagePath) {
      await admin.storage.from(AD_BUCKET).remove([row.storagePath]);
    }
    await removeSceneClips(row.id);
    const { error } = await admin.from("ad_videos").delete().eq("id", row.id);
    if (error) return { ok: false, error: "The advertisement could not be deleted. Please try again." };
    return { ok: true };
  } catch {
    return { ok: false, error: "The advertisement could not be deleted. Please try again." };
  }
}

export function downloadFileName(row: AdVideoRow): string {
  const slug =
    row.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "celebora-ad";
  return `${slug}-${row.durationSeconds}s-${row.aspect.replace(":", "x")}.mp4`;
}

export async function signedAdMediaUrl(row: AdVideoRow, download: boolean): Promise<string | null> {
  if (row.status !== "ready" || !row.storagePath) return null;
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.storage
      .from(AD_BUCKET)
      .createSignedUrl(row.storagePath, SIGNED_URL_TTL_SECONDS, download ? { download: downloadFileName(row) } : undefined);
    if (error || !data) return null;
    return data.signedUrl;
  } catch {
    return null;
  }
}
