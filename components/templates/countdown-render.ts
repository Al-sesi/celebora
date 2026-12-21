import {
  countdownView,
  type CountdownDesign,
  type CountdownFormat,
  type CountdownFormatId,
  type CountdownMotif,
  type CountdownTile,
  type CountdownView,
} from "@/lib/countdown-design";

export type CountdownFontStacks = { display: string; body: string; script: string };

type Rgba = { r: number; g: number; b: number; a: number };

const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 };

// ---------------------------------------------------------------------------
// Deterministic randomness + colour helpers
// ---------------------------------------------------------------------------

function hashString(text: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let probeCtx: CanvasRenderingContext2D | null = null;

function parseColor(input: string): Rgba {
  const text = (input || "").trim();
  if (!text) return { r: 0, g: 0, b: 0, a: 1 };
  if (!probeCtx && typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    probeCtx = canvas.getContext("2d");
  }
  if (!probeCtx) return { r: 0, g: 0, b: 0, a: 1 };
  probeCtx.fillStyle = "#000000";
  probeCtx.fillStyle = text;
  const normalized = probeCtx.fillStyle;
  let match = /^#([0-9a-f]{6})$/i.exec(normalized);
  if (match) {
    const n = parseInt(match[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
  }
  match = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)$/i.exec(normalized);
  if (match) {
    return { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]), a: match[4] === undefined ? 1 : Number(match[4]) };
  }
  return { r: 0, g: 0, b: 0, a: 1 };
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function css(color: Rgba, alpha = 1): string {
  return `rgba(${Math.round(color.r)}, ${Math.round(color.g)}, ${Math.round(color.b)}, ${Number(clamp01(color.a * alpha).toFixed(3))})`;
}

function mix(a: Rgba, b: Rgba, t: number): Rgba {
  const k = clamp01(t);
  return {
    r: a.r + (b.r - a.r) * k,
    g: a.g + (b.g - a.g) * k,
    b: a.b + (b.b - a.b) * k,
    a: 1,
  };
}

type Palette = {
  bg: Rgba;
  surface: Rgba;
  ink: Rgba;
  muted: Rgba;
  accent: Rgba;
  soft: Rgba;
  onAccent: Rgba;
  line: Rgba;
};

function makePalette(colors: CountdownDesign["colors"]): Palette {
  return {
    bg: parseColor(colors.background),
    surface: parseColor(colors.surface),
    ink: parseColor(colors.ink),
    muted: parseColor(colors.muted),
    accent: parseColor(colors.accent),
    soft: parseColor(colors.accentSoft),
    onAccent: parseColor(colors.onAccent),
    line: parseColor(colors.line),
  };
}

// ---------------------------------------------------------------------------
// Canvas primitives
// ---------------------------------------------------------------------------

function setFont(ctx: CanvasRenderingContext2D, weight: number, size: number, family: string) {
  ctx.font = `${weight} ${Math.max(1, size)}px ${family}`;
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCentered(ctx: CanvasRenderingContext2D, text: string, x: number, y: number) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

function trackedWidth(ctx: CanvasRenderingContext2D, text: string, tracking: number): number {
  const chars = Array.from(text);
  if (chars.length === 0) return 0;
  let width = 0;
  for (const ch of chars) width += ctx.measureText(ch).width;
  return width + tracking * (chars.length - 1);
}

function drawTracked(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  align: "left" | "center" | "right" = "center",
  baseline: CanvasTextBaseline = "middle",
) {
  const total = trackedWidth(ctx, text, tracking);
  let cursor = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  ctx.textAlign = "left";
  ctx.textBaseline = baseline;
  for (const ch of Array.from(text)) {
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + tracking;
  }
}

function ellipsizeToWidth(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const chars = Array.from(text);
  while (chars.length > 1 && ctx.measureText(`${chars.join("").trimEnd()}…`).width > maxWidth) chars.pop();
  return `${chars.join("").trimEnd()}…`;
}

function wrapWords(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) current = candidate;
    else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

type WrapOpts = {
  maxWidth: number;
  maxLines: number;
  maxSize: number;
  minSize: number;
  weight: number;
  family: string;
  lineFactor: number;
};

type WrappedText = { lines: string[]; size: number; lineH: number; height: number };

function layoutWrapped(ctx: CanvasRenderingContext2D, text: string, opts: WrapOpts): WrappedText {
  let size = opts.maxSize;
  setFont(ctx, opts.weight, size, opts.family);
  let lines = wrapWords(ctx, text, opts.maxWidth);
  while (size > opts.minSize && lines.length > opts.maxLines) {
    size -= 1;
    setFont(ctx, opts.weight, size, opts.family);
    lines = wrapWords(ctx, text, opts.maxWidth);
  }
  if (lines.length > opts.maxLines) {
    const head = lines.slice(0, opts.maxLines - 1);
    const tail = lines.slice(opts.maxLines - 1).join(" ");
    head.push(ellipsizeToWidth(ctx, tail, opts.maxWidth));
    lines = head;
  }
  lines = lines.map((line) => ellipsizeToWidth(ctx, line, opts.maxWidth));
  const lineH = size * opts.lineFactor;
  return { lines, size, lineH, height: lines.length * lineH };
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: Rgba, alpha: number) {
  if (r <= 1 || alpha <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, css(color, alpha));
  g.addColorStop(0.5, css(color, alpha * 0.4));
  g.addColorStop(1, css(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function sparklePath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const k = r;
  ctx.beginPath();
  ctx.moveTo(x, y - k);
  ctx.bezierCurveTo(x + 0.075 * k, y - 0.567 * k, x + 0.358 * k, y - 0.15 * k, x + k, y);
  ctx.bezierCurveTo(x + 0.358 * k, y + 0.15 * k, x + 0.075 * k, y + 0.567 * k, x, y + k);
  ctx.bezierCurveTo(x - 0.075 * k, y + 0.567 * k, x - 0.358 * k, y + 0.15 * k, x - k, y);
  ctx.bezierCurveTo(x - 0.358 * k, y - 0.15 * k, x - 0.075 * k, y - 0.567 * k, x, y - k);
  ctx.closePath();
}

function glyphSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: Rgba, alpha = 1) {
  sparklePath(ctx, x, y, r);
  ctx.fillStyle = css(color, alpha);
  ctx.fill();
}

function diamondPath(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - ry);
  ctx.lineTo(x + rx, y);
  ctx.lineTo(x, y + ry);
  ctx.lineTo(x - rx, y);
  ctx.closePath();
}

function glyphDiamond(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: Rgba,
  alpha = 1,
  strokeOnly = false,
  lw = 2,
) {
  diamondPath(ctx, x, y, rx, ry);
  if (strokeOnly) {
    ctx.strokeStyle = css(color, alpha);
    ctx.lineWidth = lw;
    ctx.stroke();
  } else {
    ctx.fillStyle = css(color, alpha);
    ctx.fill();
  }
}

function starPath(ctx: CanvasRenderingContext2D, x: number, y: number, outer: number, inner: number, points: number, rotation = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rotation + (i * Math.PI) / points;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function glyphStar(ctx: CanvasRenderingContext2D, x: number, y: number, outer: number, points: number, color: Rgba, alpha = 1, innerRatio = 0.44, strokeOnly = false, lw = 2) {
  starPath(ctx, x, y, outer, outer * innerRatio, points);
  if (strokeOnly) {
    ctx.strokeStyle = css(color, alpha);
    ctx.lineWidth = lw;
    ctx.stroke();
  } else {
    ctx.fillStyle = css(color, alpha);
    ctx.fill();
  }
}

function glyphDots(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: Rgba, alpha = 0.8) {
  for (const offset of [-2.6, 0, 2.6]) {
    ctx.beginPath();
    ctx.arc(x + offset * r, y, offset === 0 ? r * 1.15 : r * 0.8, 0, Math.PI * 2);
    ctx.fillStyle = css(color, alpha);
    ctx.fill();
  }
}

function fillLeaf(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, width: number, angle: number, color: Rgba, alpha: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.44, -width, len, 0);
  ctx.quadraticCurveTo(len * 0.44, width, 0, 0);
  ctx.closePath();
  ctx.fillStyle = css(color, alpha);
  ctx.fill();
  ctx.restore();
}

function drawBlossom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  petal: Rgba,
  petalAlpha: number,
  center: Rgba,
  centerAlpha: number,
  rotation = 0,
  petals = 5,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = css(petal, petalAlpha);
  for (let i = 0; i < petals; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / petals);
    ctx.beginPath();
    ctx.ellipse(r * 0.56, 0, r * 0.52, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = css(center, centerAlpha);
  ctx.fill();
  ctx.restore();
}

type Point = { x: number; y: number };

function drawSprig(
  ctx: CanvasRenderingContext2D,
  p0: Point,
  p1: Point,
  p2: Point,
  opts: { leafLen: number; leaves: number; color: Rgba; soft: Rgba; alpha?: number; blossom?: boolean; flip?: boolean },
) {
  const { leafLen, leaves, color, soft } = opts;
  const alpha = opts.alpha ?? 1;
  const at = (t: number) => ({
    x: (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x,
    y: (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y,
    dx: 2 * (1 - t) * (p1.x - p0.x) + 2 * t * (p2.x - p1.x),
    dy: 2 * (1 - t) * (p1.y - p0.y) + 2 * t * (p2.y - p1.y),
  });
  ctx.save();
  ctx.strokeStyle = css(color, 0.6 * alpha);
  ctx.lineWidth = Math.max(1.2, leafLen * 0.055);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < leaves; i++) {
    const t = 0.14 + (i / Math.max(1, leaves - 1)) * 0.78;
    const pt = at(t);
    const tangent = Math.atan2(pt.dy, pt.dx);
    const side = (i + (opts.flip ? 1 : 0)) % 2 === 0 ? 1 : -1;
    const len = leafLen * (0.82 + 0.36 * Math.sin(t * Math.PI));
    const angle = tangent + 0.62 * side;
    fillLeaf(ctx, pt.x, pt.y, len, len * 0.34, angle, i % 2 === 0 ? color : soft, (i % 2 === 0 ? 0.36 : 0.74) * alpha);
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(angle);
    ctx.strokeStyle = css(color, 0.32 * alpha);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(len * 0.14, 0);
    ctx.lineTo(len * 0.8, 0);
    ctx.stroke();
    ctx.restore();
  }
  if (opts.blossom) {
    const b1 = at(0.38);
    const b2 = at(0.86);
    drawBlossom(ctx, b1.x + leafLen * 0.52, b1.y - leafLen * 0.3, leafLen * 0.42, color, 0.6 * alpha, soft, 0.95 * alpha, 0.4);
    drawBlossom(ctx, b2.x - leafLen * 0.28, b2.y + leafLen * 0.42, leafLen * 0.34, color, 0.52 * alpha, soft, 0.95 * alpha, 1.1);
  }
}

function cornerFlourish(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, size: number, color: Rgba, alpha: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dx, dy);
  ctx.strokeStyle = css(color, alpha * 0.75);
  ctx.lineWidth = Math.max(1, size * 0.05);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(size * 1.18, 0);
  ctx.bezierCurveTo(size * 0.62, 0, size * 0.3, size * 0.2, size * 0.26, size * 0.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, size * 1.18);
  ctx.bezierCurveTo(0, size * 0.62, size * 0.2, size * 0.3, size * 0.6, size * 0.26);
  ctx.stroke();
  fillLeaf(ctx, 0, 0, size, size * 0.22, Math.PI / 4, color, alpha * 0.8);
  ctx.beginPath();
  ctx.arc(size * 0.78, size * 0.1, size * 0.075, 0, Math.PI * 2);
  ctx.arc(size * 0.1, size * 0.78, size * 0.075, 0, Math.PI * 2);
  ctx.fillStyle = css(color, alpha * 0.7);
  ctx.fill();
  ctx.restore();
}

function decoCorner(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, len: number, color: Rgba, alpha: number, lw: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dx, dy);
  ctx.strokeStyle = css(color, alpha);
  ctx.lineWidth = lw;
  ctx.lineJoin = "miter";
  ctx.beginPath();
  ctx.moveTo(len, 0);
  ctx.lineTo(0, 0);
  ctx.lineTo(0, len);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(len * 0.62, len * 0.24);
  ctx.lineTo(len * 0.24, len * 0.24);
  ctx.lineTo(len * 0.24, len * 0.62);
  ctx.stroke();
  ctx.restore();
}

function cornerFan(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, radius: number, rays: number, color: Rgba, alpha: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dx, dy);
  ctx.strokeStyle = css(color, alpha);
  ctx.lineWidth = Math.max(1, radius * 0.011);
  for (let k = 0; k <= rays; k++) {
    const a = (k / rays) * (Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * radius * 0.16, Math.sin(a) * radius * 0.16);
    ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.62, 0, Math.PI / 2);
  ctx.stroke();
  ctx.restore();
}

function fadingRule(ctx: CanvasRenderingContext2D, cx: number, y: number, halfW: number, innerGap: number, color: Rgba, alpha: number, lw: number) {
  ctx.save();
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  const left = ctx.createLinearGradient(cx - innerGap, 0, cx - halfW, 0);
  left.addColorStop(0, css(color, alpha));
  left.addColorStop(1, css(color, 0));
  ctx.strokeStyle = left;
  ctx.beginPath();
  ctx.moveTo(cx - innerGap, y);
  ctx.lineTo(cx - halfW, y);
  ctx.stroke();
  const right = ctx.createLinearGradient(cx + innerGap, 0, cx + halfW, 0);
  right.addColorStop(0, css(color, alpha));
  right.addColorStop(1, css(color, 0));
  ctx.strokeStyle = right;
  ctx.beginPath();
  ctx.moveTo(cx + innerGap, y);
  ctx.lineTo(cx + halfW, y);
  ctx.stroke();
  ctx.restore();
}

function squiggle(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, amp: number, color: Rgba, alpha: number, lw: number) {
  ctx.save();
  ctx.strokeStyle = css(color, alpha);
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  const waves = 2;
  const step = w / (waves * 2);
  for (let i = 0; i < waves * 2; i++) {
    const cx = x - w / 2 + step * (i + 0.5);
    const cy = y + (i % 2 === 0 ? -amp : amp);
    ctx.quadraticCurveTo(cx, cy, x - w / 2 + step * (i + 1), y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawLantern(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: Rgba, alpha: number, chainTop: number) {
  ctx.save();
  ctx.strokeStyle = css(color, alpha * 0.6);
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.beginPath();
  ctx.moveTo(x, chainTop);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.fillStyle = css(color, alpha * 0.14);
  ctx.strokeStyle = css(color, alpha * 0.9);
  ctx.lineWidth = Math.max(1.2, 1.8 * s);
  roundRectPath(ctx, x - 15 * s, y, 30 * s, 44 * s, 7 * s);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 10 * s, y + 6 * s);
  ctx.lineTo(x + 10 * s, y + 6 * s);
  ctx.moveTo(x - 10 * s, y + 38 * s);
  ctx.lineTo(x + 10 * s, y + 38 * s);
  ctx.stroke();
  // inner flame glow
  const g = ctx.createRadialGradient(x, y + 22 * s, 1, x, y + 22 * s, 26 * s);
  g.addColorStop(0, css(mix(color, WHITE, 0.55), alpha * 0.75));
  g.addColorStop(1, css(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y + 22 * s, 26 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y + 44 * s);
  ctx.lineTo(x, y + 54 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y + 56 * s, 2.6 * s, 0, Math.PI * 2);
  ctx.fillStyle = css(color, alpha * 0.9);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Font / image loading helpers (browser only)
// ---------------------------------------------------------------------------

/** Reads the template's resolved font stacks from the `.tsite` root so canvas text matches the site. */
export function readCountdownFonts(anchor: Element | null): CountdownFontStacks {
  const fallback: CountdownFontStacks = {
    display: 'Georgia, "Times New Roman", serif',
    body: 'system-ui, -apple-system, "Segoe UI", sans-serif',
    script: 'Georgia, "Times New Roman", serif',
  };
  if (typeof document === "undefined") return fallback;
  const host = anchor?.closest(".tsite") ?? document.querySelector(".tsite");
  if (!host) return fallback;
  const probe = document.createElement("span");
  probe.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden;pointer-events:none;white-space:nowrap;line-height:1";
  host.appendChild(probe);
  const read = (value: string) => {
    probe.style.fontFamily = value;
    return getComputedStyle(probe).fontFamily || "";
  };
  const display = read("var(--t-display)") || fallback.display;
  const body = read("var(--t-body)") || fallback.body;
  const script = read("var(--t-script)") || display;
  probe.remove();
  return { display, body, script };
}

export async function ensureCountdownFonts(fonts: CountdownFontStacks, sample: string): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  const jobs: Promise<unknown>[] = [];
  const families = new Set<string>([fonts.display, fonts.body, fonts.script]);
  const text = sample || "0123456789 ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz &.,!'’–—";
  for (const family of families) {
    if (!family) continue;
    for (const weight of [400, 500, 700]) {
      try {
        jobs.push(document.fonts.load(`${weight} 64px ${family}`, text));
      } catch {
        // Unsupported family string: fall back to whatever the browser has.
      }
    }
  }
  try {
    await Promise.all(jobs);
    await document.fonts.ready;
  } catch {
    // Font loading failures fall back to the stack's system fonts.
  }
}

export async function loadCountdownPhoto(url: string): Promise<HTMLImageElement | null> {
  if (!url || typeof Image === "undefined") return null;
  return new Promise((resolve) => {
    const img = new Image();
    if (/^https?:\/\//i.test(url)) img.crossOrigin = "anonymous";
    img.decoding = "async";
    const timer = window.setTimeout(() => resolve(null), 12000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

// ---------------------------------------------------------------------------
// Layout metrics
// ---------------------------------------------------------------------------

type Metrics = {
  padX: number;
  padTop: number;
  padBottom: number;
  eyebrow: number;
  eyebrowTrack: number;
  nameMax: number;
  nameMin: number;
  nameLine: number;
  ampScale: number;
  taglineMax: number;
  taglineMin: number;
  photo: number;
  ringGap: number;
  ringW: number;
  photoExtra: number;
  ornamentH: number;
  dividerH: number;
  headNum: number;
  headWord: number;
  tileW: number;
  tileH: number;
  tileGap: number;
  tileR: number;
  tileNum: number;
  tileLabel: number;
  labelSize: number;
  dateSize: number;
  venueSize: number;
  endH: number;
  maxGap: number;
};

const BASE_METRICS: Record<CountdownFormatId, Metrics> = {
  portrait: {
    padX: 96, padTop: 82, padBottom: 80,
    eyebrow: 23, eyebrowTrack: 7.2,
    nameMax: 112, nameMin: 54, nameLine: 1.12, ampScale: 0.84,
    taglineMax: 40, taglineMin: 26,
    photo: 358, ringGap: 12, ringW: 5, photoExtra: 14,
    ornamentH: 62, dividerH: 28,
    headNum: 132, headWord: 37,
    tileW: 152, tileH: 122, tileGap: 22, tileR: 24, tileNum: 56, tileLabel: 19,
    labelSize: 17, dateSize: 39, venueSize: 28,
    endH: 30, maxGap: 62,
  },
  square: {
    padX: 86, padTop: 58, padBottom: 58,
    eyebrow: 21, eyebrowTrack: 6.8,
    nameMax: 94, nameMin: 48, nameLine: 1.08, ampScale: 0.84,
    taglineMax: 34, taglineMin: 23,
    photo: 274, ringGap: 10, ringW: 4.5, photoExtra: 12,
    ornamentH: 46, dividerH: 22,
    headNum: 108, headWord: 31,
    tileW: 136, tileH: 100, tileGap: 18, tileR: 20, tileNum: 46, tileLabel: 16,
    labelSize: 15, dateSize: 33, venueSize: 24,
    endH: 24, maxGap: 42,
  },
  story: {
    padX: 104, padTop: 168, padBottom: 228,
    eyebrow: 27, eyebrowTrack: 8.4,
    nameMax: 136, nameMin: 64, nameLine: 1.12, ampScale: 0.84,
    taglineMax: 48, taglineMin: 30,
    photo: 436, ringGap: 14, ringW: 6, photoExtra: 16,
    ornamentH: 78, dividerH: 34,
    headNum: 160, headWord: 45,
    tileW: 176, tileH: 148, tileGap: 26, tileR: 28, tileNum: 68, tileLabel: 22,
    labelSize: 20, dateSize: 47, venueSize: 33,
    endH: 38, maxGap: 100,
  },
};

function adireBandHeight(id: CountdownFormatId): number {
  return id === "story" ? 132 : id === "portrait" ? 104 : 82;
}

function motifInsets(design: CountdownDesign, id: CountdownFormatId): { top: number; bottom: number } {
  if (design.motif === "adire") {
    const band = adireBandHeight(id);
    return { top: band + 18, bottom: band + 18 };
  }
  if (design.motif === "waves") {
    const bottom = id === "portrait" ? 132 : id === "square" ? 112 : 120;
    return { top: 0, bottom };
  }
  if (design.motif === "sunburst" && design.templateSlug === "mirage") {
    return { top: 0, bottom: id === "square" ? 96 : 104 };
  }
  return { top: 0, bottom: 0 };
}

function medallionExtra(motif: CountdownMotif): number {
  switch (motif) {
    case "laurel":
      return 54;
    case "celestial":
      return 34;
    case "royal":
      return 22;
    case "festive":
      return 22;
    case "arch":
      return 16;
    default:
      return 14;
  }
}

function scaleMetrics(base: Metrics, f: number, motif: CountdownMotif): Metrics {
  const s = (v: number) => v * f;
  return {
    ...base,
    padTop: s(base.padTop),
    padBottom: s(base.padBottom),
    eyebrow: s(base.eyebrow),
    eyebrowTrack: s(base.eyebrowTrack),
    nameMax: s(base.nameMax),
    nameMin: s(base.nameMin),
    taglineMax: s(base.taglineMax),
    taglineMin: s(base.taglineMin),
    photo: s(base.photo),
    ringGap: s(base.ringGap),
    ringW: s(base.ringW),
    photoExtra: medallionExtra(motif) * f,
    ornamentH: s(base.ornamentH),
    dividerH: s(base.dividerH),
    headNum: s(base.headNum),
    headWord: s(base.headWord),
    tileH: s(base.tileH),
    tileR: s(base.tileR),
    tileNum: s(base.tileNum),
    tileLabel: s(base.tileLabel),
    labelSize: s(base.labelSize),
    dateSize: s(base.dateSize),
    venueSize: s(base.venueSize),
    endH: s(base.endH),
  };
}

// ---------------------------------------------------------------------------
// Text layout
// ---------------------------------------------------------------------------

type NamesLayout =
  | { kind: "single"; text: string; size: number; height: number }
  | { kind: "wrapped"; lines: string[]; size: number; lineH: number; height: number }
  | {
      kind: "pair";
      primary: string;
      secondary: string;
      size: number;
      ampSize: number;
      gap: number;
      wPrimary: number;
      wAmp: number;
      wSecondary: number;
      totalW: number;
      height: number;
    }
  | { kind: "stack"; primary: string; secondary: string; size: number; ampSize: number; lineH: number; ampH: number; height: number };

function layoutNames(ctx: CanvasRenderingContext2D, design: CountdownDesign, m: Metrics, fonts: CountdownFontStacks, maxWidth: number): NamesLayout {
  const { primary, secondary } = design.names;
  const display = fonts.display;

  if (secondary) {
    for (let size = m.nameMax; size >= m.nameMin; size -= 1) {
      setFont(ctx, 400, size, display);
      const wPrimary = ctx.measureText(primary).width;
      const wSecondary = ctx.measureText(secondary).width;
      const ampSize = size * m.ampScale;
      setFont(ctx, 400, ampSize, fonts.script);
      const wAmp = ctx.measureText("&").width;
      const gap = size * 0.2;
      const totalW = wPrimary + gap + wAmp + gap + wSecondary;
      if (totalW <= maxWidth) {
        return { kind: "pair", primary, secondary, size, ampSize, gap, wPrimary, wAmp, wSecondary, totalW, height: size * m.nameLine };
      }
    }
    const minSize = Math.max(30, m.nameMin * 0.62);
    let size = m.nameMax;
    for (; size >= minSize; size -= 1) {
      setFont(ctx, 400, size, display);
      if (ctx.measureText(primary).width <= maxWidth && ctx.measureText(secondary).width <= maxWidth) break;
    }
    size = Math.max(size, minSize);
    setFont(ctx, 400, size, display);
    const p = ellipsizeToWidth(ctx, primary, maxWidth);
    const s = ellipsizeToWidth(ctx, secondary, maxWidth);
    const lineH = size * m.nameLine;
    const ampSize = size * m.ampScale;
    const ampH = ampSize * 0.95;
    return { kind: "stack", primary: p, secondary: s, size, ampSize, lineH, ampH, height: lineH + ampH + lineH };
  }

  for (let size = m.nameMax; size >= m.nameMin; size -= 1) {
    setFont(ctx, 400, size, display);
    if (ctx.measureText(primary).width <= maxWidth) {
      return { kind: "single", text: primary, size, height: size * m.nameLine };
    }
  }
  const wrapped = layoutWrapped(ctx, primary, {
    maxWidth,
    maxLines: 2,
    maxSize: m.nameMax * 0.82,
    minSize: Math.max(28, m.nameMin * 0.7),
    weight: 400,
    family: display,
    lineFactor: m.nameLine,
  });
  return { kind: "wrapped", lines: wrapped.lines, size: wrapped.size, lineH: wrapped.lineH, height: wrapped.height };
}

type HeadlineLayout =
  | {
      kind: "counting";
      number: string;
      words: string;
      numSize: number;
      wordSize: number;
      wordTrack: number;
      gap: number;
      width: number;
      height: number;
    }
  | { kind: "begun"; lines: string[]; size: number; lineH: number; height: number };

function layoutHeadline(ctx: CanvasRenderingContext2D, view: CountdownView, m: Metrics, fonts: CountdownFontStacks, maxWidth: number): HeadlineLayout {
  if (view.kind === "begun") {
    const wrapped = layoutWrapped(ctx, "THE CELEBRATION HAS BEGUN", {
      maxWidth,
      maxLines: 2,
      maxSize: m.headNum * 0.5,
      minSize: m.headNum * 0.26,
      weight: 400,
      family: fonts.display,
      lineFactor: 1.18,
    });
    return { kind: "begun", lines: wrapped.lines, size: wrapped.size, lineH: wrapped.lineH, height: wrapped.height };
  }
  const number = String(view.number);
  const words = `${view.unit} TO GO`;
  let numSize = m.headNum;
  let wordSize = m.headWord;
  const measure = () => {
    setFont(ctx, 400, numSize, fonts.display);
    const wn = ctx.measureText(number).width;
    setFont(ctx, 700, wordSize, fonts.body);
    const track = wordSize * 0.18;
    const ww = trackedWidth(ctx, words, track);
    return { wn, ww, gap: wordSize * 0.52, track };
  };
  let parts = measure();
  let width = parts.wn + parts.gap + parts.ww;
  if (width > maxWidth) {
    const factor = maxWidth / width;
    numSize *= factor;
    wordSize *= factor;
    parts = measure();
    width = parts.wn + parts.gap + parts.ww;
  }
  const height = Math.max(numSize * 1.02, wordSize * 1.2);
  return { kind: "counting", number, words, numSize, wordSize, wordTrack: parts.track, gap: parts.gap, width, height };
}

type DetailsRow = {
  label: string;
  labelY: number;
  lines: string[];
  size: number;
  lineH: number;
  firstLineY: number;
  weight: number;
  family: "display" | "body";
  alpha: number;
};

type DetailsLayout = { h: number; rows: DetailsRow[] };

function layoutDetails(
  ctx: CanvasRenderingContext2D,
  design: CountdownDesign,
  m: Metrics,
  fonts: CountdownFontStacks,
  maxWidth: number,
): DetailsLayout {
  const labelH = m.labelSize * 1.15;
  const labelGap = m.labelSize * 0.42;
  const rowGap = m.labelSize * 0.95;
  const rows: DetailsRow[] = [];
  let h = 0;

  const pushRow = (opts: {
    label: string;
    text: string;
    maxSize: number;
    minSize: number;
    weight: number;
    family: "display" | "body";
    alpha: number;
    wrap: boolean;
  }) => {
    const text = opts.text.trim();
    if (!text) return;
    if (h > 0) h += rowGap;
    const labelY = h + labelH / 2;
    h += labelH + labelGap;
    let lines: string[];
    let size: number;
    let lineH: number;
    if (opts.wrap) {
      const wrapped = layoutWrapped(ctx, text, {
        maxWidth,
        maxLines: 2,
        maxSize: opts.maxSize,
        minSize: opts.minSize,
        weight: opts.weight,
        family: fonts[opts.family],
        lineFactor: 1.34,
      });
      lines = wrapped.lines;
      size = wrapped.size;
      lineH = wrapped.lineH;
    } else {
      size = opts.maxSize;
      setFont(ctx, opts.weight, size, fonts[opts.family]);
      const measured = ctx.measureText(text).width;
      if (measured > maxWidth) size *= Math.max(0.6, maxWidth / measured);
      setFont(ctx, opts.weight, size, fonts[opts.family]);
      lines = [measured > maxWidth ? ellipsizeToWidth(ctx, text, maxWidth) : text];
      lineH = size * 1.2;
    }
    const firstLineY = h + lineH / 2;
    h += lineH * lines.length;
    rows.push({
      label: opts.label,
      labelY,
      lines,
      size,
      lineH,
      firstLineY,
      weight: opts.weight,
      family: opts.family,
      alpha: opts.alpha,
    });
  };

  pushRow({ label: "DATE", text: design.dateText, maxSize: m.dateSize, minSize: Math.max(18, m.dateSize * 0.6), weight: 400, family: "display", alpha: 1, wrap: false });
  pushRow({ label: "TIME", text: design.timeText, maxSize: m.dateSize * 0.72, minSize: Math.max(16, m.dateSize * 0.5), weight: 500, family: "display", alpha: 0.92, wrap: false });
  pushRow({ label: "VENUE", text: design.venue, maxSize: m.venueSize, minSize: Math.max(18, m.venueSize * 0.72), weight: 500, family: "body", alpha: 0.86, wrap: true });

  return { h, rows };
}

type BlockId = "top" | "eyebrow" | "names" | "tagline" | "divider" | "photo" | "event" | "headline" | "tiles" | "details" | "end";

type CountdownLayout = {
  W: number;
  H: number;
  cx: number;
  padX: number;
  m: Metrics;
  scale: number;
  blocks: { id: BlockId; y: number; h: number }[];
  names: NamesLayout;
  eyebrow: { text: string; size: number; tracking: number } | null;
  tagline: WrappedText | null;
  eventTitle: WrappedText | null;
  headline: HeadlineLayout;
  tiles: CountdownTile[] | null;
  tilesW: number;
  details: DetailsLayout;
  photo: { cx: number; cy: number; r: number; ringGap: number; ringW: number; extra: number };
};

function computeLayout(
  ctx: CanvasRenderingContext2D,
  design: CountdownDesign,
  format: CountdownFormat,
  view: CountdownView,
  fonts: CountdownFontStacks,
): CountdownLayout {
  const id = format.id;
  const base = BASE_METRICS[id];
  const insets = motifInsets(design, id);
  const W = format.width;
  const H = format.height;
  const cx = W / 2;
  const maxW = W - base.padX * 2;

  type Draft = {
    m: Metrics;
    items: { id: BlockId; h: number }[];
    totalH: number;
    names: NamesLayout;
    eyebrow: { text: string; size: number; tracking: number } | null;
    tagline: WrappedText | null;
    eventTitle: WrappedText | null;
    headline: HeadlineLayout;
    tiles: CountdownTile[] | null;
    tilesW: number;
    details: DetailsLayout;
  };

  const build = (f: number): Draft => {
    const m = scaleMetrics(base, f, design.motif);
    const items: { id: BlockId; h: number }[] = [];
    items.push({ id: "top", h: m.ornamentH });

    let eyebrow: Draft["eyebrow"] = null;
    if (design.eyebrow) {
      const text = design.eyebrow.toUpperCase();
      let size = m.eyebrow;
      let tracking = m.eyebrowTrack;
      setFont(ctx, 700, size, fonts.body);
      let width = trackedWidth(ctx, text, tracking);
      if (width > maxW) {
        const k = maxW / width;
        size *= k;
        tracking *= k;
        setFont(ctx, 700, size, fonts.body);
        width = trackedWidth(ctx, text, tracking);
      }
      eyebrow = { text, size, tracking };
      items.push({ id: "eyebrow", h: size * 1.3 });
    }

    const names = layoutNames(ctx, design, m, fonts, maxW);
    items.push({ id: "names", h: names.height });

    let tagline: WrappedText | null = null;
    if (design.tagline) {
      tagline = layoutWrapped(ctx, design.tagline, {
        maxWidth: maxW * 0.94,
        maxLines: 2,
        maxSize: m.taglineMax,
        minSize: m.taglineMin,
        weight: 400,
        family: fonts.script,
        lineFactor: 1.3,
      });
      items.push({ id: "tagline", h: tagline.height });
    }

    items.push({ id: "divider", h: m.dividerH });
    items.push({ id: "photo", h: m.photo + 2 * (m.ringGap + m.ringW + m.photoExtra) });

    let eventTitle: WrappedText | null = null;
    if (design.eventName) {
      eventTitle = layoutWrapped(ctx, design.eventName, {
        maxWidth: maxW * 0.9,
        maxLines: 2,
        maxSize: m.taglineMax * 1.08,
        minSize: Math.max(20, m.taglineMin * 0.84),
        weight: 400,
        family: fonts.display,
        lineFactor: 1.16,
      });
      items.push({ id: "event", h: eventTitle.height });
    }

    const headline = layoutHeadline(ctx, view, m, fonts, maxW);
    items.push({ id: "headline", h: headline.height });

    let tiles: CountdownTile[] | null = null;
    let tilesW = 0;
    if (view.kind === "counting") {
      tiles = view.tiles;
      tilesW = tiles.length * m.tileW + (tiles.length - 1) * m.tileGap;
      // Reserve room under the tiles for their drop shadow so the details block never crowds them.
      items.push({ id: "tiles", h: m.tileH + m.tileH * 0.14 });
    }

    const details = layoutDetails(ctx, design, m, fonts, maxW * 0.94);
    items.push({ id: "details", h: details.h });
    items.push({ id: "end", h: m.endH });
    const totalH = items.reduce((sum, it) => sum + it.h, 0);
    return { m, items, totalH, names, eyebrow, tagline, eventTitle, headline, tiles, tilesW, details };
  };

  const padTop = base.padTop + insets.top;
  const padBottom = base.padBottom + insets.bottom;
  const avail = H - padTop - padBottom;

  let scale = 1;
  let draft = build(1);
  if (draft.totalH > avail) {
    // Shrink to fit while keeping a minimum gap between blocks, so dense content never stacks flush.
    const gapFloor = (f: number) => base.maxGap * 0.32 * Math.max(f, 0.72);
    const fits = (f: number) => {
      const d = build(f);
      return d.totalH + (d.items.length - 1) * gapFloor(f) <= avail;
    };
    let lo = 0.56;
    let hi = 1;
    if (fits(lo)) {
      for (let i = 0; i < 14; i += 1) {
        const mid = (lo + hi) / 2;
        if (fits(mid)) lo = mid;
        else hi = mid;
      }
    }
    scale = lo;
    draft = build(scale);
  }

  const count = draft.items.length;
  const leftover = Math.max(0, avail - draft.totalH);
  const gap = count > 1 ? Math.min(leftover / (count - 1), base.maxGap * Math.max(scale, 0.72)) : 0;
  const used = draft.totalH + gap * (count - 1);
  let y = padTop + Math.max(0, (avail - used) / 2);
  const blocks: CountdownLayout["blocks"] = [];
  for (const item of draft.items) {
    blocks.push({ id: item.id, y, h: item.h });
    y += item.h + gap;
  }
  const photoBlock = blocks.find((b) => b.id === "photo");
  const photoY = photoBlock ? photoBlock.y + photoBlock.h / 2 : H * 0.5;
  const m = draft.m;
  return {
    W,
    H,
    cx,
    padX: base.padX,
    m,
    scale,
    blocks,
    names: draft.names,
    eyebrow: draft.eyebrow,
    tagline: draft.tagline,
    eventTitle: draft.eventTitle,
    headline: draft.headline,
    tiles: draft.tiles,
    tilesW: draft.tilesW,
    details: draft.details,
    photo: { cx, cy: photoY, r: m.photo / 2, ringGap: m.ringGap, ringW: m.ringW, extra: m.photoExtra },
  };
}

// ---------------------------------------------------------------------------
// Scene + backdrop
// ---------------------------------------------------------------------------

type Scene = {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  cx: number;
  design: CountdownDesign;
  format: CountdownFormat;
  view: CountdownView;
  fonts: CountdownFontStacks;
  layout: CountdownLayout;
  pal: Palette;
  rng: () => number;
  photo: CanvasImageSource | null;
};

function U(scene: Scene): number {
  return scene.W / 1080;
}

function paintBackdrop(scene: Scene) {
  const { ctx, W, H, pal, design } = scene;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, css(mix(pal.bg, pal.surface, design.dark ? 0.3 : 0.45)));
  grad.addColorStop(0.55, css(pal.bg));
  grad.addColorStop(1, css(mix(pal.bg, pal.surface, design.dark ? 0.14 : 0.2)));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  if (scene.design.dark) {
    glow(ctx, W * 0.5, H * 0.26, W * 0.86, pal.accent, 0.13);
    glow(ctx, W * 0.06, H * 0.92, W * 0.62, pal.accent, 0.07);
    glow(ctx, W * 0.95, H * 0.06, W * 0.5, pal.soft, 0.4);
  } else {
    glow(ctx, W * 0.5, H * 0.2, W * 0.84, pal.soft, 0.55);
    glow(ctx, W * 0.97, H * 0.86, W * 0.62, pal.soft, 0.4);
    glow(ctx, W * 0.03, H * 0.05, W * 0.5, pal.accent, 0.05);
  }
}

function paintVignette(scene: Scene, strength = 0.42) {
  if (!scene.design.dark) return;
  const { ctx, W, H } = scene;
  const v = ctx.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.3, W / 2, H * 0.5, Math.hypot(W, H) * 0.62);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

function adireBand(ctx: CanvasRenderingContext2D, W: number, yTop: number, bandH: number, pal: Palette, accentDark: Rgba) {
  const u = W / 1080;
  const lineH = bandH * 0.075;
  // top solid bar
  ctx.fillStyle = css(pal.accent, 0.95);
  ctx.fillRect(0, yTop, W, lineH);
  // saw-tooth row
  const zigTop = yTop + lineH + bandH * 0.03;
  const zigH = bandH * 0.3;
  const step = 58 * u;
  ctx.fillStyle = css(pal.soft, 0.9);
  ctx.fillRect(0, zigTop, W, zigH);
  for (let i = 0; i * step < W + step; i++) {
    const x = i * step;
    ctx.beginPath();
    ctx.moveTo(x, zigTop + zigH);
    ctx.lineTo(x + step / 2, zigTop);
    ctx.lineTo(x + step, zigTop + zigH);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? css(pal.accent, 0.95) : css(accentDark, 0.9);
    ctx.fill();
  }
  // diamond row
  const midY = zigTop + zigH + bandH * 0.025 + bandH * 0.23;
  const dStep = 72 * u;
  const dR = bandH * 0.2;
  const lw = Math.max(1.5, 2.8 * u);
  for (let i = 0; i * dStep < W + dStep; i++) {
    const x = i * dStep + dStep / 2;
    glyphDiamond(ctx, x, midY, dR, dR, pal.accent, 0.95, true, lw);
    glyphDiamond(ctx, x, midY, dR * 0.36, dR * 0.36, i % 2 === 0 ? pal.accent : accentDark, 0.95);
    if (i * dStep + dStep < W + dStep) {
      ctx.beginPath();
      ctx.arc(x + dStep / 2, midY, dR * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = css(pal.accent, 0.7);
      ctx.fill();
    }
  }
  // bottom solid bar
  ctx.fillStyle = css(pal.accent, 0.95);
  ctx.fillRect(0, yTop + bandH - lineH, W, lineH);
}

// ---------------------------------------------------------------------------
// Motif background painting (behind content)
// ---------------------------------------------------------------------------

function paintMotif(scene: Scene) {
  const { ctx, W, H, cx, pal, design, layout } = scene;
  const u = U(scene);
  const slug = design.templateSlug;
  const rng = scene.rng;
  const photo = layout.photo;

  switch (design.motif) {
    case "gold_frame": {
      paintVignette(scene, 0.4);
      for (let i = 0; i < 16; i++) {
        const x = rng() * W;
        const y = rng() * H;
        const rr = (3 + rng() * 5) * u;
        const a = (design.dark ? 0.26 : 0.2) * (0.5 + rng() * 0.5);
        glow(ctx, x, y, rr * 5, pal.accent, a);
        ctx.beginPath();
        ctx.arc(x, y, rr * 0.55, 0, Math.PI * 2);
        ctx.fillStyle = css(mix(pal.accent, WHITE, 0.55), a);
        ctx.fill();
      }
      for (let i = 0; i < 7; i++) {
        const x = rng() * W;
        const y = (0.07 + rng() * 0.86) * H;
        glyphSparkle(ctx, x, y, (7 + rng() * 9) * u, pal.accent, 0.26 + rng() * 0.3);
      }
      const i1 = 38 * u;
      const i2 = 54 * u;
      ctx.strokeStyle = css(pal.accent, 0.82);
      ctx.lineWidth = Math.max(1.5, 2.2 * u);
      ctx.strokeRect(i1, i1, W - i1 * 2, H - i1 * 2);
      ctx.strokeStyle = css(pal.accent, 0.42);
      ctx.lineWidth = Math.max(1, 1.2 * u);
      ctx.strokeRect(i2, i2, W - i2 * 2, H - i2 * 2);
      const s = 44 * u;
      cornerFlourish(ctx, i2, i2, 1, 1, s, pal.accent, 0.85);
      cornerFlourish(ctx, W - i2, i2, -1, 1, s, pal.accent, 0.85);
      cornerFlourish(ctx, i2, H - i2, 1, -1, s, pal.accent, 0.85);
      cornerFlourish(ctx, W - i2, H - i2, -1, -1, s, pal.accent, 0.85);
      break;
    }

    case "royal": {
      paintVignette(scene, 0.45);
      const r = 150 * u;
      cornerFan(ctx, 20 * u, 20 * u, 1, 1, r, 8, pal.accent, 0.22);
      cornerFan(ctx, W - 20 * u, 20 * u, -1, 1, r, 8, pal.accent, 0.22);
      cornerFan(ctx, 20 * u, H - 20 * u, 1, -1, r, 8, pal.accent, 0.22);
      cornerFan(ctx, W - 20 * u, H - 20 * u, -1, -1, r, 8, pal.accent, 0.22);
      for (let i = 0; i < 8; i++) {
        glyphSparkle(ctx, rng() * W, (0.08 + rng() * 0.84) * H, (6 + rng() * 8) * u, pal.accent, 0.24 + rng() * 0.26);
      }
      const i1 = 32 * u;
      const i2 = 46 * u;
      ctx.strokeStyle = css(pal.accent, 0.9);
      ctx.lineWidth = Math.max(2, 3 * u);
      ctx.strokeRect(i1, i1, W - i1 * 2, H - i1 * 2);
      ctx.strokeStyle = css(pal.accent, 0.55);
      ctx.lineWidth = Math.max(1, 1.2 * u);
      ctx.strokeRect(i2, i2, W - i2 * 2, H - i2 * 2);
      for (const [x, y] of [
        [i2, i2],
        [W - i2, i2],
        [i2, H - i2],
        [W - i2, H - i2],
      ]) {
        glyphDiamond(ctx, x, y, 7 * u, 7 * u, pal.accent, 0.95);
      }
      break;
    }

    case "noir": {
      paintVignette(scene, 0.55);
      for (let i = 0; i < 56; i++) {
        const x = rng() * W;
        const y = rng() * H;
        const rr = (0.8 + rng() * 1.9) * u;
        ctx.beginPath();
        ctx.arc(x, y, rr, 0, Math.PI * 2);
        ctx.fillStyle = css(mix(pal.accent, WHITE, 0.4), 0.18 + rng() * 0.6);
        ctx.fill();
      }
      for (let i = 0; i < 7; i++) {
        glyphSparkle(ctx, rng() * W, (0.06 + rng() * 0.86) * H, (5 + rng() * 7) * u, pal.accent, 0.28 + rng() * 0.34);
      }
      glow(ctx, photo.cx, photo.cy, W * 0.52, pal.accent, 0.1);
      const i1 = 42 * u;
      const i2 = 56 * u;
      ctx.strokeStyle = css(pal.accent, 0.78);
      ctx.lineWidth = Math.max(1.5, 2 * u);
      ctx.strokeRect(i1, i1, W - i1 * 2, H - i1 * 2);
      ctx.strokeStyle = css(pal.accent, 0.34);
      ctx.lineWidth = Math.max(1, 1.2 * u);
      ctx.strokeRect(i2, i2, W - i2 * 2, H - i2 * 2);
      const len = 48 * u;
      decoCorner(ctx, i2, i2, 1, 1, len, pal.accent, 0.85, Math.max(1.5, 2 * u));
      decoCorner(ctx, W - i2, i2, -1, 1, len, pal.accent, 0.85, Math.max(1.5, 2 * u));
      decoCorner(ctx, i2, H - i2, 1, -1, len, pal.accent, 0.85, Math.max(1.5, 2 * u));
      decoCorner(ctx, W - i2, H - i2, -1, -1, len, pal.accent, 0.85, Math.max(1.5, 2 * u));
      break;
    }

    case "floral": {
      const blossom = ["rosalie", "marigold", "terra", "hanami", "reverie", "evermore", "blossom"].includes(slug);
      const leafLen = (scene.format.id === "story" ? 70 : scene.format.id === "portrait" ? 60 : 46) * u;
      const leafCount = scene.format.id === "square" ? 6 : 8;
      const sprigAlpha = slug === "remembrance" ? 0.7 : 1;
      drawSprig(ctx, { x: 18 * u, y: 42 * u }, { x: 82 * u, y: H * 0.16 }, { x: 44 * u, y: H * 0.34 }, { leafLen, leaves: leafCount, color: pal.accent, soft: pal.soft, alpha: sprigAlpha, blossom: blossom, flip: false });
      drawSprig(ctx, { x: W - 18 * u, y: 42 * u }, { x: W - 82 * u, y: H * 0.16 }, { x: W - 44 * u, y: H * 0.34 }, { leafLen, leaves: leafCount, color: pal.accent, soft: pal.soft, alpha: sprigAlpha, blossom: blossom, flip: true });
      drawSprig(ctx, { x: 18 * u, y: H - 42 * u }, { x: 88 * u, y: H * 0.88 }, { x: 48 * u, y: H * 0.73 }, { leafLen: leafLen * 0.94, leaves: leafCount, color: pal.accent, soft: pal.soft, alpha: sprigAlpha, blossom: blossom, flip: true });
      drawSprig(ctx, { x: W - 18 * u, y: H - 42 * u }, { x: W - 88 * u, y: H * 0.88 }, { x: W - 48 * u, y: H * 0.73 }, { leafLen: leafLen * 0.94, leaves: leafCount, color: pal.accent, soft: pal.soft, alpha: sprigAlpha, blossom: blossom, flip: false });
      glow(ctx, 0, 0, 340 * u, pal.soft, design.dark ? 0.35 : 0.5);
      glow(ctx, W, H, 380 * u, pal.soft, design.dark ? 0.35 : 0.5);
      // drifting petals near the edges
      const petals = slug === "paperbark" ? 5 : 9;
      for (let i = 0; i < petals; i++) {
        const leftSide = i % 2 === 0;
        const x = leftSide ? (24 + rng() * 130) * u : W - (24 + rng() * 130) * u;
        const y = (0.1 + rng() * 0.82) * H;
        const r = (7 + rng() * 7) * u;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rng() * Math.PI * 2);
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * 0.52, 0, 0, Math.PI * 2);
        ctx.fillStyle = css(i % 3 === 0 ? pal.soft : pal.accent, i % 2 === 0 ? 0.5 : 0.34);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case "adire": {
      const band = adireBandHeight(scene.format.id);
      const accentDark = mix(pal.accent, pal.ink, 0.42);
      adireBand(ctx, W, 40 * u, band, pal, accentDark);
      adireBand(ctx, W, H - 40 * u - band, band, pal, accentDark);
      // vertical dot columns on the edges
      const topGap = 40 * u + band + 26 * u;
      const bottomGap = H - 40 * u - band - 26 * u;
      for (let y = topGap; y <= bottomGap; y += 36 * u) {
        for (const x of [28 * u, W - 28 * u]) {
          ctx.beginPath();
          ctx.arc(x, y, 3.2 * u, 0, Math.PI * 2);
          ctx.fillStyle = css(pal.accent, 0.5);
          ctx.fill();
        }
      }
      glow(ctx, cx, photo.cy, W * 0.46, pal.soft, design.dark ? 0.4 : 0.3);
      break;
    }

    case "celestial": {
      if (design.dark) {
        paintVignette(scene, 0.42);
        glow(ctx, W * 0.16, H * 0.2, W * 0.55, pal.soft, 0.5);
        glow(ctx, W * 0.88, H * 0.76, W * 0.5, pal.accent, 0.1);
        for (let i = 0; i < 74; i++) {
          const x = rng() * W;
          const y = rng() * H;
          const rr = (0.9 + rng() * 2.2) * u;
          ctx.beginPath();
          ctx.arc(x, y, rr, 0, Math.PI * 2);
          ctx.fillStyle = css(mix(pal.accent, WHITE, 0.55), 0.2 + rng() * 0.7);
          ctx.fill();
        }
        // constellation in the upper corners
        for (const side of [0, 1]) {
          const pts: Point[] = [];
          for (let i = 0; i < 6; i++) {
            const x = side === 0 ? (70 + rng() * 230) * u : W - (70 + rng() * 230) * u;
            const y = (100 + rng() * 250) * u;
            pts.push({ x, y });
          }
          ctx.strokeStyle = css(pal.accent, 0.32);
          ctx.lineWidth = Math.max(1, 1.4 * u);
          ctx.beginPath();
          pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
          ctx.stroke();
          for (const p of pts) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 3.4 * u, 0, Math.PI * 2);
            ctx.fillStyle = css(pal.accent, 0.85);
            ctx.fill();
            glow(ctx, p.x, p.y, 18 * u, pal.accent, 0.35);
          }
        }
        for (let i = 0; i < 8; i++) {
          glyphSparkle(ctx, rng() * W, (0.07 + rng() * 0.86) * H, (5 + rng() * 8) * u, mix(pal.accent, WHITE, 0.3), 0.35 + rng() * 0.35);
        }
      } else {
        glow(ctx, W * 0.85, H * 0.1, W * 0.55, pal.soft, 0.55);
        glow(ctx, W * 0.1, H * 0.86, W * 0.5, pal.soft, 0.45);
        for (let i = 0; i < 30; i++) {
          const x = rng() * W;
          const y = rng() * H;
          if (i % 3 === 0) glyphSparkle(ctx, x, y, (5 + rng() * 6) * u, pal.accent, 0.25 + rng() * 0.3);
          else {
            ctx.beginPath();
            ctx.arc(x, y, (1.2 + rng() * 2) * u, 0, Math.PI * 2);
            ctx.fillStyle = css(i % 2 === 0 ? pal.accent : pal.soft, 0.34 + rng() * 0.3);
            ctx.fill();
          }
        }
      }
      // crescent moon in the top corner
      const mx = W - 132 * u;
      const my = 132 * u;
      const mr = 34 * u;
      drawCrescent(ctx, mx, my, mr, mix(pal.accent, WHITE, design.dark ? 0.2 : 0.05), -0.55, design.dark ? 0.95 : 0.6);
      glyphSparkle(ctx, mx - mr * 1.2, my + mr * 0.75, 7 * u, pal.accent, 0.7);
      glyphSparkle(ctx, mx + mr * 0.3, my - mr * 1.4, 5 * u, pal.accent, 0.5);
      break;
    }

    case "deco": {
      paintVignette(scene, 0.4);
      const r = 170 * u;
      cornerFan(ctx, 22 * u, 22 * u, 1, 1, r, 8, pal.accent, 0.22);
      cornerFan(ctx, W - 22 * u, 22 * u, -1, 1, r, 8, pal.accent, 0.22);
      cornerFan(ctx, 22 * u, H - 22 * u, 1, -1, r, 8, pal.accent, 0.22);
      cornerFan(ctx, W - 22 * u, H - 22 * u, -1, -1, r, 8, pal.accent, 0.22);
      // chevron bands top and bottom
      for (const baseY of [54 * u, H - 54 * u]) {
        for (let line = 0; line < 2; line++) {
          const yy = baseY + (baseY < H / 2 ? line * 11 * u : -line * 11 * u);
          ctx.strokeStyle = css(pal.accent, line === 0 ? 0.7 : 0.35);
          ctx.lineWidth = Math.max(1.2, (line === 0 ? 2.2 : 1.4) * u);
          ctx.beginPath();
          const step = 34 * u;
          const lo = 62 * u;
          const hi = W - 62 * u;
          const amp = 8 * u;
          let up = true;
          ctx.moveTo(lo, yy);
          for (let x = lo; x <= hi + 1; x += step) {
            ctx.lineTo(Math.min(x + step / 2, hi), yy + (up ? -amp : amp));
            ctx.lineTo(Math.min(x + step, hi), yy);
            up = !up;
          }
          ctx.stroke();
        }
      }
      // sunrise arcs above the medallion
      const outerR = photo.r + photo.ringGap + photo.ringW + photo.extra;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.arc(photo.cx, photo.cy, outerR + (22 + k * 16) * u, Math.PI * 1.08, Math.PI * 1.92);
        ctx.strokeStyle = css(pal.accent, 0.32 - k * 0.07);
        ctx.lineWidth = Math.max(1, (2 - k * 0.35) * u);
        ctx.stroke();
      }
      for (let k = 0; k < 9; k++) {
        const a = Math.PI * (1.12 + (k / 8) * 0.76);
        const r0 = outerR + 66 * u;
        const r1 = outerR + (82 + (k % 2) * 8) * u;
        ctx.beginPath();
        ctx.moveTo(photo.cx + Math.cos(a) * r0, photo.cy + Math.sin(a) * r0 * 1.02);
        ctx.lineTo(photo.cx + Math.cos(a) * r1, photo.cy + Math.sin(a) * r1);
        ctx.strokeStyle = css(pal.accent, 0.42);
        ctx.lineWidth = Math.max(1, 1.8 * u);
        ctx.stroke();
      }
      const i1 = 28 * u;
      const i2 = 40 * u;
      ctx.strokeStyle = css(pal.accent, 0.85);
      ctx.lineWidth = Math.max(2, 2.6 * u);
      ctx.strokeRect(i1, i1, W - i1 * 2, H - i1 * 2);
      ctx.strokeStyle = css(pal.accent, 0.5);
      ctx.lineWidth = Math.max(1, 1.2 * u);
      ctx.strokeRect(i2, i2, W - i2 * 2, H - i2 * 2);
      for (const [x, y] of [
        [i2, i2],
        [W - i2, i2],
        [i2, H - i2],
        [W - i2, H - i2],
      ]) {
        ctx.fillStyle = css(pal.accent, 0.9);
        ctx.fillRect(x - 4 * u, y - 4 * u, 8 * u, 8 * u);
      }
      break;
    }

    case "sunburst": {
      paintVignette(scene, 0.45);
      const inner = photo.r + photo.ringGap + photo.ringW + 24 * u;
      const outer = Math.hypot(W, H) * 0.75;
      const rays = 36;
      for (let i = 0; i < rays; i++) {
        const a0 = (i / rays) * Math.PI * 2;
        const a1 = ((i + 0.5) / rays) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(photo.cx + Math.cos(a0) * inner, photo.cy + Math.sin(a0) * inner);
        ctx.lineTo(photo.cx + Math.cos(a0) * outer, photo.cy + Math.sin(a0) * outer);
        ctx.lineTo(photo.cx + Math.cos(a1) * outer, photo.cy + Math.sin(a1) * outer);
        ctx.closePath();
        ctx.fillStyle = css(pal.accent, i % 2 === 0 ? (design.dark ? 0.07 : 0.055) : 0.016);
        ctx.fill();
      }
      glow(ctx, photo.cx, photo.cy, W * 0.62, pal.accent, design.dark ? 0.16 : 0.12);
      if (slug === "mirage") {
        // layered dunes below the content
        const contentBottom = lastBlockBottom(layout);
        const amp = 42 * u;
        for (let k = 0; k < 3; k++) {
          const baseY = contentBottom + 26 * u + k * 54 * u + amp;
          ctx.beginPath();
          ctx.moveTo(0, H);
          ctx.lineTo(0, baseY);
          for (let x = 0; x <= W; x += 12) {
            const y = baseY - Math.sin((x / (W * 0.72)) * Math.PI + k * 1.3) * amp * (1 - k * 0.18);
            ctx.lineTo(x, y);
          }
          ctx.lineTo(W, H);
          ctx.closePath();
          ctx.fillStyle = css(mix(pal.accent, pal.bg, 0.52 + k * 0.16), 0.5);
          ctx.fill();
          ctx.strokeStyle = css(pal.accent, 0.32 - k * 0.08);
          ctx.lineWidth = Math.max(1, 1.5 * u);
          ctx.stroke();
        }
      }
      break;
    }

    case "editorial": {
      // soft tinted fields per template family
      const paperFamily = ["atelier", "muse", "legacy", "encore"];
      const ruleFamily = ["lumen", "cascade", "canvas", "abode"];
      if (paperFamily.includes(slug)) {
        ctx.fillStyle = css(pal.soft, design.dark ? 0.5 : 0.55);
        ctx.fillRect(W * 0.74, 0, W * 0.26, H * 0.34);
        ctx.strokeStyle = css(pal.accent, 0.25);
        ctx.lineWidth = Math.max(1.5, 2.2 * u);
        ctx.beginPath();
        ctx.arc(-30 * u, H * 0.86, 220 * u, 0, Math.PI * 2);
        ctx.stroke();
      } else if (ruleFamily.includes(slug)) {
        ctx.strokeStyle = css(pal.accent, 0.22);
        ctx.lineWidth = Math.max(1, 1.6 * u);
        for (const x of [58 * u, W - 58 * u]) {
          ctx.beginPath();
          ctx.moveTo(x, 120 * u);
          ctx.lineTo(x, H - 120 * u);
          ctx.stroke();
        }
        ctx.fillStyle = css(pal.accent, 0.9);
        ctx.fillRect(58 * u, 72 * u, 14 * u, 14 * u);
        ctx.fillRect(W - 72 * u, H - 86 * u, 14 * u, 14 * u);
        ctx.beginPath();
        ctx.arc(W + 26 * u, H * 0.5, 180 * u, 0, Math.PI * 2);
        ctx.fillStyle = css(pal.soft, design.dark ? 0.4 : 0.5);
        ctx.fill();
      } else if (slug === "gazette") {
        // masthead rules
        ctx.fillStyle = css(pal.ink, 0.88);
        ctx.fillRect(70 * u, 62 * u, W - 140 * u, 6 * u);
        ctx.fillStyle = css(pal.ink, 0.6);
        ctx.fillRect(70 * u, 76 * u, W - 140 * u, 1.6 * u);
        ctx.fillStyle = css(pal.ink, 0.6);
        ctx.fillRect(70 * u, H - 78 * u, W - 140 * u, 1.6 * u);
        ctx.fillStyle = css(pal.ink, 0.88);
        ctx.fillRect(70 * u, H - 68 * u, W - 140 * u, 6 * u);
        ctx.fillStyle = css(pal.accent, 0.95);
        ctx.fillRect(70 * u, 46 * u, 18 * u, 18 * u);
      }
      ctx.strokeStyle = css(pal.accent, 0.32);
      ctx.lineWidth = Math.max(1, 1.4 * u);
      ctx.strokeRect(42 * u, 42 * u, W - 84 * u, H - 84 * u);
      break;
    }

    case "modern": {
      paintVignette(scene, 0.4);
      const softA = design.dark ? 0.85 : 0.26;
      // top-right blob
      ctx.beginPath();
      ctx.arc(W * 0.95, H * 0.09, 205 * u, 0, Math.PI * 2);
      ctx.fillStyle = css(pal.soft, softA);
      ctx.fill();
      if (design.dark) glow(ctx, W * 0.95, H * 0.09, 300 * u, pal.accent, 0.14);
      // bottom-left outlined ring
      ctx.beginPath();
      ctx.arc(W * 0.04, H * 0.92, 185 * u, 0, Math.PI * 2);
      ctx.strokeStyle = css(pal.accent, 0.5);
      ctx.lineWidth = 3 * u;
      ctx.stroke();
      // dot grid
      const gridX = 70 * u;
      const gridY = H * 0.19;
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 5; col++) {
          ctx.beginPath();
          ctx.arc(gridX + col * 24 * u, gridY + row * 24 * u, 3.4 * u, 0, Math.PI * 2);
          ctx.fillStyle = css(pal.accent, 0.55);
          ctx.fill();
        }
      }
      // corner diagonal stripe
      ctx.save();
      ctx.translate(96 * u, H * 0.06);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = css(pal.accent, 0.88);
      ctx.fillRect(-95 * u, -8 * u, 190 * u, 16 * u);
      ctx.restore();
      // small accent disc bottom-right
      ctx.beginPath();
      ctx.arc(W - 92 * u, H - 110 * u, 24 * u, 0, Math.PI * 2);
      ctx.fillStyle = css(pal.accent, 0.9);
      ctx.fill();
      // quarter arc top-left
      ctx.beginPath();
      ctx.arc(0, H * 0.34, 130 * u, 0, Math.PI / 2);
      ctx.strokeStyle = css(pal.soft, design.dark ? 0.8 : 0.9);
      ctx.lineWidth = 26 * u;
      ctx.stroke();
      // corner brackets
      const inset = 40 * u;
      const len = 54 * u;
      const lw = Math.max(2.5, 5 * u);
      decoCorner(ctx, inset, inset, 1, 1, len, pal.accent, 0.9, lw);
      decoCorner(ctx, W - inset, inset, -1, 1, len, pal.accent, 0.9, lw);
      decoCorner(ctx, inset, H - inset, 1, -1, len, pal.accent, 0.9, lw);
      decoCorner(ctx, W - inset, H - inset, -1, -1, len, pal.accent, 0.9, lw);
      break;
    }

    case "laurel": {
      glow(ctx, cx, H * 0.48, W * 0.62, pal.soft, design.dark ? 0.35 : 0.5);
      ctx.beginPath();
      ctx.arc(cx, H * 0.5, W * 0.42, 0, Math.PI * 2);
      ctx.strokeStyle = css(pal.accent, 0.12);
      ctx.lineWidth = 2 * u;
      ctx.stroke();
      for (let i = 0; i < 10; i++) {
        glyphSparkle(ctx, rng() * W, (0.07 + rng() * 0.86) * H, (4.5 + rng() * 5) * u, pal.accent, 0.24 + rng() * 0.25);
      }
      const i1 = 40 * u;
      ctx.strokeStyle = css(pal.accent, 0.5);
      ctx.lineWidth = Math.max(1.2, 1.6 * u);
      ctx.strokeRect(i1, i1, W - i1 * 2, H - i1 * 2);
      for (const [x, y] of [
        [i1, i1],
        [W - i1, i1],
        [i1, H - i1],
        [W - i1, H - i1],
      ]) {
        glyphDiamond(ctx, x, y, 6 * u, 6 * u, pal.accent, 0.9);
      }
      break;
    }

    case "arch": {
      paintVignette(scene, 0.4);
      const variant = ["barakah", "noor", "ameen"].includes(slug)
        ? "islamic"
        : slug === "psalm"
          ? "stained"
          : slug === "sanctuary"
            ? "gothic"
            : slug === "sanctum"
              ? "triptych"
              : "warm";
      const archW = W * (variant === "triptych" ? 0.56 : 0.66);
      const left = cx - archW / 2;
      const right = cx + archW / 2;
      const top = 48 * u;
      const bottom = H - 48 * u;
      const springY = top + archW * 0.52;
      const strokeArch = (l: number, r: number, t: number, b: number, sy: number, lw: number, alpha: number) => {
        ctx.strokeStyle = css(pal.accent, alpha);
        ctx.lineWidth = lw;
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(l, b);
        ctx.lineTo(l, sy);
        if (variant === "warm" || variant === "triptych") {
          ctx.arc((l + r) / 2, sy, (r - l) / 2, Math.PI, 0);
        } else {
          const apex = (l + r) / 2;
          ctx.quadraticCurveTo(l, t + (sy - t) * 0.16, apex, t);
          ctx.quadraticCurveTo(r, t + (sy - t) * 0.16, r, sy);
        }
        ctx.lineTo(r, b);
        ctx.stroke();
      };

      if (variant === "triptych") {
        const sideW = W * 0.3;
        const sideTop = H * 0.28;
        for (const sideLeft of [cx - archW / 2 - sideW * 0.55 - 26 * u, cx + archW / 2 + 26 * u - sideW * 0.45]) {
          const sl = sideLeft;
          const sr = sideLeft + sideW;
          const ssy = sideTop + sideW * 0.52;
          ctx.strokeStyle = css(pal.accent, 0.42);
          ctx.lineWidth = Math.max(1.2, 2 * u);
          ctx.beginPath();
          ctx.moveTo(sl, bottom);
          ctx.lineTo(sl, ssy);
          ctx.arc((sl + sr) / 2, ssy, (sr - sl) / 2, Math.PI, 0);
          ctx.lineTo(sr, bottom);
          ctx.stroke();
        }
      }

      if (variant === "stained") {
        // faceted stained-glass wedge inside the main arch
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(left, bottom);
        ctx.lineTo(left, springY);
        ctx.quadraticCurveTo(left, top + (springY - top) * 0.16, cx, top);
        ctx.quadraticCurveTo(right, top + (springY - top) * 0.16, right, springY);
        ctx.lineTo(right, bottom);
        ctx.closePath();
        ctx.clip();
        const midY = H * 0.42;
        const facets: [Point, Point, Point][] = [
          [{ x: cx, y: top }, { x: left, y: top + (springY - top) * 0.4 }, { x: left, y: H * 0.24 }],
          [{ x: cx, y: top }, { x: left, y: H * 0.24 }, { x: W * 0.34, y: midY }],
          [{ x: cx, y: top }, { x: W * 0.34, y: midY }, { x: W * 0.66, y: midY }],
          [{ x: cx, y: top }, { x: W * 0.66, y: midY }, { x: right, y: H * 0.24 }],
          [{ x: cx, y: top }, { x: right, y: H * 0.24 }, { x: right, y: top + (springY - top) * 0.4 }],
          [{ x: left, y: H * 0.24 }, { x: W * 0.34, y: midY }, { x: left, y: H * 0.62 }],
          [{ x: right, y: H * 0.24 }, { x: W * 0.66, y: midY }, { x: right, y: H * 0.62 }],
          [{ x: W * 0.34, y: midY }, { x: W * 0.66, y: midY }, { x: W * 0.5, y: H * 0.62 }],
          [{ x: left, y: H * 0.62 }, { x: W * 0.34, y: midY }, { x: W * 0.5, y: H * 0.62 }],
          [{ x: right, y: H * 0.62 }, { x: W * 0.66, y: midY }, { x: W * 0.5, y: H * 0.62 }],
          [{ x: left, y: H * 0.62 }, { x: W * 0.5, y: H * 0.62 }, { x: left, y: bottom }],
          [{ x: right, y: H * 0.62 }, { x: W * 0.5, y: H * 0.62 }, { x: right, y: bottom }],
          [{ x: left, y: bottom }, { x: W * 0.5, y: H * 0.62 }, { x: right, y: bottom }],
        ];
        facets.forEach((tri, i) => {
          ctx.beginPath();
          ctx.moveTo(tri[0].x, tri[0].y);
          ctx.lineTo(tri[1].x, tri[1].y);
          ctx.lineTo(tri[2].x, tri[2].y);
          ctx.closePath();
          const fill = i % 3 === 0 ? pal.accent : i % 3 === 1 ? pal.soft : mix(pal.accent, pal.soft, 0.5);
          ctx.fillStyle = css(fill, i % 3 === 2 ? 0.16 : 0.12);
          ctx.fill();
          ctx.strokeStyle = css(pal.accent, 0.3);
          ctx.lineWidth = Math.max(1, 1.4 * u);
          ctx.stroke();
        });
        ctx.restore();
      }

      if (variant === "warm") {
        glow(ctx, cx, photo.cy, W * 0.5, pal.accent, design.dark ? 0.2 : 0.14);
      }

      strokeArch(left, right, top, bottom, springY, Math.max(2, 2.6 * u), 0.72);
      const inset = 16 * u;
      strokeArch(left + inset, right - inset, top + inset, bottom - inset, springY, Math.max(1, 1.4 * u), 0.42);

      if (variant === "islamic") {
        glyphStar(ctx, cx, top + 76 * u, 26 * u, 8, pal.accent, 0.85, 0.42, true, Math.max(1.4, 2 * u));
        glyphStar(ctx, cx, top + 76 * u, 13 * u, 8, pal.accent, 0.55, 0.42);
        drawLantern(ctx, left + archW * 0.15, 168 * u, 1.05 * u, pal.accent, 0.9, 52 * u);
        drawLantern(ctx, right - archW * 0.15, 168 * u, 1.05 * u, pal.accent, 0.9, 52 * u);
        if (slug === "ameen") drawLantern(ctx, cx, 96 * u, 0.8 * u, pal.accent, 0.8, 52 * u);
        glow(ctx, left + archW * 0.15, 196 * u, 70 * u, pal.accent, 0.2);
        glow(ctx, right - archW * 0.15, 196 * u, 70 * u, pal.accent, 0.2);
        if (slug === "barakah") {
          glyphStar(ctx, cx, photo.cy, photo.r + photo.ringGap + photo.ringW + 34 * u, 8, pal.accent, 0.32, 0.42, true, Math.max(1.4, 2.2 * u));
        }
      } else if (variant === "gothic") {
        const ry = top + 86 * u;
        const rr = 36 * u;
        ctx.strokeStyle = css(pal.accent, 0.6);
        ctx.lineWidth = Math.max(1.4, 2 * u);
        ctx.beginPath();
        ctx.arc(cx, ry, rr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, ry, rr * 0.36, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * rr * 0.36, ry + Math.sin(a) * rr * 0.36);
          ctx.lineTo(cx + Math.cos(a) * rr, ry + Math.sin(a) * rr);
          ctx.stroke();
        }
      }
      break;
    }

    case "festive": {
      const softA = design.dark ? 0.55 : 0.45;
      glow(ctx, W * 0.02, H * 0.05, 330 * u, pal.soft, softA);
      glow(ctx, W * 0.98, H * 0.95, 350 * u, pal.soft, softA);
      const colors = [pal.accent, pal.soft, mix(pal.accent, pal.ink, 0.25)];
      const sideLimit = scene.layout.m.padX > 0 ? Math.min(scene.layout.padX * 0.84, 96 * u) : 84 * u;
      for (let i = 0; i < 42; i++) {
        const zone = rng();
        let x: number;
        let y: number;
        if (zone < 0.34) {
          x = rng() * W;
          y = (0.025 + rng() * 0.12) * H;
        } else if (zone < 0.68) {
          x = rng() * W;
          y = H * (0.875 + rng() * 0.1);
        } else if (rng() < 0.5) {
          x = (10 + rng() * sideLimit) * u;
          y = (0.12 + rng() * 0.76) * H;
        } else {
          x = W - (10 + rng() * sideLimit) * u;
          y = (0.12 + rng() * 0.76) * H;
        }
        const color = colors[i % colors.length];
        const alpha = 0.55 + rng() * 0.35;
        const size = (5 + rng() * 6) * u;
        const kind = i % 6;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rng() * Math.PI * 2);
        if (kind === 0) {
          ctx.beginPath();
          ctx.arc(0, 0, size, 0, Math.PI * 2);
          ctx.fillStyle = css(color, alpha);
          ctx.fill();
        } else if (kind === 1) {
          roundRectPath(ctx, -size * 1.5, -size * 0.6, size * 3, size * 1.2, size * 0.3);
          ctx.fillStyle = css(color, alpha);
          ctx.fill();
        } else if (kind === 2) {
          ctx.beginPath();
          ctx.moveTo(0, -size * 1.2);
          ctx.lineTo(size * 1.1, size);
          ctx.lineTo(-size * 1.1, size);
          ctx.closePath();
          ctx.fillStyle = css(color, alpha * 0.9);
          ctx.fill();
        } else if (kind === 3) {
          ctx.strokeStyle = css(color, alpha);
          ctx.lineWidth = size * 0.4;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(-size * 1.4, 0);
          ctx.bezierCurveTo(-size * 0.5, -size * 1.4, size * 0.5, size * 1.4, size * 1.4, 0);
          ctx.stroke();
        } else if (kind === 4) {
          sparklePath(ctx, 0, 0, size * 1.25);
          ctx.fillStyle = css(color, alpha);
          ctx.fill();
        } else {
          ctx.beginPath();
          ringArc(ctx, 0, 0, size, 0.2, Math.PI * 1.7);
          ctx.strokeStyle = css(color, alpha);
          ctx.lineWidth = size * 0.36;
          ctx.lineCap = "round";
          ctx.stroke();
        }
        ctx.restore();
      }
      break;
    }

    case "waves": {
      const contentBottom = lastBlockBottom(layout);
      const ampBase = scene.format.id === "story" ? 26 * u : scene.format.id === "portrait" ? 22 * u : 18 * u;
      const baseY0 = contentBottom + 10 * u + ampBase;
      const stepY = Math.max(28 * u, (H - 26 * u - baseY0) / 3);
      const layers = [
        { fill: mix(pal.soft, pal.bg, 0.22), alpha: 0.55, amp: ampBase, wl: 430 * u },
        { fill: mix(pal.accent, pal.bg, 0.62), alpha: 0.5, amp: ampBase * 0.82, wl: 370 * u },
        { fill: mix(pal.accent, pal.bg, 0.4), alpha: 0.45, amp: ampBase * 0.68, wl: 320 * u },
        { fill: mix(pal.accent, pal.bg, 0.16), alpha: 0.5, amp: ampBase * 0.54, wl: 280 * u },
      ];
      layers.forEach((layer, k) => {
        const baseY = baseY0 + k * stepY;
        const phase = k * 1.7 + 0.6;
        const waveY = (x: number) => baseY + Math.sin((x / layer.wl) * Math.PI * 2 + phase) * layer.amp;
        ctx.beginPath();
        ctx.moveTo(0, H);
        ctx.lineTo(0, waveY(0));
        for (let x = 0; x <= W; x += 12) ctx.lineTo(x, waveY(x));
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fillStyle = css(layer.fill, layer.alpha);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, waveY(0));
        for (let x = 12; x <= W; x += 12) ctx.lineTo(x, waveY(x));
        ctx.strokeStyle = css(pal.accent, 0.4);
        ctx.lineWidth = Math.max(1, 1.8 * u);
        ctx.stroke();
      });
      // top wave rules
      for (const [yy, alpha] of [
        [62 * u, 0.45],
        [76 * u, 0.28],
      ] as [number, number][]) {
        ctx.beginPath();
        for (let x = 62 * u; x <= W - 62 * u; x += 12) {
          const y = yy + Math.sin((x / (160 * u)) * Math.PI * 2) * 5 * u;
          if (x === 62 * u) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = css(pal.accent, alpha);
        ctx.lineWidth = Math.max(1.2, 2 * u);
        ctx.stroke();
      }
      break;
    }
  }
}

function ringArc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, start: number, end: number) {
  ctx.arc(x, y, r, start, end);
}

function drawCrescent(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: Rgba, tilt: number, alpha: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2);
  ctx.arc(x + Math.cos(tilt) * r * 0.42, y + Math.sin(tilt) * r * 0.42, r * 0.84, 0, Math.PI * 2, true);
  ctx.clip("evenodd");
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = css(color, alpha);
  ctx.fill();
  ctx.restore();
}

function lastBlockBottom(layout: CountdownLayout): number {
  const last = layout.blocks[layout.blocks.length - 1];
  return last ? last.y + last.h : layout.H * 0.8;
}

// ---------------------------------------------------------------------------
// Medallion accents + photo disc
// ---------------------------------------------------------------------------

function paintMedallionDecor(scene: Scene) {
  const { ctx, pal, design, layout } = scene;
  const { cx, cy, r, ringGap, ringW, extra } = layout.photo;
  const outerR = r + ringGap + ringW + extra;
  const u = U(scene);
  switch (design.motif) {
    case "laurel": {
      laurelWreath(ctx, cx, cy, r + ringGap + ringW + 14 * u, pal.accent, pal.soft, u);
      break;
    }
    case "celestial": {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.32);
      ctx.beginPath();
      ctx.ellipse(0, 0, outerR + 22 * u, outerR * 0.7, 0, 0, Math.PI * 2);
      ctx.strokeStyle = css(pal.accent, design.dark ? 0.42 : 0.5);
      ctx.lineWidth = Math.max(1.2, 1.6 * u);
      ctx.stroke();
      ctx.restore();
      glyphSparkle(ctx, cx + outerR * 0.86, cy - outerR * 0.4, 11 * u, pal.accent, 0.9);
      glyphSparkle(ctx, cx - outerR * 0.95, cy + outerR * 0.3, 7 * u, pal.accent, 0.65);
      break;
    }
    case "royal": {
      // beaded outer ring
      const beadR = outerR + 2 * u;
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * beadR, cy + Math.sin(a) * beadR, 2.6 * u, 0, Math.PI * 2);
        ctx.fillStyle = css(pal.accent, 0.85);
        ctx.fill();
      }
      break;
    }
    case "festive": {
      const dotR = outerR + 12 * u;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.3;
        const x = cx + Math.cos(a) * dotR;
        const y = cy + Math.sin(a) * dotR;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a + Math.PI / 2);
        if (i % 2 === 0) {
          ctx.beginPath();
          ctx.arc(0, 0, 5.5 * u, 0, Math.PI * 2);
          ctx.fillStyle = css(i % 4 === 0 ? pal.accent : pal.soft, 0.9);
          ctx.fill();
        } else {
          roundRectPath(ctx, -8 * u, -3 * u, 16 * u, 6 * u, 3 * u);
          ctx.fillStyle = css(pal.accent, 0.7);
          ctx.fill();
        }
        ctx.restore();
      }
      break;
    }
    case "floral": {
      // two small sprigs hugging the lower sides of the medallion
      const sprigLen = 54 * u;
      drawSprig(
        ctx,
        { x: cx - r - ringGap - ringW - 6 * u, y: cy + r * 0.42 },
        { x: cx - r - sprigLen * 1.7, y: cy + r * 0.95 },
        { x: cx - r * 0.95, y: cy + r + sprigLen * 1.15 },
        { leafLen: sprigLen, leaves: 5, color: pal.accent, soft: pal.soft, alpha: 0.9, blossom: ["rosalie", "reverie", "blossom", "evermore"].includes(design.templateSlug), flip: false },
      );
      drawSprig(
        ctx,
        { x: cx + r + ringGap + ringW + 6 * u, y: cy + r * 0.42 },
        { x: cx + r + sprigLen * 1.7, y: cy + r * 0.95 },
        { x: cx + r * 0.95, y: cy + r + sprigLen * 1.15 },
        { leafLen: sprigLen, leaves: 5, color: pal.accent, soft: pal.soft, alpha: 0.9, blossom: ["rosalie", "reverie", "blossom", "evermore"].includes(design.templateSlug), flip: true },
      );
      break;
    }
    case "arch": {
      if (design.templateSlug === "barakah") {
        glyphStar(ctx, cx, cy, outerR + 8 * u, 8, pal.accent, 0.4, 0.42, true, Math.max(1.4, 2 * u));
      }
      break;
    }
    case "deco": {
      glyphDiamond(ctx, cx, cy - outerR - 26 * u, 10 * u, 13 * u, pal.accent, 0.95);
      glyphDiamond(ctx, cx, cy - outerR - 26 * u, 4 * u, 5.5 * u, pal.bg, 0.9);
      break;
    }
    case "sunburst": {
      const arcR = outerR + 18 * u;
      ctx.beginPath();
      ctx.arc(cx, cy, arcR, Math.PI * 1.12, Math.PI * 1.88);
      ctx.strokeStyle = css(pal.accent, 0.5);
      ctx.lineWidth = Math.max(1.4, 2 * u);
      ctx.stroke();
      break;
    }
    default:
      break;
  }
}

function laurelWreath(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, color: Rgba, soft: Rgba, u: number) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const angle = side === 1 ? (Math.PI * 0.56 - t * Math.PI * 1.08) : (Math.PI * 0.44 + t * Math.PI * 1.08);
      const r = radius + t * 5 * u;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      const tangent = angle + side * (Math.PI / 2);
      const leafLen = (24 + Math.sin(t * Math.PI) * 12) * u;
      const alphaOuter = 0.85 - t * 0.2;
      fillLeaf(ctx, x, y, leafLen, leafLen * 0.32, tangent - side * 0.5, i % 2 === 0 ? color : soft, i % 2 === 0 ? alphaOuter : 0.8);
      fillLeaf(ctx, x, y, leafLen * 0.86, leafLen * 0.28, tangent + side * 0.62, i % 2 === 0 ? soft : color, i % 2 === 0 ? 0.7 : alphaOuter * 0.8);
    }
  }
  ctx.strokeStyle = css(color, 0.75);
  ctx.lineWidth = Math.max(1.6, 2.4 * u);
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    if (side === 1) ctx.arc(cx, cy, radius, Math.PI * 0.56, -Math.PI * 0.52, true);
    else ctx.arc(cx, cy, radius, Math.PI * 0.44, Math.PI * 1.52, false);
    ctx.stroke();
  }
  glyphStar(ctx, cx, cy - radius - 2 * u, 11 * u, 5, color, 0.9);
}

function sourceSize(photo: CanvasImageSource): { w: number; h: number } {
  const p = photo as unknown as {
    naturalWidth?: number;
    naturalHeight?: number;
    videoWidth?: number;
    videoHeight?: number;
    width?: number | { baseVal?: { value?: number } };
    height?: number | { baseVal?: { value?: number } };
  };
  const num = (value: unknown) => {
    if (typeof value === "number") return value;
    if (value && typeof value === "object" && "baseVal" in (value as object)) return Number((value as { baseVal?: { value?: number } }).baseVal?.value ?? 0);
    return 0;
  };
  return { w: Number(p.naturalWidth || p.videoWidth || num(p.width)) || 0, h: Number(p.naturalHeight || p.videoHeight || num(p.height)) || 0 };
}

function drawMedallion(scene: Scene) {
  const { ctx, layout, pal, photo, design, fonts } = scene;
  const { cx, cy, r, ringGap, ringW } = layout.photo;
  const discR = r + ringGap;
  const u = U(scene);

  // soft shadow + backdrop disc
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, discR, 0, Math.PI * 2);
  ctx.shadowColor = `rgba(0,0,0,${scene.design.dark ? 0.55 : 0.22})`;
  ctx.shadowBlur = 46 * layout.scale * u + 10;
  ctx.shadowOffsetY = 20 * layout.scale * u + 6;
  ctx.fillStyle = css(pal.bg);
  ctx.fill();
  ctx.restore();

  if (photo) {
    const { w, h } = sourceSize(photo);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = css(pal.surface);
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    if (w > 0 && h > 0) {
      const scale = Math.max((r * 2) / w, (r * 2) / h);
      const dw = w * scale;
      const dh = h * scale;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(photo, cx - dw / 2, cy - dh / 2, dw, dh);
    }
    ctx.restore();
  } else {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    const g = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
    g.addColorStop(0, css(mix(pal.surface, pal.soft, scene.design.dark ? 0.34 : 0.6)));
    g.addColorStop(1, css(mix(pal.surface, pal.bg, 0.35)));
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    // subtle diagonal sheen
    const sheen = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    sheen.addColorStop(0, "rgba(255,255,255,0)");
    sheen.addColorStop(0.45, css(WHITE, scene.design.dark ? 0.08 : 0.35));
    sheen.addColorStop(0.55, css(WHITE, 0));
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.restore();

    const mono = design.monogram || "C";
    const size = r * (mono.length > 1 ? 0.84 : 1.04);
    setFont(ctx, 400, size, fonts.display);
    ctx.fillStyle = css(pal.accent);
    drawCentered(ctx, mono, cx, cy + size * 0.03);
    glyphSparkle(ctx, cx + r * 0.56, cy - r * 0.56, r * 0.09, pal.accent, 0.6);
    glyphSparkle(ctx, cx - r * 0.62, cy + r * 0.5, r * 0.06, pal.accent, 0.4);
  }

  // accent ring + outer hairline
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r + ringGap + ringW / 2, 0, Math.PI * 2);
  ctx.strokeStyle = css(pal.accent, 0.95);
  ctx.lineWidth = ringW;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r + ringGap + ringW + 7 * layout.scale * u, 0, Math.PI * 2);
  ctx.strokeStyle = css(pal.accent, 0.4);
  ctx.lineWidth = Math.max(1, 1.4 * layout.scale * u);
  ctx.stroke();
  // inner rim highlight
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
  ctx.strokeStyle = css(pal.bg, 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Ornaments (top / divider / bottom)
// ---------------------------------------------------------------------------

function drawCrown(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, color: Rgba, alpha: number) {
  const l = cx - w / 2;
  const r = cx + w / 2;
  const top = cy - h * 0.44;
  const base = cy + h * 0.36;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(l, base);
  ctx.lineTo(l + w * 0.04, top + h * 0.16);
  ctx.lineTo(l + w * 0.28, top + h * 0.56);
  ctx.lineTo(cx, top);
  ctx.lineTo(r - w * 0.28, top + h * 0.56);
  ctx.lineTo(r - w * 0.04, top + h * 0.16);
  ctx.lineTo(r, base);
  ctx.closePath();
  ctx.fillStyle = css(color, alpha * 0.16);
  ctx.fill();
  ctx.strokeStyle = css(color, alpha);
  ctx.lineWidth = Math.max(1.4, h * 0.07);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(l + w * 0.015, base + h * 0.16);
  ctx.lineTo(r - w * 0.015, base + h * 0.16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(l, base);
  ctx.lineTo(l + w * 0.015, base + h * 0.16);
  ctx.moveTo(r, base);
  ctx.lineTo(r - w * 0.015, base + h * 0.16);
  ctx.stroke();
  for (const [px, py, pr] of [
    [l + w * 0.04, top + h * 0.12, h * 0.075],
    [cx, top - h * 0.04, h * 0.085],
    [r - w * 0.04, top + h * 0.12, h * 0.075],
  ] as [number, number, number][]) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fillStyle = css(color, alpha);
    ctx.fill();
  }
  glyphDiamond(ctx, cx, base + h * 0.08, h * 0.065, h * 0.065, color, alpha);
  ctx.restore();
}

function drawTopOrnament(scene: Scene, block: { y: number; h: number }) {
  const { ctx, pal, layout } = scene;
  const u = U(scene);
  const cx = layout.cx;
  const cy = block.y + block.h / 2;
  const s = block.h;
  switch (scene.design.motif) {
    case "gold_frame": {
      fadingRule(ctx, cx, cy, 92 * u, 26 * u, pal.accent, 0.6, Math.max(1.2, 1.8 * u));
      glyphSparkle(ctx, cx, cy, 12 * u, pal.accent, 0.95);
      glyphDiamond(ctx, cx - 34 * u, cy, 4 * u, 4 * u, pal.accent, 0.8);
      glyphDiamond(ctx, cx + 34 * u, cy, 4 * u, 4 * u, pal.accent, 0.8);
      break;
    }
    case "royal": {
      drawCrown(ctx, cx, cy, s * 1.5, s * 0.74, pal.accent, 0.95);
      fadingRule(ctx, cx, cy + s * 0.02, 118 * u, 62 * u, pal.accent, 0.55, Math.max(1.2, 1.8 * u));
      break;
    }
    case "noir": {
      glyphSparkle(ctx, cx, cy, 12 * u, pal.accent, 0.95);
      glyphDiamond(ctx, cx - 36 * u, cy, 4.5 * u, 4.5 * u, pal.accent, 0.8);
      glyphDiamond(ctx, cx + 36 * u, cy, 4.5 * u, 4.5 * u, pal.accent, 0.8);
      fadingRule(ctx, cx, cy, 84 * u, 52 * u, pal.accent, 0.55, Math.max(1.2, 1.6 * u));
      break;
    }
    case "floral": {
      const blossom = ["rosalie", "marigold", "terra", "hanami", "reverie", "evermore", "blossom"].includes(scene.design.templateSlug);
      if (blossom) drawBlossom(ctx, cx, cy, 13 * u, pal.accent, 0.72, pal.soft, 1, 0.3);
      else {
        fillLeaf(ctx, cx, cy + 8 * u, 17 * u, 6.5 * u, -Math.PI / 2 - 0.55, pal.accent, 0.6);
        fillLeaf(ctx, cx, cy + 8 * u, 17 * u, 6.5 * u, -Math.PI / 2 + 0.55, pal.soft, 0.95);
      }
      fadingRule(ctx, cx, cy, 92 * u, 26 * u, pal.accent, 0.5, Math.max(1.1, 1.5 * u));
      break;
    }
    case "adire": {
      glyphDiamond(ctx, cx, cy, 11 * u, 11 * u, pal.accent, 0.95, true, Math.max(1.5, 2.4 * u));
      glyphDiamond(ctx, cx, cy, 4.5 * u, 4.5 * u, pal.accent, 0.95);
      glyphDiamond(ctx, cx - 30 * u, cy, 5 * u, 5 * u, pal.soft, 0.95);
      glyphDiamond(ctx, cx + 30 * u, cy, 5 * u, 5 * u, pal.soft, 0.95);
      break;
    }
    case "celestial": {
      glyphSparkle(ctx, cx, cy, 11 * u, pal.accent, 0.95);
      for (const off of [-36, -22, 22, 36]) {
        ctx.beginPath();
        ctx.arc(cx + off * u, cy, off === -22 || off === 22 ? 2.4 * u : 1.8 * u, 0, Math.PI * 2);
        ctx.fillStyle = css(pal.accent, 0.75);
        ctx.fill();
      }
      break;
    }
    case "deco": {
      const w = 128 * u;
      const h = 12 * u;
      ctx.save();
      ctx.strokeStyle = css(pal.accent, 0.85);
      ctx.lineWidth = Math.max(1.4, 2 * u);
      for (let i = 0; i < 3; i++) {
        const inset = i * 6 * u;
        ctx.beginPath();
        ctx.moveTo(cx - w / 2 + inset, cy + h - inset * 0.5);
        ctx.lineTo(cx, cy - h + inset * 0.4);
        ctx.lineTo(cx + w / 2 - inset, cy + h - inset * 0.5);
        ctx.stroke();
      }
      ctx.restore();
      glyphDiamond(ctx, cx, cy + 2 * u, 4.5 * u, 4.5 * u, pal.accent, 0.95);
      break;
    }
    case "sunburst": {
      ctx.save();
      ctx.strokeStyle = css(pal.accent, 0.8);
      ctx.lineWidth = Math.max(1.3, 1.9 * u);
      ctx.beginPath();
      ctx.arc(cx, cy + 4 * u, 12 * u, Math.PI, Math.PI * 2);
      ctx.stroke();
      for (let k = -3; k <= 3; k++) {
        const a = -Math.PI / 2 + k * 0.3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 17 * u, cy + 4 * u + Math.sin(a) * 17 * u);
        ctx.lineTo(cx + Math.cos(a) * 25 * u, cy + 4 * u + Math.sin(a) * 25 * u);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - 40 * u, cy + 4 * u);
      ctx.lineTo(cx + 40 * u, cy + 4 * u);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case "editorial": {
      ctx.save();
      ctx.fillStyle = css(pal.accent, 0.95);
      ctx.fillRect(cx - 6 * u, cy - 6 * u, 12 * u, 12 * u);
      ctx.strokeStyle = css(pal.accent, 0.5);
      ctx.lineWidth = Math.max(1, 1.5 * u);
      ctx.beginPath();
      ctx.moveTo(cx - 110 * u, cy);
      ctx.lineTo(cx - 22 * u, cy);
      ctx.moveTo(cx + 22 * u, cy);
      ctx.lineTo(cx + 110 * u, cy);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case "modern": {
      ctx.beginPath();
      ctx.arc(cx - 22 * u, cy, 9 * u, 0, Math.PI * 2);
      ctx.fillStyle = css(pal.accent, 0.92);
      ctx.fill();
      roundRectPath(ctx, cx - 4 * u, cy - 4.5 * u, 40 * u, 9 * u, 4.5 * u);
      ctx.fillStyle = css(pal.ink, 0.85);
      ctx.fill();
      break;
    }
    case "laurel": {
      ctx.beginPath();
      ctx.arc(cx, cy, 21 * u, 0, Math.PI * 2);
      ctx.strokeStyle = css(pal.accent, 0.85);
      ctx.lineWidth = Math.max(1.4, 2 * u);
      ctx.stroke();
      glyphStar(ctx, cx, cy, 11 * u, 5, pal.accent, 0.95);
      fadingRule(ctx, cx, cy, 104 * u, 32 * u, pal.accent, 0.5, Math.max(1.1, 1.5 * u));
      break;
    }
    case "arch": {
      const slug = scene.design.templateSlug;
      if (["barakah", "noor", "ameen"].includes(slug)) {
        glyphStar(ctx, cx, cy, 14 * u, 8, pal.accent, 0.9, 0.42, true, Math.max(1.5, 2.2 * u));
        glyphStar(ctx, cx, cy, 6 * u, 8, pal.accent, 0.85, 0.42);
      } else if (slug === "sanctuary") {
        ctx.beginPath();
        ctx.arc(cx, cy - 5 * u, 11 * u, Math.PI, Math.PI * 2);
        ctx.strokeStyle = css(pal.accent, 0.85);
        ctx.lineWidth = Math.max(1.4, 2 * u);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy - 5 * u);
        ctx.lineTo(cx, cy + 9 * u);
        ctx.moveTo(cx - 7 * u, cy + 2 * u);
        ctx.lineTo(cx + 7 * u, cy + 2 * u);
        ctx.stroke();
      } else {
        glyphDiamond(ctx, cx, cy, 9 * u, 9 * u, pal.accent, 0.9, true, Math.max(1.4, 2 * u));
        glyphDiamond(ctx, cx, cy, 4 * u, 4 * u, pal.accent, 0.9);
        fadingRule(ctx, cx, cy, 96 * u, 24 * u, pal.accent, 0.45, Math.max(1, 1.4 * u));
      }
      break;
    }
    case "festive": {
      squiggle(ctx, cx, cy, 96 * u, 9 * u, pal.accent, 0.85, Math.max(2, 3 * u));
      glyphSparkle(ctx, cx - 66 * u, cy - 4 * u, 9 * u, pal.soft, 0.95);
      glyphSparkle(ctx, cx + 66 * u, cy + 4 * u, 9 * u, pal.accent, 0.9);
      break;
    }
    case "waves": {
      for (const [off, alpha] of [
        [0, 0.8],
        [10, 0.5],
      ] as [number, number][]) {
        squiggle(ctx, cx, cy - 4 * u + off * u, 110 * u, 6 * u, pal.accent, alpha, Math.max(1.4, 2 * u));
      }
      break;
    }
  }
}

function drawDivider(scene: Scene, block: { y: number; h: number }) {
  const { ctx, pal, layout } = scene;
  const u = U(scene);
  const cx = layout.cx;
  const cy = block.y + block.h / 2;
  const halfW = layout.W * 0.17;
  switch (scene.design.motif) {
    case "gold_frame":
    case "noir": {
      fadingRule(ctx, cx, cy, halfW, 28 * u, pal.accent, 0.65, Math.max(1.2, 1.8 * u));
      glyphSparkle(ctx, cx, cy, 11 * u, pal.accent, 0.95);
      glyphDiamond(ctx, cx - 34 * u, cy, 3.6 * u, 3.6 * u, pal.accent, 0.8);
      glyphDiamond(ctx, cx + 34 * u, cy, 3.6 * u, 3.6 * u, pal.accent, 0.8);
      break;
    }
    case "royal": {
      fadingRule(ctx, cx, cy, halfW, 30 * u, pal.accent, 0.65, Math.max(1.2, 1.8 * u));
      glyphDiamond(ctx, cx, cy, 9 * u, 9 * u, pal.accent, 0.95, true, Math.max(1.5, 2.2 * u));
      glyphDiamond(ctx, cx, cy, 4 * u, 4 * u, pal.accent, 0.95);
      glyphDiamond(ctx, cx - 36 * u, cy, 3.6 * u, 3.6 * u, pal.accent, 0.8);
      glyphDiamond(ctx, cx + 36 * u, cy, 3.6 * u, 3.6 * u, pal.accent, 0.8);
      break;
    }
    case "floral": {
      fadingRule(ctx, cx, cy, halfW, 30 * u, pal.accent, 0.55, Math.max(1.1, 1.6 * u));
      const blossom = ["rosalie", "marigold", "terra", "hanami", "reverie", "evermore", "blossom"].includes(scene.design.templateSlug);
      if (blossom) drawBlossom(ctx, cx, cy, 11 * u, pal.accent, 0.75, pal.soft, 1, 0.2);
      else {
        glyphDiamond(ctx, cx, cy, 4.5 * u, 4.5 * u, pal.accent, 0.9);
        fillLeaf(ctx, cx - 4 * u, cy, 14 * u, 5 * u, -0.5, pal.accent, 0.6);
        fillLeaf(ctx, cx + 4 * u, cy, 14 * u, 5 * u, Math.PI + 0.5, pal.soft, 0.95);
      }
      break;
    }
    case "adire": {
      ctx.strokeStyle = css(pal.accent, 0.7);
      ctx.lineWidth = Math.max(1.4, 2 * u);
      ctx.beginPath();
      ctx.moveTo(cx - halfW, cy);
      ctx.lineTo(cx - 54 * u, cy);
      ctx.moveTo(cx + 54 * u, cy);
      ctx.lineTo(cx + halfW, cy);
      ctx.stroke();
      for (const [dx, rx, alpha] of [
        [0, 10, 0.95],
        [-30, 6, 0.8],
        [30, 6, 0.8],
      ] as [number, number, number][]) {
        glyphDiamond(ctx, cx + dx * u, cy, rx * u, rx * u, pal.accent, alpha, dx === 0, Math.max(1.4, 2 * u));
      }
      glyphDiamond(ctx, cx, cy, 4 * u, 4 * u, pal.accent, 0.95);
      break;
    }
    case "celestial": {
      fadingRule(ctx, cx, cy, halfW, 30 * u, pal.accent, 0.55, Math.max(1.1, 1.6 * u));
      glyphSparkle(ctx, cx, cy, 12 * u, pal.accent, 0.95);
      glyphSparkle(ctx, cx - 34 * u, cy + 2 * u, 5 * u, pal.accent, 0.75);
      glyphSparkle(ctx, cx + 34 * u, cy - 2 * u, 5 * u, pal.accent, 0.75);
      break;
    }
    case "deco": {
      ctx.strokeStyle = css(pal.accent, 0.75);
      ctx.lineWidth = Math.max(1.4, 2 * u);
      ctx.beginPath();
      ctx.moveTo(cx - halfW, cy);
      ctx.lineTo(cx - 60 * u, cy);
      ctx.moveTo(cx + 60 * u, cy);
      ctx.lineTo(cx + halfW, cy);
      ctx.stroke();
      for (const dx of [-24, 24]) {
        ctx.strokeStyle = css(pal.accent, 0.8);
        ctx.beginPath();
        ctx.moveTo(cx + dx * u - 8 * u, cy + 6 * u);
        ctx.lineTo(cx + dx * u, cy - 6 * u);
        ctx.lineTo(cx + dx * u + 8 * u, cy + 6 * u);
        ctx.stroke();
      }
      glyphDiamond(ctx, cx, cy, 9 * u, 9 * u, pal.accent, 0.95);
      break;
    }
    case "sunburst": {
      fadingRule(ctx, cx, cy, halfW, 34 * u, pal.accent, 0.55, Math.max(1.1, 1.6 * u));
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy + 5 * u, 11 * u, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = css(pal.accent, 0.9);
      ctx.fill();
      ctx.strokeStyle = css(pal.accent, 0.8);
      ctx.lineWidth = Math.max(1.2, 1.8 * u);
      for (let k = -2; k <= 2; k++) {
        const a = -Math.PI / 2 + k * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 16 * u, cy + 5 * u + Math.sin(a) * 16 * u);
        ctx.lineTo(cx + Math.cos(a) * 23 * u, cy + 5 * u + Math.sin(a) * 23 * u);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case "editorial": {
      ctx.strokeStyle = css(pal.accent, 0.5);
      ctx.lineWidth = Math.max(1, 1.5 * u);
      ctx.beginPath();
      ctx.moveTo(cx - halfW, cy);
      ctx.lineTo(cx - 18 * u, cy);
      ctx.moveTo(cx + 18 * u, cy);
      ctx.lineTo(cx + halfW, cy);
      ctx.stroke();
      glyphDiamond(ctx, cx, cy, 6 * u, 6 * u, pal.accent, 0.95);
      break;
    }
    case "modern": {
      roundRectPath(ctx, cx - 34 * u, cy - 3.5 * u, 68 * u, 7 * u, 3.5 * u);
      ctx.fillStyle = css(pal.accent, 0.92);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - 54 * u, cy, 4.5 * u, 0, Math.PI * 2);
      ctx.arc(cx + 54 * u, cy, 4.5 * u, 0, Math.PI * 2);
      ctx.fillStyle = css(pal.ink, 0.7);
      ctx.fill();
      break;
    }
    case "laurel": {
      fadingRule(ctx, cx, cy, halfW, 28 * u, pal.accent, 0.55, Math.max(1.1, 1.6 * u));
      glyphDiamond(ctx, cx, cy, 5 * u, 5 * u, pal.accent, 0.95);
      fillLeaf(ctx, cx - 8 * u, cy, 18 * u, 7 * u, -0.45, pal.accent, 0.6);
      fillLeaf(ctx, cx + 8 * u, cy, 18 * u, 7 * u, Math.PI + 0.45, pal.soft, 0.95);
      break;
    }
    case "arch": {
      const slug = scene.design.templateSlug;
      if (["barakah", "noor", "ameen"].includes(slug)) {
        fadingRule(ctx, cx, cy, halfW, 30 * u, pal.accent, 0.5, Math.max(1.1, 1.6 * u));
        glyphStar(ctx, cx, cy, 10 * u, 8, pal.accent, 0.9, 0.42);
        glyphDiamond(ctx, cx - 32 * u, cy, 3.6 * u, 3.6 * u, pal.accent, 0.8);
        glyphDiamond(ctx, cx + 32 * u, cy, 3.6 * u, 3.6 * u, pal.accent, 0.8);
      } else {
        fadingRule(ctx, cx, cy, halfW, 26 * u, pal.accent, 0.5, Math.max(1.1, 1.6 * u));
        glyphDiamond(ctx, cx, cy, 7.5 * u, 7.5 * u, pal.accent, 0.9, true, Math.max(1.5, 2.2 * u));
        glyphDiamond(ctx, cx, cy, 3.4 * u, 3.4 * u, pal.accent, 0.9);
      }
      break;
    }
    case "festive": {
      glyphDots(ctx, cx, cy, 5.5 * u, pal.accent, 0.85);
      squiggle(ctx, cx - 52 * u, cy, 54 * u, 6 * u, pal.soft, 0.95, Math.max(2, 2.8 * u));
      squiggle(ctx, cx + 52 * u, cy, 54 * u, 6 * u, pal.accent, 0.7, Math.max(2, 2.8 * u));
      break;
    }
    case "waves": {
      squiggle(ctx, cx, cy - 3 * u, 120 * u, 6.5 * u, pal.accent, 0.75, Math.max(1.6, 2.2 * u));
      squiggle(ctx, cx, cy + 7 * u, 84 * u, 5 * u, pal.accent, 0.45, Math.max(1.2, 1.6 * u));
      break;
    }
  }
}

function drawEndOrnament(scene: Scene, block: { y: number; h: number }) {
  const { ctx, pal, layout } = scene;
  const u = U(scene);
  const cx = layout.cx;
  const cy = block.y + block.h / 2;
  switch (scene.design.motif) {
    case "gold_frame":
    case "royal":
    case "noir":
    case "editorial":
    case "laurel":
    case "adire":
    case "deco": {
      glyphDiamond(ctx, cx, cy, 5.5 * u, 5.5 * u, pal.accent, 0.8);
      glyphDiamond(ctx, cx - 18 * u, cy, 2.8 * u, 2.8 * u, pal.accent, 0.55);
      glyphDiamond(ctx, cx + 18 * u, cy, 2.8 * u, 2.8 * u, pal.accent, 0.55);
      break;
    }
    case "celestial":
    case "sunburst": {
      glyphSparkle(ctx, cx, cy, 9 * u, pal.accent, 0.85);
      ctx.beginPath();
      ctx.arc(cx - 22 * u, cy, 2.4 * u, 0, Math.PI * 2);
      ctx.arc(cx + 22 * u, cy, 2.4 * u, 0, Math.PI * 2);
      ctx.fillStyle = css(pal.accent, 0.6);
      ctx.fill();
      break;
    }
    case "floral": {
      const blossom = ["rosalie", "marigold", "terra", "hanami", "reverie", "evermore", "blossom"].includes(scene.design.templateSlug);
      if (blossom) drawBlossom(ctx, cx, cy, 9 * u, pal.accent, 0.65, pal.soft, 1, 0.5);
      else {
        fillLeaf(ctx, cx - 2 * u, cy + 4 * u, 15 * u, 5.5 * u, -0.5, pal.accent, 0.55);
        fillLeaf(ctx, cx + 2 * u, cy + 4 * u, 15 * u, 5.5 * u, Math.PI + 0.5, pal.soft, 0.95);
      }
      break;
    }
    case "modern": {
      ctx.beginPath();
      ctx.arc(cx, cy, 5 * u, 0, Math.PI * 2);
      ctx.fillStyle = css(pal.accent, 0.85);
      ctx.fill();
      break;
    }
    case "arch": {
      if (["barakah", "noor", "ameen"].includes(scene.design.templateSlug)) glyphStar(ctx, cx, cy, 9 * u, 8, pal.accent, 0.8, 0.42);
      else glyphDiamond(ctx, cx, cy, 5 * u, 5 * u, pal.accent, 0.75);
      break;
    }
    case "festive": {
      squiggle(ctx, cx, cy, 52 * u, 5 * u, pal.accent, 0.7, Math.max(2, 2.6 * u));
      break;
    }
    case "waves": {
      squiggle(ctx, cx, cy, 66 * u, 5 * u, pal.accent, 0.6, Math.max(1.4, 2 * u));
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// Content blocks
// ---------------------------------------------------------------------------

function drawBlock(scene: Scene, block: { id: BlockId; y: number; h: number }) {
  const { ctx, pal, fonts, layout, design } = scene;
  const { cx } = layout;
  const m = layout.m;
  const s = layout.scale;

  switch (block.id) {
    case "top":
      drawTopOrnament(scene, block);
      break;

    case "eyebrow": {
      const eb = layout.eyebrow;
      if (!eb) break;
      setFont(ctx, 700, eb.size, fonts.body);
      ctx.fillStyle = css(pal.accent, 0.95);
      drawTracked(ctx, eb.text, cx, block.y + block.h / 2, eb.tracking, "center");
      break;
    }

    case "names": {
      const n = layout.names;
      const y0 = block.y;
      if (n.kind === "single") {
        setFont(ctx, 400, n.size, fonts.display);
        ctx.fillStyle = css(pal.ink);
        drawCentered(ctx, n.text, cx, y0 + block.h / 2);
      } else if (n.kind === "wrapped") {
        setFont(ctx, 400, n.size, fonts.display);
        ctx.fillStyle = css(pal.ink);
        n.lines.forEach((line, i) => drawCentered(ctx, line, cx, y0 + (i + 0.5) * n.lineH));
      } else if (n.kind === "pair") {
        const cy = y0 + block.h / 2;
        const startX = cx - n.totalW / 2;
        ctx.textBaseline = "middle";
        ctx.textAlign = "left";
        setFont(ctx, 400, n.size, fonts.display);
        ctx.fillStyle = css(pal.ink);
        ctx.fillText(n.primary, startX, cy);
        setFont(ctx, 400, n.ampSize, fonts.script);
        ctx.fillStyle = css(pal.accent, 0.95);
        ctx.fillText("&", startX + n.wPrimary + n.gap, cy + n.size * 0.03);
        setFont(ctx, 400, n.size, fonts.display);
        ctx.fillStyle = css(pal.ink);
        ctx.fillText(n.secondary, startX + n.wPrimary + n.gap + n.wAmp + n.gap, cy);
      } else {
        const cy1 = y0 + n.lineH / 2;
        const cy2 = y0 + n.lineH + n.ampH / 2;
        const cy3 = y0 + n.lineH + n.ampH + n.lineH / 2;
        setFont(ctx, 400, n.size, fonts.display);
        ctx.fillStyle = css(pal.ink);
        drawCentered(ctx, n.primary, cx, cy1);
        setFont(ctx, 400, n.ampSize, fonts.script);
        ctx.fillStyle = css(pal.accent, 0.95);
        drawCentered(ctx, "&", cx, cy2);
        setFont(ctx, 400, n.size, fonts.display);
        ctx.fillStyle = css(pal.ink);
        drawCentered(ctx, n.secondary, cx, cy3);
      }
      break;
    }

    case "tagline": {
      const t = layout.tagline;
      if (!t) break;
      setFont(ctx, 400, t.size, fonts.script);
      ctx.fillStyle = css(pal.accent, 0.95);
      t.lines.forEach((line, i) => drawCentered(ctx, line, cx, block.y + (i + 0.5) * t.lineH));
      break;
    }

    case "divider":
      drawDivider(scene, block);
      break;

    case "photo":
      paintMedallionDecor(scene);
      drawMedallion(scene);
      break;

    case "event": {
      const e = layout.eventTitle;
      if (!e) break;
      setFont(ctx, 400, e.size, fonts.display);
      ctx.fillStyle = css(pal.accent, 0.96);
      e.lines.forEach((line, i) => drawCentered(ctx, line, cx, block.y + (i + 0.5) * e.lineH));
      break;
    }

    case "headline": {
      const h = layout.headline;
      if (h.kind === "begun") {
        setFont(ctx, 400, h.size, fonts.display);
        ctx.fillStyle = css(pal.ink);
        h.lines.forEach((line, i) => drawCentered(ctx, line, cx, block.y + (i + 0.5) * h.lineH));
      } else {
        const cy = block.y + block.h / 2;
        const baseline = cy + h.numSize * 0.34;
        const startX = cx - h.width / 2;
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        setFont(ctx, 400, h.numSize, fonts.display);
        ctx.fillStyle = css(pal.accent);
        ctx.fillText(h.number, startX, baseline);
        const wn = ctx.measureText(h.number).width;
        setFont(ctx, 700, h.wordSize, fonts.body);
        ctx.fillStyle = css(pal.ink);
        drawTracked(ctx, h.words, startX + wn + h.gap, baseline, h.wordTrack, "left", "alphabetic");
      }
      break;
    }

    case "tiles": {
      const tiles = layout.tiles;
      if (!tiles) break;
      let x = cx - layout.tilesW / 2;
      const y = block.y;
      const tW = m.tileW;
      const tH = m.tileH;
      for (const tile of tiles) {
        ctx.save();
        roundRectPath(ctx, x, y, tW, tH, m.tileR);
        ctx.shadowColor = `rgba(0,0,0,${design.dark ? 0.5 : 0.16})`;
        ctx.shadowBlur = 26 * s + 8;
        ctx.shadowOffsetY = 12 * s + 3;
        ctx.fillStyle = css(pal.surface);
        ctx.fill();
        ctx.restore();
        roundRectPath(ctx, x, y, tW, tH, m.tileR);
        ctx.strokeStyle = css(pal.line);
        ctx.lineWidth = Math.max(1, 1.6 * s);
        ctx.stroke();
        setFont(ctx, 400, m.tileNum, fonts.display);
        ctx.fillStyle = css(pal.ink);
        drawCentered(ctx, String(tile.value).padStart(2, "0"), x + tW / 2, y + tH * 0.42);
        setFont(ctx, 700, m.tileLabel, fonts.body);
        ctx.fillStyle = css(pal.muted);
        drawTracked(ctx, tile.label.toUpperCase(), x + tW / 2, y + tH * 0.79, m.tileLabel * 0.2, "center");
        x += tW + m.tileGap;
      }
      break;
    }

    case "details": {
      const d = layout.details;
      const top = block.y;
      for (const row of d.rows) {
        setFont(ctx, 700, m.labelSize, fonts.body);
        ctx.fillStyle = css(pal.accent, 0.95);
        drawTracked(ctx, row.label, cx, top + row.labelY, m.labelSize * 0.34, "center");
        setFont(ctx, row.weight, row.size, row.family === "display" ? fonts.display : fonts.body);
        ctx.fillStyle = css(pal.ink, row.alpha);
        row.lines.forEach((line, i) => drawCentered(ctx, line, cx, top + row.firstLineY + i * row.lineH));
      }
      break;
    }

    case "end":
      drawEndOrnament(scene, block);
      break;
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Paints the full countdown graphic onto `canvas` at its exact pixel size. */
export function drawCountdown(
  canvas: HTMLCanvasElement,
  opts: {
    design: CountdownDesign;
    format: CountdownFormat;
    view: CountdownView;
    fonts: CountdownFontStacks;
    photo: CanvasImageSource | null;
  },
): void {
  const { design, format, view, fonts, photo } = opts;
  const W = format.width;
  const H = format.height;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.lineCap = "butt";
  ctx.lineJoin = "miter";
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";

  const pal = makePalette(design.colors);
  const layout = computeLayout(ctx, design, format, view, fonts);
  const rng = mulberry32(hashString(`${design.templateSlug}:${design.motif}:${format.id}`));
  const scene: Scene = {
    ctx,
    W,
    H,
    cx: W / 2,
    design,
    format,
    view,
    fonts,
    layout,
    pal,
    rng,
    photo,
  };

  paintBackdrop(scene);
  paintMotif(scene);
  for (const block of layout.blocks) drawBlock(scene, block);
}

/** Loads fonts + photograph, then renders a fresh off-DOM canvas at full resolution. */
export async function renderCountdownCanvas(opts: {
  design: CountdownDesign;
  format: CountdownFormat;
  fonts: CountdownFontStacks;
  nowMs?: number;
}): Promise<{ canvas: HTMLCanvasElement; view: CountdownView }> {
  const { design, format, fonts } = opts;
  const nowMs = opts.nowMs ?? Date.now();
  const view = countdownView(design.date, design.time, nowMs);
  const sample = [
    design.names.primary,
    design.names.secondary,
    design.eventName,
    design.dateText,
    design.timeText,
    design.venue,
    design.tagline,
    design.eyebrow,
    design.monogram,
    "0123456789 ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz &.,!'’–—·",
  ].join(" ");
  const [, photo] = await Promise.all([ensureCountdownFonts(fonts, sample), loadCountdownPhoto(design.photoUrl)]);
  const canvas = document.createElement("canvas");
  drawCountdown(canvas, { design, format, view, fonts, photo });
  return { canvas, view };
}
