import { spawn, type ChildProcess } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import path from "node:path";
import { getFfmpegPath } from "./ffmpeg";
import { buildRenderStages, type FfmpegInput, type VideoPlan } from "./timeline";

export function assetsDir(): string {
  return process.env.VIDEO_STUDIO_ASSETS_DIR || path.join(process.cwd(), "assets", "ad");
}

export type RenderProgress = { percent: number; seconds: number };

export type RenderedVideo = { filePath: string; workDir: string; bytes: number };

export type SceneRenderHooks = {
  threads?: number;
  onProgress?: (progress: RenderProgress) => void;
  onSpawn?: (child: ChildProcess) => void;
};

export function removeRenderWorkDir(workDir: string): void {
  try {
    rmSync(workDir, { recursive: true, force: true });
  } catch {
    // Temp directory cleanup is best-effort.
  }
}

function inputArgs(input: FfmpegInput, total: number): string[] {
  switch (input.kind) {
    case "overlay":
      return ["-loop", "1", "-framerate", "1", "-t", String(Math.ceil(input.seconds ?? total) + 1), "-i", input.file];
    default:
      return ["-i", input.file];
  }
}

function cleanStderr(stderr: string): string {
  const text = stderr
    .replace(/\u001b\[[0-9;]*m/g, "")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(-6)
    .join(" · ");
  return text.length > 420 ? `${text.slice(0, 417)}…` : text;
}

function renderConcurrency(sceneCount: number): number {
  const fromEnv = Number(process.env.VIDEO_STUDIO_RENDER_WORKERS);
  const workers =
    Number.isFinite(fromEnv) && fromEnv >= 1
      ? Math.floor(fromEnv)
      : Math.max(1, Math.min(2, availableParallelism()));
  return Math.max(1, Math.min(sceneCount, workers));
}

function renderThreads(workers: number): number {
  const fromEnv = Number(process.env.VIDEO_STUDIO_RENDER_THREADS);
  if (Number.isFinite(fromEnv) && fromEnv >= 1) return Math.floor(fromEnv);
  return Math.max(1, Math.min(4, Math.ceil(availableParallelism() / Math.max(1, workers))));
}

function renderPreset(): string {
  const fromEnv = (process.env.VIDEO_STUDIO_X264_PRESET || "").trim().toLowerCase();
  return /^[a-z]+$/.test(fromEnv) ? fromEnv : "superfast";
}

function runProcess(
  bin: string,
  args: string[],
  cwd: string,
  total: number,
  onProgress?: (progress: RenderProgress) => void,
  onSpawn?: (child: ChildProcess) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { cwd, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    onSpawn?.(child);
    let stderr = "";
    let buffer = "";
    let lastPercent = -1;
    let settled = false;

    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      if (err) reject(err);
      else resolve();
    };

    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      buffer += chunk;
      let index: number;
      while ((index = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, index).trim();
        buffer = buffer.slice(index + 1);
        const match = /^out_time_(?:us|ms)=(\d+)/.exec(line);
        if (match) {
          const seconds = Number(match[1]) / 1_000_000;
          const percent = Math.max(0, Math.min(100, Math.round((seconds / total) * 100)));
          if (percent !== lastPercent) {
            lastPercent = percent;
            onProgress?.({ percent, seconds });
          }
        }
      }
    });
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk: string) => {
      stderr += chunk;
      if (stderr.length > 40_000) stderr = stderr.slice(-40_000);
    });
    child.on("error", (err) => finish(new Error(`Could not start the video renderer: ${err.message}`)));
    child.on("close", (code) => {
      if (code === 0) finish();
      else finish(new Error(cleanStderr(stderr) || `The video renderer exited with code ${code}.`));
    });
  });
}

/** Creates an isolated working directory containing copies of the plan's assets and text files. */
export function prepareWorkDir(plan: VideoPlan): string {
  const sourceDir = assetsDir();
  const workDir = mkdtempSync(path.join(tmpdir(), "celebora-ad-"));
  try {
    for (const rel of plan.assets) {
      const source = path.join(/*turbopackIgnore: true*/ sourceDir, rel);
      if (!existsSync(source)) throw new Error(`Missing video asset: ${rel}`);
      const dest = path.join(/*turbopackIgnore: true*/ workDir, "a", rel);
      mkdirSync(path.dirname(dest), { recursive: true });
      copyFileSync(source, dest);
    }
    for (const textFile of plan.textFiles) {
      const dest = path.join(workDir, textFile.path);
      mkdirSync(path.dirname(dest), { recursive: true });
      writeFileSync(dest, textFile.content, "utf8");
    }
    mkdirSync(path.join(workDir, "scenes"), { recursive: true });
    return workDir;
  } catch (err) {
    removeRenderWorkDir(workDir);
    throw err;
  }
}

/** Renders one finished scene clip to `<workDir>/scenes/s<scene>.mp4`. */
export async function renderSceneClip(
  plan: VideoPlan,
  workDir: string,
  scene: number,
  hooks: SceneRenderHooks = {},
): Promise<string> {
  const stages = buildRenderStages(plan);
  const stage = stages.scenes.find((item) => item.scene === scene);
  if (!stage) throw new Error(`Scene ${scene} is not part of this plan.`);
  const graphName = `scene-${stage.scene}.txt`;
  writeFileSync(path.join(workDir, graphName), stage.filter, "utf8");
  const args = [
    "-y",
    "-hide_banner",
    "-loglevel",
    "error",
    "-nostats",
    "-nostdin",
    "-progress",
    "pipe:1",
    "-filter_complex_threads",
    "1",
    ...stage.inputs.flatMap((input) => inputArgs(input, plan.total)),
    "-filter_complex_script",
    graphName,
    "-map",
    "[vscene]",
    "-an",
    "-c:v",
    "libx264",
    "-preset",
    renderPreset(),
    "-crf",
    "20",
    "-profile:v",
    "high",
    "-pix_fmt",
    "yuv420p",
    "-g",
    String(plan.fps * 2),
    "-threads",
    String(hooks.threads ?? renderThreads(1)),
    "-frames:v",
    String(stage.frames),
    `scenes/s${stage.scene}.mp4`,
  ];
  await runProcess(getFfmpegPath(), args, workDir, stage.duration, hooks.onProgress, hooks.onSpawn);
  const outPath = path.join(workDir, "scenes", `s${stage.scene}.mp4`);
  if (!existsSync(outPath)) throw new Error(`Scene ${stage.scene} finished without producing a video clip.`);
  return outPath;
}

/** Concatenates scene clips (video stream copy) with the narration + music mix into `<workDir>/out.mp4`. */
export async function assembleClips(
  plan: VideoPlan,
  workDir: string,
  hooks: { onProgress?: (progress: RenderProgress) => void } = {},
): Promise<string> {
  const stages = buildRenderStages(plan);
  for (const stage of stages.scenes) {
    if (!existsSync(path.join(workDir, "scenes", `s${stage.scene}.mp4`))) {
      throw new Error(`Scene ${stage.scene} is missing before assembly.`);
    }
  }
  const concatList = stages.scenes.map((stage) => `file 'scenes/s${stage.scene}.mp4'`).join("\n");
  writeFileSync(path.join(workDir, "concat.txt"), `${concatList}\n`, "utf8");
  writeFileSync(path.join(workDir, "audio.txt"), stages.final.filter, "utf8");
  const finalArgs = [
    "-y",
    "-hide_banner",
    "-loglevel",
    "error",
    "-nostats",
    "-nostdin",
    "-progress",
    "pipe:1",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    "concat.txt",
    ...stages.final.inputs.flatMap((input) => inputArgs(input, plan.total)),
    "-filter_complex_script",
    "audio.txt",
    "-map",
    "0:v",
    "-map",
    "[aout]",
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    "-ar",
    "48000",
    "-movflags",
    "+faststart",
    "-t",
    String(plan.total),
    "out.mp4",
  ];
  await runProcess(getFfmpegPath(), finalArgs, workDir, plan.total, hooks.onProgress);
  const outPath = path.join(workDir, "out.mp4");
  if (!existsSync(outPath)) throw new Error("The renderer finished without producing a video file.");
  const bytes = statSync(outPath).size;
  if (bytes < 50_000) throw new Error("The renderer produced an incomplete video file.");
  return outPath;
}

export async function renderAdvertisement(
  plan: VideoPlan,
  options: { onProgress?: (progress: RenderProgress) => void } = {},
): Promise<RenderedVideo> {
  const workDir = prepareWorkDir(plan);
  try {
    const stages = buildRenderStages(plan);
    const { total: duration } = plan;

    // Scene renders carry 92% of the progress bar; the stream-copy mux the rest.
    const sceneSeconds = stages.scenes.map(() => 0);
    let finalSeconds = 0;
    let lastPercent = -1;
    const totalWork = stages.scenes.reduce((sum, stage) => sum + stage.duration, 0);
    const report = (phase: "scenes" | "final", force = false) => {
      let percent: number;
      let seconds = duration;
      if (force) {
        percent = 100;
      } else if (phase === "scenes") {
        const done = sceneSeconds.reduce((sum, value) => sum + value, 0);
        percent = Math.max(0, Math.min(92, Math.floor((done / totalWork) * 92)));
        seconds = Math.max(0, Math.min(duration, (done / totalWork) * duration));
      } else {
        percent = Math.max(92, Math.min(99, 92 + Math.floor(Math.min(1, finalSeconds / duration) * 7)));
      }
      if (percent === lastPercent) return;
      lastPercent = percent;
      options.onProgress?.({ percent, seconds });
    };

    const children = new Set<ChildProcess>();
    const renderScene = async (sceneIndex: number, threads: number) => {
      const stage = stages.scenes[sceneIndex];
      await renderSceneClip(plan, workDir, stage.scene, {
        threads,
        onProgress: (progress) => {
          sceneSeconds[sceneIndex] = Math.max(sceneSeconds[sceneIndex], progress.seconds);
          report("scenes");
        },
        onSpawn: (child) => {
          children.add(child);
          child.on("close", () => children.delete(child));
        },
      });
      sceneSeconds[sceneIndex] = stage.duration;
      report("scenes");
    };

    // Longest scenes first for better load balance across workers.
    const queue = stages.scenes
      .map((_, index) => index)
      .sort((a, b) => stages.scenes[b].duration - stages.scenes[a].duration);
    const workers = renderConcurrency(stages.scenes.length);
    const threads = renderThreads(workers);
    await new Promise<void>((resolveAll, rejectAll) => {
      let active = 0;
      let settled = false;
      const launch = () => {
        if (settled) return;
        if (queue.length === 0 && active === 0) {
          settled = true;
          resolveAll();
          return;
        }
        while (queue.length > 0 && active < workers) {
          const next = queue.shift() as number;
          active++;
          renderScene(next, threads)
            .then(() => {
              active--;
              launch();
            })
            .catch((err: Error) => {
              if (settled) return;
              settled = true;
              for (const child of children) child.kill();
              rejectAll(err);
            });
        }
      };
      launch();
    });

    const outPath = await assembleClips(plan, workDir, {
      onProgress: (progress) => {
        finalSeconds = Math.max(finalSeconds, progress.seconds);
        report("final");
      },
    });
    report("final", true);

    const bytes = statSync(outPath).size;
    return { filePath: outPath, workDir, bytes };
  } catch (err) {
    removeRenderWorkDir(workDir);
    throw err;
  }
}
