import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import ffmpegStatic from "ffmpeg-static";

let resolved: string | null = null;

/**
 * Resolves the bundled ffmpeg binary. On Windows the binary inside
 * node_modules can be locked by the dev server, so it is copied to a temp
 * directory keyed by size before use.
 */
export function getFfmpegPath(): string {
  if (resolved) return resolved;
  const bundled = ffmpegStatic as unknown as string | null;
  if (!bundled) {
    throw new Error("The video renderer is unavailable on this server: the ffmpeg binary is missing.");
  }
  if (process.platform !== "win32") {
    if (!existsSync(bundled)) {
      throw new Error("The video renderer is unavailable on this server: the ffmpeg binary is missing.");
    }
    resolved = bundled;
    return resolved;
  }
  if (!existsSync(bundled)) {
    throw new Error("The video renderer is unavailable on this server: the ffmpeg binary is missing.");
  }
  const stat = statSync(bundled);
  const key = createHash("sha1").update(`${bundled}:${stat.size}:${stat.mtimeMs}`).digest("hex").slice(0, 10);
  const dir = path.join(tmpdir(), `celebora-ffmpeg-${key}`);
  const dest = path.join(dir, "ffmpeg.exe");
  if (!existsSync(dest) || statSync(dest).size !== stat.size) {
    mkdirSync(dir, { recursive: true });
    copyFileSync(bundled, dest);
  }
  resolved = dest;
  return resolved;
}
