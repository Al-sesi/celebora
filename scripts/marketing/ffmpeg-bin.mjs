import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import ffmpegPath from "ffmpeg-static";

let cached = null;

/** Resolves a runnable ffmpeg binary. On Windows the package binary is often locked in place, so it is copied to a temp location. */
export function getFfmpegPath() {
  if (cached) return cached;
  if (process.platform !== "win32") {
    cached = ffmpegPath;
    return cached;
  }
  const dir = path.join(tmpdir(), "celebora-ffmpeg-bin");
  mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, "ffmpeg.exe");
  try {
    const srcSize = statSync(ffmpegPath).size;
    if (!existsSync(dest) || statSync(dest).size !== srcSize) copyFileSync(ffmpegPath, dest);
    cached = dest;
  } catch {
    cached = ffmpegPath;
  }
  return cached;
}
