import { AD_ASPECTS, AD_FPS, type AdAspect, type AdOptions, type PricingEntry } from "./types";
import { scenesFor, type AdScript, type ScriptScene } from "./script";

export const XFADE_SECONDS = 0.8;
export const NARRATION_LEAD = 0.45;

const MUSIC_VOLUME: Record<string, number> = { warm: 0.16, elegant: 0.13 };

const IVORY = "F6EBD2";
const GOLD_SOFT = "E5C98E";
const GOLD_EYEBROW = "D9BE7F";
const GOLD_PRICE = "EAD6A8";
const CAPTION = "FDF8EF";

export type Motion = { zf: number; zt: number; xf: number; yf: number; xt: number; yt: number };

type ShotBase = { file: string; weight: number; cap?: number };

export type SceneShotSpec =
  | (ShotBase & { kind: "still"; motion: Motion; precrop?: number })
  | (ShotBase & { kind: "tall"; fromY: number; toY: number; focusY: number })
  | (ShotBase & { kind: "clip"; start: number; take: number; focusY?: number });

export type TimelineShot = SceneShotSpec & { span: number; scene: number };

export type TextStyle = "title" | "titleItalic" | "sansBold" | "sansSemibold";

export type TextOverlay = {
  id: string;
  file: string;
  text: string;
  font: TextStyle;
  size: number;
  color: string;
  x: string;
  y: number;
  start: number;
  end: number;
  fade?: boolean;
  shadow?: boolean;
  box?: { color: string; border: number };
};

export type BoxOverlay = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  start: number;
  end: number;
};

export type ImageOverlay = {
  id: string;
  file: string;
  role: "shade" | "pill";
  width: number;
  y: number;
  start: number;
  end: number;
};

export type VideoPlan = {
  aspect: AdAspect;
  width: number;
  height: number;
  fps: number;
  total: number;
  transition: number;
  shots: TimelineShot[];
  boxes: BoxOverlay[];
  images: ImageOverlay[];
  texts: TextOverlay[];
  narration: { file: string; start: number }[];
  music: { file: string; volume: number } | null;
  assets: string[];
  textFiles: { path: string; content: string }[];
};

export type FfmpegInput = {
  file: string;
  kind: "still" | "clip" | "audio" | "overlay";
  seconds?: number;
};

export const FONT_FILES: Record<TextStyle, string> = {
  title: "fonts/Fraunces-SemiBold.ttf",
  titleItalic: "fonts/Fraunces-Italic.ttf",
  sansBold: "fonts/Manrope-Bold.ttf",
  sansSemibold: "fonts/Manrope-SemiBold.ttf",
};

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

const zoomIn = (amount = 0.08, x = 0.5, y = 0.5): Motion => ({
  zf: 1,
  zt: 1 + amount,
  xf: x,
  yf: y,
  xt: x,
  yt: y,
});

const zoomOut = (amount = 0.08, x = 0.5, y = 0.5): Motion => ({
  zf: 1 + amount,
  zt: 1,
  xf: x,
  yf: y,
  xt: x,
  yt: y,
});

const pan = (zoom = 1.08, xf = 0.15, xt = 0.85, y = 0.5): Motion => ({
  zf: zoom,
  zt: zoom,
  xf,
  yf: y,
  xt,
  yt: y,
});

/**
 * Splits a scene slot among shots proportionally to their weights, respecting
 * per-shot caps (capped shots keep their cap and the remainder is shared by
 * the uncapped shots). Spans always sum exactly to the slot.
 */
export function allocate(slot: number, specs: { weight: number; cap?: number }[]): number[] {
  const n = specs.length;
  const spans = specs.map((s) => s.cap ?? Infinity);
  const fixed = new Set<number>();
  for (let guard = 0; guard < n + 2; guard++) {
    const free = specs.map((_, i) => i).filter((i) => !fixed.has(i));
    if (free.length === 0) break;
    const fixedSum = specs.reduce((sum, _, i) => sum + (fixed.has(i) ? spans[i] : 0), 0);
    const freeWeight = free.reduce((sum, i) => sum + specs[i].weight, 0);
    let changed = false;
    for (const i of free) {
      const share = (specs[i].weight / freeWeight) * (slot - fixedSum);
      if (share >= (specs[i].cap ?? Infinity)) {
        spans[i] = specs[i].cap as number;
        fixed.add(i);
        changed = true;
      }
    }
    if (!changed) {
      for (const i of free) spans[i] = (specs[i].weight / freeWeight) * (slot - fixedSum);
      break;
    }
  }
  const rounded = spans.map(round3);
  const drift = round3(slot - rounded.reduce((a, b) => a + b, 0));
  if (Math.abs(drift) > 0.0005) {
    for (let i = n - 1; i >= 0; i--) {
      if (specs[i].cap === undefined) {
        rounded[i] = round3(rounded[i] + drift);
        break;
      }
    }
  }
  return rounded;
}

export function captionChunks(text: string, maxWords = 6, maxChars = 44): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  let current: string[] = [];
  const flush = () => {
    if (current.length) {
      chunks.push(current.join(" "));
      current = [];
    }
  };
  for (const word of words) {
    if (current.length > 0) {
      const combined = [...current, word].join(" ");
      if (current.length + 1 > maxWords || combined.length > maxChars) flush();
    }
    current.push(word);
    if (/[.!?]$/.test(word) && current.length >= 3) flush();
  }
  flush();
  return chunks;
}

function sceneShotSpecs(scene: number): SceneShotSpec[] {
  switch (scene) {
    case 1:
      return [
        { kind: "still", file: "scenes/wedding-prep.jpg", weight: 0.36, motion: zoomIn(0.11, 0.55, 0.45) },
        { kind: "still", file: "scenes/birthday.jpg", weight: 0.3, motion: pan(1.09, 0.12, 0.88, 0.38) },
        { kind: "still", file: "scenes/graduation.jpg", weight: 0.34, motion: zoomOut(0.11, 0.6, 0.4) },
      ];
    case 2:
      return [
        { kind: "clip", file: "clips/home.mp4", weight: 0.4, cap: 1.65, start: 0.1, take: 1.65 },
        { kind: "still", file: "captures/home-hero.jpg", weight: 0.6, motion: zoomIn(0.07, 0.5, 0.42) },
      ];
    case 3:
      return [
        { kind: "clip", file: "clips/templates.mp4", weight: 0.3, cap: 1.9, start: 0.1, take: 1.8 },
        { kind: "clip", file: "clips/fete.mp4", weight: 0.34, cap: 5.1, start: 0.1, take: 5.1 },
        { kind: "still", file: "captures/preview-sovereign.jpg", weight: 0.18, precrop: 0.5, motion: zoomIn(0.07, 0.5, 0.32) },
        { kind: "still", file: "captures/preview-scholar.jpg", weight: 0.18, precrop: 0.5, motion: pan(1.08, 0.2, 0.8, 0.3) },
      ];
    case 4:
      return [
        { kind: "still", file: "captures/editor-details.jpg", weight: 0.3, motion: zoomIn(0.08, 0.5, 0.32) },
        { kind: "tall", file: "captures/editor-customise-tall.jpg", weight: 0.44, fromY: 0, toY: 0.86, focusY: 0.04 },
        {
          kind: "still",
          file: "captures/editor-customise.jpg",
          weight: 0.26,
          motion: { zf: 1.1, zt: 1.02, xf: 0.74, yf: 0.4, xt: 0.7, yt: 0.38 },
        },
      ];
    case 5:
      return [
        {
          kind: "still",
          file: "captures/editor-customise.jpg",
          weight: 0.34,
          motion: { zf: 1, zt: 1.24, xf: 0.8, yf: 0.02, xt: 0.9, yt: 0.02 },
        },
        { kind: "clip", file: "clips/pricing.mp4", weight: 0.32, cap: 1.9, start: 0.1, take: 1.7 },
        { kind: "still", file: "captures/preview-fete.jpg", weight: 0.34, precrop: 0.5, motion: zoomOut(0.07, 0.5, 0.3) },
      ];
    case 6:
      return [
        { kind: "still", file: "captures/preview-fete.jpg", weight: 0.34, precrop: 0.5, motion: zoomOut(0.11, 0.36, 0.26) },
        { kind: "still", file: "captures/preview-scholar.jpg", weight: 0.33, precrop: 0.5, motion: pan(1.09, 0.78, 0.22, 0.28) },
        { kind: "still", file: "captures/preview-sovereign.jpg", weight: 0.33, precrop: 0.5, motion: zoomIn(0.1, 0.32, 0.3) },
      ];
    case 7:
      return [
        { kind: "still", file: "scenes/dance.jpg", weight: 0.34, motion: zoomIn(0.11, 0.5, 0.45) },
        { kind: "still", file: "scenes/memories.jpg", weight: 0.36, motion: pan(1.09, 0.22, 0.78, 0.4) },
        { kind: "still", file: "scenes/toast.jpg", weight: 0.3, motion: zoomOut(0.09, 0.5, 0.4) },
      ];
    default:
      return [
        { kind: "tall", file: "captures/pricing-tall.jpg", weight: 0.36, fromY: 0.225, toY: 0.262, focusY: 0.2 },
        { kind: "still", file: "cards/endcard.png", weight: 0.64, motion: zoomIn(0.04, 0.5, 0.5) },
      ];
  }
}

type Metrics = {
  bigTitleSize: number;
  bigTitleItalicSize: number;
  bigTitleY: number;
  bigTitleGap: number;
  bandY: number;
  bandH: number;
  bandEyebrowY: number;
  bandEyebrowSize: number;
  bandLine1Y: number;
  bandLine2Y: number;
  bandLine3Y: number;
  bandLineSize: number;
  bandLine3Size: number;
  captionSize: number;
  captionY: number;
  pillY: number;
  pillWidth: number;
  priceSize: number;
};

function metrics(aspect: AdAspect): Metrics {
  if (aspect === "16:9") {
    return {
      bigTitleSize: 76,
      bigTitleItalicSize: 70,
      bigTitleY: 610,
      bigTitleGap: 104,
      bandY: 278,
      bandH: 372,
      bandEyebrowY: 320,
      bandEyebrowSize: 26,
      bandLine1Y: 372,
      bandLine2Y: 440,
      bandLine3Y: 510,
      bandLineSize: 54,
      bandLine3Size: 64,
      captionSize: 40,
      captionY: 1080 - 104,
      pillY: 76,
      pillWidth: 700,
      priceSize: 40,
    };
  }
  if (aspect === "9:16") {
    return {
      bigTitleSize: 76,
      bigTitleItalicSize: 68,
      bigTitleY: 880,
      bigTitleGap: 108,
      bandY: 490,
      bandH: 470,
      bandEyebrowY: 538,
      bandEyebrowSize: 32,
      bandLine1Y: 598,
      bandLine2Y: 676,
      bandLine3Y: 756,
      bandLineSize: 60,
      bandLine3Size: 72,
      captionSize: 46,
      captionY: 1920 - 440,
      pillY: 184,
      pillWidth: 820,
      priceSize: 48,
    };
  }
  return {
    bigTitleSize: 66,
    bigTitleItalicSize: 60,
    bigTitleY: 520,
    bigTitleGap: 96,
    bandY: 246,
    bandH: 440,
    bandEyebrowY: 288,
    bandEyebrowSize: 28,
    bandLine1Y: 338,
    bandLine2Y: 406,
    bandLine3Y: 478,
    bandLineSize: 54,
    bandLine3Size: 64,
    captionSize: 42,
    captionY: 1080 - 144,
    pillY: 72,
    pillWidth: 700,
    priceSize: 42,
  };
}

export function buildPlan(input: { options: AdOptions; script: AdScript; pricing: PricingEntry[] }): VideoPlan {
  const { options } = input;
  const dims = AD_ASPECTS[options.aspect];
  const W = dims.width;
  const H = dims.height;
  const fps = AD_FPS;
  const wide = options.aspect === "16:9";
  const m = metrics(options.aspect);

  const scenes: ScriptScene[] = scenesFor(input.script, options.duration);
  const starts: number[] = [];
  let cursor = 0;
  for (const scene of scenes) {
    starts.push(round3(cursor));
    cursor += scene.seconds;
  }
  const total = round3(cursor);

  const assets = new Set<string>(Object.values(FONT_FILES));
  const textFiles: { path: string; content: string }[] = [];
  const texts: TextOverlay[] = [];
  const boxes: BoxOverlay[] = [];
  const images: ImageOverlay[] = [];
  const shots: TimelineShot[] = [];
  let textSeq = 0;

  const addText = (spec: Omit<TextOverlay, "file">) => {
    const seq = ++textSeq;
    const file = `t/${String(seq).padStart(2, "0")}.txt`;
    textFiles.push({ path: file, content: spec.text });
    texts.push({ ...spec, file });
  };

  const sceneShots: TimelineShot[][] = [];
  scenes.forEach((scene, index) => {
    const specs = sceneShotSpecs(index + 1);
    spans: {
      const spans = allocate(scene.seconds, specs.map((s) => ({ weight: s.weight, cap: s.cap })));
      const list: TimelineShot[] = [];
      specs.forEach((spec, k) => {
        assets.add(spec.file);
        const shot = { ...spec, span: spans[k], scene: index + 1 } as TimelineShot;
        list.push(shot);
        shots.push(shot);
      });
      sceneShots.push(list);
    }
  });

  const sceneBounds = (sceneNo: number) => {
    const slot = scenes[sceneNo - 1].seconds;
    const start = starts[sceneNo - 1];
    return { start, slot, end: round3(start + slot) };
  };

  // ---- Scene 1 — title + bottom shade --------------------------------------
  {
    const { start, slot, end } = sceneBounds(1);
    const titleStart = round3(start + slot * 0.4);
    const titleEnd = round3(end - 0.25);
    images.push({ id: "shade-s1", file: "cards/shade-bottom.png", role: "shade", width: W, y: 0, start, end: round3(end + 0.8) });
    addText({
      id: "s1-title-1",
      text: "Every Special Moment",
      font: "title",
      size: m.bigTitleSize,
      color: IVORY,
      x: "(w-text_w)/2",
      y: m.bigTitleY,
      start: titleStart,
      end: titleEnd,
      fade: true,
      shadow: true,
    });
    addText({
      id: "s1-title-2",
      text: "Deserves to Be Remembered.",
      font: "titleItalic",
      size: m.bigTitleItalicSize,
      color: GOLD_SOFT,
      x: "(w-text_w)/2",
      y: m.bigTitleY + m.bigTitleGap,
      start: titleStart,
      end: titleEnd,
      fade: true,
      shadow: true,
    });
  }

  // ---- Scene 2 — introducing Celebora band ---------------------------------
  {
    const { start, slot, end } = sceneBounds(2);
    const bandStart = round3(start + Math.min(XFADE_SECONDS, slot * 0.2));
    const bandEnd = round3(end - 0.25);
    boxes.push(
      { id: "band-s2", x: 0, y: m.bandY + 3, w: W, h: m.bandH - 6, color: "0x0F0C09@0.84", start: bandStart, end: bandEnd },
      { id: "band-s2-top", x: 0, y: m.bandY, w: W, h: 3, color: "0xC9A65C@0.75", start: bandStart, end: bandEnd },
      { id: "band-s2-bottom", x: 0, y: m.bandY + m.bandH - 3, w: W, h: 3, color: "0xC9A65C@0.75", start: bandStart, end: bandEnd },
    );
    addText({
      id: "s2-eyebrow",
      text: "INTRODUCING CELEBORA",
      font: "sansBold",
      size: m.bandEyebrowSize,
      color: GOLD_EYEBROW,
      x: "(w-text_w)/2",
      y: m.bandEyebrowY,
      start: bandStart,
      end: bandEnd,
      fade: true,
    });
    addText({
      id: "s2-line-1",
      text: "One Celebration.",
      font: "title",
      size: m.bandLineSize,
      color: IVORY,
      x: "(w-text_w)/2",
      y: m.bandLine1Y,
      start: bandStart,
      end: bandEnd,
      fade: true,
    });
    addText({
      id: "s2-line-2",
      text: "One Beautiful Website.",
      font: "title",
      size: m.bandLineSize,
      color: IVORY,
      x: "(w-text_w)/2",
      y: m.bandLine2Y,
      start: bandStart,
      end: bandEnd,
      fade: true,
    });
    addText({
      id: "s2-line-3",
      text: "Memories That Last.",
      font: "titleItalic",
      size: m.bandLine3Size,
      color: GOLD_SOFT,
      x: "(w-text_w)/2",
      y: m.bandLine3Y,
      start: bandStart,
      end: bandEnd,
      fade: true,
    });
  }

  // ---- Scene 4 — edit pill --------------------------------------------------
  {
    const { start, slot, end } = sceneBounds(4);
    assets.add("cards/pill-edit.png");
    images.push({
      id: "pill-edit",
      file: "cards/pill-edit.png",
      role: "pill",
      width: m.pillWidth,
      y: m.pillY,
      start: round3(start + slot * 0.3),
      end: round3(end - 0.45),
    });
  }

  // ---- Scene 5 — link + share pills ----------------------------------------
  {
    const { start, end } = sceneBounds(5);
    const list = sceneShots[4];
    const last = list[list.length - 1];
    let lastStart = start;
    for (let i = 0; i < list.length - 1; i++) lastStart += list[i].span;
    const mid = round3(lastStart + last.span * 0.55);
    assets.add("cards/pill-link.png");
    assets.add("cards/pill-share.png");
    images.push(
      {
        id: "pill-link",
        file: "cards/pill-link.png",
        role: "pill",
        width: m.pillWidth,
        y: m.pillY,
        start: round3(lastStart + 0.35),
        end: mid,
      },
      {
        id: "pill-share",
        file: "cards/pill-share.png",
        role: "pill",
        width: m.pillWidth,
        y: m.pillY,
        start: mid,
        end: round3(end - 0.35),
      },
    );
  }

  // ---- Scene 6 — guest features pill ---------------------------------------
  {
    const { start, slot, end } = sceneBounds(6);
    assets.add("cards/pill-guest.png");
    images.push({
      id: "pill-guest",
      file: "cards/pill-guest.png",
      role: "pill",
      width: m.pillWidth,
      y: m.pillY,
      start: round3(start + slot * 0.22),
      end: round3(end - 0.4),
    });
  }

  // ---- Scene 7 — title + bottom shade --------------------------------------
  {
    const { start, slot, end } = sceneBounds(7);
    const titleStart = round3(start + slot * 0.46);
    const titleEnd = round3(end - 0.3);
    images.push({ id: "shade-s7", file: "cards/shade-bottom.png", role: "shade", width: W, y: 0, start, end: round3(end + 0.6) });
    addText({
      id: "s7-title-1",
      text: "The Celebration May End.",
      font: "title",
      size: m.bigTitleSize,
      color: IVORY,
      x: "(w-text_w)/2",
      y: m.bigTitleY,
      start: titleStart,
      end: titleEnd,
      fade: true,
      shadow: true,
    });
    addText({
      id: "s7-title-2",
      text: "The Memories Live On.",
      font: "titleItalic",
      size: m.bigTitleItalicSize,
      color: GOLD_SOFT,
      x: "(w-text_w)/2",
      y: m.bigTitleY + m.bigTitleGap,
      start: titleStart,
      end: titleEnd,
      fade: true,
      shadow: true,
    });
  }

  // ---- Scene 8 — live package prices over the pricing shot ------------------
  if (input.pricing.length > 0) {
    const { start } = sceneBounds(8);
    const pricingSpan = sceneShots[7][0].span;
    const priceStart = round3(start + NARRATION_LEAD);
    const priceEnd = round3(start + pricingSpan);

    let priceBoxH: number;
    let priceBoxY: number;
    let priceTextY = 0;
    let priceLines: { id: string; text: string; y: number }[];
    if (wide) {
      const text = input.pricing.map((p) => `${p.name} ${p.price}`).join("   ·   ");
      priceBoxH = 106;
      priceBoxY = H - 400;
      priceLines = [{ id: "s8-price", text, y: priceBoxY + Math.round((priceBoxH - m.priceSize) / 2) - 4 }];
    } else {
      // One drawtext per line: text_align only exists in FFmpeg 6.1+, and the
      // bundled Linux renderer is FFmpeg 6.0.
      const spacing = 12;
      const lineH = Math.round(m.priceSize * 1.2);
      const totalH = input.pricing.length * lineH + (input.pricing.length - 1) * spacing;
      priceBoxH = totalH + 64;
      priceBoxY = m.captionY - 48 - priceBoxH;
      priceTextY = priceBoxY + 32;
      priceLines = input.pricing.map((p, i) => ({
        id: `s8-price-${i + 1}`,
        text: `${p.name} ${p.price}`,
        y: priceTextY + i * (lineH + spacing),
      }));
    }
    boxes.push(
      { id: "price-box", x: 0, y: priceBoxY, w: W, h: priceBoxH, color: "0x0F0C09@0.86", start: priceStart, end: priceEnd },
      { id: "price-line-top", x: 0, y: priceBoxY, w: W, h: 3, color: "0xC9A65C@0.7", start: priceStart, end: priceEnd },
      {
        id: "price-line-bottom",
        x: 0,
        y: priceBoxY + priceBoxH - 3,
        w: W,
        h: 3,
        color: "0xC9A65C@0.7",
        start: priceStart,
        end: priceEnd,
      },
    );
    for (const line of priceLines) {
      addText({
        id: line.id,
        text: line.text,
        font: "title",
        size: m.priceSize,
        color: GOLD_PRICE,
        x: "(w-text_w)/2",
        y: line.y,
        start: priceStart,
        end: priceEnd,
        fade: true,
      });
    }
  }

  // ---- Captions for every scene --------------------------------------------
  scenes.forEach((scene, index) => {
    const { start, end } = sceneBounds(index + 1);
    const chunks = captionChunks(scene.narration);
    const windowStart = start + NARRATION_LEAD;
    const windowEnd = round3(end - 0.3);
    const weights = chunks.map((chunk) => chunk.length + 4);
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let at = windowStart;
    chunks.forEach((chunk, k) => {
      const span = ((windowEnd - windowStart) * weights[k]) / totalWeight;
      const chunkEnd = k === chunks.length - 1 ? windowEnd : round3(at + span);
      addText({
        id: `cap-${scene.id}-${k + 1}`,
        text: chunk,
        font: "sansSemibold",
        size: m.captionSize,
        color: CAPTION,
        x: "(w-text_w)/2",
        y: m.captionY,
        start: round3(at),
        end: chunkEnd,
        box: { color: "0x14100C@0.66", border: 14 },
      });
      at = chunkEnd;
    });
  });

  // ---- Narration + music -----------------------------------------------------
  const narration = scenes.map((scene, index) => {
    const file = `audio/narration/${options.duration}/${scene.id}-${options.voice}.mp3`;
    assets.add(file);
    return { file, start: round3(starts[index] + NARRATION_LEAD) };
  });

  let music: VideoPlan["music"] = null;
  if (options.music !== "none") {
    const file = `audio/music/${options.music}.mp3`;
    assets.add(file);
    music = { file, volume: MUSIC_VOLUME[options.music] ?? 0.15 };
  }

  for (const image of images) assets.add(image.file);

  return {
    aspect: options.aspect,
    width: W,
    height: H,
    fps,
    total,
    transition: XFADE_SECONDS,
    shots,
    boxes,
    images,
    texts,
    narration,
    music,
    assets: Array.from(assets),
    textFiles,
  };
}

export type FfmpegGraph = { inputs: FfmpegInput[]; filter: string };

export type SceneStage = {
  scene: number;
  start: number;
  span: number;
  duration: number;
  frames: number;
  inputs: FfmpegInput[];
  filter: string;
};

export type RenderStages = {
  scenes: SceneStage[];
  final: FfmpegGraph;
};

export const SCENE_FADE_SECONDS = 0.3;
export const OPEN_FADE_SECONDS = 0.5;
export const CLOSE_FADE_SECONDS = 0.8;
export const FADE_COLOR = "0x14100C";

/**
 * Splits the plan into independent per-scene graphs that each encode a
 * finished clip (intra-scene crossfades, captions, overlays and scene-boundary
 * dips baked in), plus the audio-only mixing graph for the final mux. Scene
 * clips are concatenated with stream copy, so no second video encode happens.
 * All file paths are relative to the render working directory (`a/...` assets,
 * `t/...` text files, `scenes/...` clips).
 */
export function buildRenderStages(plan: VideoPlan): RenderStages {
  const { width: W, height: H, fps, total: D, transition: d } = plan;
  const wide = plan.aspect === "16:9";
  const bw = plan.aspect === "9:16" ? 270 : 320;
  const bh = plan.aspect === "9:16" ? 480 : 320;

  const n = plan.shots.length;
  const shotStarts: number[] = [];
  {
    let cursor = 0;
    for (const shot of plan.shots) {
      shotStarts.push(cursor);
      cursor += shot.span;
    }
  }
  const sceneIds = Array.from(new Set(plan.shots.map((shot) => shot.scene))).sort((a, b) => a - b);
  const firstScene = sceneIds[0];
  const lastScene = sceneIds[sceneIds.length - 1];
  const sceneFirstShotStart = (id: number) => {
    const index = plan.shots.findIndex((shot) => shot.scene === id);
    return index < 0 ? D : shotStarts[index];
  };
  const totalFrames = Math.round(D * fps);

  const scenes: SceneStage[] = sceneIds.map((scene) => {
    const shotIndexes = plan.shots.map((shot, i) => (shot.scene === scene ? i : -1)).filter((i) => i >= 0);
    const firstShotStart = shotStarts[shotIndexes[0]];
    const span = round3(shotIndexes.reduce((sum, i) => sum + plan.shots[i].span, 0));
    const duration = span;
    const nextScene = sceneIds[sceneIds.indexOf(scene) + 1];
    const startFrame = Math.round(firstShotStart * fps);
    const endFrame = nextScene == null ? totalFrames : Math.round(sceneFirstShotStart(nextScene) * fps);
    const frameCount = endFrame - startFrame;

    const inputs: FfmpegInput[] = [];
    const add = (file: string, kind: FfmpegInput["kind"], seconds?: number) => {
      inputs.push({ file, kind, seconds });
      return inputs.length - 1;
    };
    const f: string[] = [];

    shotIndexes.forEach((i) => {
      const shot = plan.shots[i];
      // The 0.8s tail only exists for shots that crossfade into the next shot
      // of the same scene; the last shot of a scene ends on its span.
      const hasNextInScene = i < n - 1 && plan.shots[i + 1].scene === shot.scene;
      const len = round3(shot.span + (hasNextInScene ? d : 0));
      const frames = Math.max(2, Math.round(len * fps));
      const den = frames - 1;
      const out = `b${i}`;
      const file = `a/${shot.file}`;

      if (shot.kind === "clip") {
        const idx = add(file, "clip");
        const slow = (len / shot.take).toFixed(5);
        const timing = `fps=${fps},trim=start=${shot.start}:duration=${shot.take},setpts=(PTS-STARTPTS)*${slow}`;
        if (wide) {
          f.push(
            `[${idx}:v]${timing},scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H},fps=${fps},tpad=stop_mode=clone:stop_duration=1,trim=duration=${len},setpts=PTS-STARTPTS,setsar=1,format=yuv420p,settb=AVTB[${out}]`,
          );
        } else {
          const focusY = shot.focusY ?? 0.42;
          f.push(`[${idx}:v]${timing},split=2[bga${i}][fga${i}]`);
          f.push(
            `[bga${i}]scale=${bw}:${bh}:force_original_aspect_ratio=increase,crop=${bw}:${bh},gblur=sigma=3,scale=${W}:${H}:flags=bicubic,eq=brightness=-0.22:saturation=0.82[bgb${i}]`,
          );
          f.push(`[fga${i}]scale=${W}:-2:flags=lanczos[fgb${i}]`);
          f.push(
            `[bgb${i}][fgb${i}]overlay=x=(${W}-w)/2:y='if(gte(h,${H}),-(h-${H})*${focusY},(${H}-h)/2)',fps=${fps},tpad=stop_mode=clone:stop_duration=1,trim=duration=${len},setpts=PTS-STARTPTS,scale=${W}:${H}:flags=lanczos,setsar=1,format=yuv420p,settb=AVTB[${out}]`,
          );
        }
        return;
      }

      if (shot.kind === "tall" && wide) {
        const idx = add(file, "still");
        f.push(
          `[${idx}:v]loop=loop=-1:size=1:start=0,setpts=N/(${fps}*TB),trim=end_frame=${frames},crop=${W}:${H}:0:'clip((ih-${H})*(${shot.fromY}+(${shot.toY}-${shot.fromY})*min(t/${len},1)),0,ih-${H})',setsar=1,format=yuv420p,settb=AVTB[${out}]`,
        );
        return;
      }

      // Still image (or a tall page in a non-wide aspect), optionally blur-fit.
      const idx = add(file, "still");
      const motion: Motion = shot.kind === "still" ? shot.motion : zoomIn(0.045, 0.5, 0.45);
      const focusY = shot.kind === "tall" ? shot.focusY : motion.yf;
      const { zf, zt, xf, yf, xt, yt } = motion;
      const zExpr = `${zf}+(${zt}-${zf})*on/${den}`;
      const zp = `zoompan=z='${zExpr}':x='(iw-iw/(${zExpr}))*(${xf}+(${xt}-${xf})*on/${den})':y='(ih-ih/(${zExpr}))*(${yf}+(${yt}-${yf})*on/${den})':d=${frames}:s=${W}x${H}:fps=${fps}`;
      const precrop =
        shot.kind === "still" && shot.precrop != null
          ? `crop=w=iw:h='min(ih,trunc(iw*${H}/${W}/2)*2)':x=0:y='(ih-oh)*${shot.precrop}',`
          : "";

      if (wide) {
        f.push(
          `[${idx}:v]${precrop}scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H},${zp},setsar=1,format=yuv420p,settb=AVTB[${out}]`,
        );
      } else {
        f.push(`[${idx}:v]split=2[bga${i}][fga${i}]`);
        f.push(
          `[bga${i}]scale=${bw}:${bh}:force_original_aspect_ratio=increase,crop=${bw}:${bh},gblur=sigma=3,scale=${W}:${H}:flags=bicubic,eq=brightness=-0.22:saturation=0.82[bgb${i}]`,
        );
        f.push(`[fga${i}]scale=${W}:-2:flags=lanczos[fgb${i}]`);
        f.push(
          `[bgb${i}][fgb${i}]overlay=x=(${W}-w)/2:y='if(gte(h,${H}),-(h-${H})*${focusY},(${H}-h)/2)'[fgo${i}]`,
        );
        f.push(`[fgo${i}]${zp},setsar=1,format=yuv420p,settb=AVTB[${out}]`);
      }
    });

    // Crossfade chain inside the scene. Each transition trims both shots around
    // the overlap, blends only the overlap frames (alpha-faded overlay) and
    // concatenates the three pieces. xfade adds a heavy per-frame penalty to
    // the entire stream even outside the transition window.
    let acc = `b${shotIndexes[0]}`;
    let cumulative = 0;
    for (let m = 1; m < shotIndexes.length; m++) {
      cumulative += plan.shots[shotIndexes[m - 1]].span;
      const offset = round3(cumulative);
      const end = round3(offset + d);
      const out = m === shotIndexes.length - 1 ? "vx" : `sx${m}`;
      f.push(`[${acc}]split=2[pa${m}][pt${m}]`);
      f.push(`[pa${m}]trim=end=${offset},setpts=PTS-STARTPTS[pa0${m}]`);
      f.push(`[pt${m}]trim=start=${offset}:end=${end},setpts=PTS-STARTPTS[pt0${m}]`);
      f.push(`[b${shotIndexes[m]}]split=2[nb${m}][nr${m}]`);
      f.push(`[nb${m}]trim=end=${d},setpts=PTS-STARTPTS,format=yuva420p,fade=t=in:st=0:d=${d}:alpha=1[nb0${m}]`);
      f.push(`[nr${m}]trim=start=${d},setpts=PTS-STARTPTS[nr0${m}]`);
      f.push(`[pt0${m}][nb0${m}]overlay=x=0:y=0:format=yuv420[tf${m}]`);
      f.push(`[pa0${m}][tf${m}][nr0${m}]concat=n=3:v=1:a=0,settb=AVTB[${out}]`);
      acc = out;
    }
    let cur = acc;

    // Image overlays are applied once per scene on the finished crossfade, so
    // a full-frame shade costs one pass instead of one per shot.
    plan.images.forEach((img, k) => {
      if (img.start < firstShotStart - 0.001 || img.start >= firstShotStart + span) return;
      const A = round3(Math.max(0, img.start - firstShotStart));
      const B = round3(Math.min(span, img.end - firstShotStart));
      if (B - A <= 0.05) return;
      const idx = add(`a/${img.file}`, "overlay", Math.ceil(span) + 1);
      const ov = `ov${k}`;
      const next = `bo${k}`;
      if (img.role === "shade") {
        f.push(`[${idx}:v]scale=${W}:${H}:flags=bicubic,setsar=1,format=yuva420p[${ov}]`);
        f.push(`[${cur}][${ov}]overlay=x=0:y=0:format=yuv420:shortest=1:enable='between(t,${A},${B})'[${next}]`);
      } else {
        f.push(`[${idx}:v]scale=${img.width}:-2:flags=lanczos,setsar=1,format=yuva420p[${ov}]`);
        f.push(
          `[${cur}][${ov}]overlay=x=(${W}-w)/2:y=${img.y}:format=yuv420:shortest=1:enable='between(t,${A},${B})'[${next}]`,
        );
      }
      cur = next;
    });

    // Boxes and texts are owned by the scene whose nominal span contains them;
    // the crossfade tail must stay free of the next scene's overlays.
    plan.boxes.forEach((box, k) => {
      const A = round3(Math.max(0, box.start - firstShotStart));
      const B = round3(Math.min(span, box.end - firstShotStart));
      if (B - A <= 0.02) return;
      f.push(
        `[${cur}]drawbox=x=${box.x}:y=${box.y}:w=${box.w}:h=${box.h}:color=${box.color}:t=fill:enable='between(t,${A},${B})'[sbx${k}]`,
      );
      cur = `sbx${k}`;
    });

    plan.texts.forEach((t, k) => {
      const A = round3(Math.max(0, t.start - firstShotStart));
      const B = round3(Math.min(span, t.end - firstShotStart));
      if (B - A <= 0.02) return;
      let filter = `drawtext=fontfile=a/${FONT_FILES[t.font]}:textfile=${t.file}:fontsize=${t.size}:fontcolor=0x${t.color}:x=${t.x}:y=${t.y}:enable='between(t,${A},${B})'`;
      if (t.fade) {
        filter += `:alpha='max(0,min(1,if(lt(t,${A}+0.35),(t-${A})/0.35,if(gt(t,${B}-0.25),(${B}-t)/0.25,1))))'`;
      }
      if (t.shadow) filter += `:shadowcolor=black@0.6:shadowx=0:shadowy=3`;
      if (t.box) filter += `:box=1:boxcolor=${t.box.color}:boxborderw=${t.box.border}`;
      f.push(`[${cur}]${filter}[stx${k}]`);
      cur = `stx${k}`;
    });

    // Dip through the brand ink at scene boundaries; the first and last scenes
    // carry the opening and closing fades of the whole advertisement.
    const fadeIn = scene === firstScene ? OPEN_FADE_SECONDS : SCENE_FADE_SECONDS;
    const fadeOut = scene === lastScene ? CLOSE_FADE_SECONDS : SCENE_FADE_SECONDS;
    // The fade reaches full ink on the clip's last kept frame, so the cut to
    // the next scene (which starts in ink) is seamless.
    const closeAt = round3((frameCount - 1) / fps);
    f.push(
      `[${cur}]fade=t=in:st=0:d=${fadeIn}:color=${FADE_COLOR},fade=t=out:st=${round3(Math.max(0, closeAt - fadeOut))}:d=${fadeOut}:color=${FADE_COLOR},setsar=1,format=yuv420p[vscene]`,
    );
    return { scene, start: round3(firstShotStart), span, duration, frames: frameCount, inputs, filter: f.join(";\n") };
  });

  // Final mux mixes the narration cues with the music bed. The rendered scene
  // clips are input 0 (the concat list), so audio inputs are addressed 1..n.
  const finalInputs: FfmpegInput[] = [];
  const addFinal = (file: string) => {
    finalInputs.push({ file, kind: "audio" });
    return finalInputs.length;
  };
  const ff: string[] = [];
  const audioLabels: string[] = [];
  plan.narration.forEach((cue, k) => {
    const idx = addFinal(`a/${cue.file}`);
    const delay = Math.round(cue.start * 1000);
    // Narration is mono 24 kHz. Resample, upmix at unity gain and pin the
    // layouts explicitly: FFmpeg 6.0 cannot negotiate the final mix layout on
    // its own when mono cues meet the stereo music bed.
    ff.push(`[${idx}:a]aresample=48000,pan=stereo|c0=c0|c1=c0,adelay=${delay}:all=1[nar${k}]`);
    audioLabels.push(`nar${k}`);
  });
  if (plan.music) {
    const idx = addFinal(`a/${plan.music.file}`);
    ff.push(
      `[${idx}:a]aresample=48000,atrim=0:${D},asetpts=PTS-STARTPTS,volume=${plan.music.volume},afade=t=in:st=0:d=1.2,afade=t=out:st=${round3(D - 2)}:d=2[music]`,
    );
    audioLabels.push("music");
  }
  ff.push(
    `${audioLabels.map((label) => `[${label}]`).join("")}amix=inputs=${audioLabels.length}:duration=longest:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[aout]`,
  );

  return { scenes, final: { inputs: finalInputs, filter: ff.join(";\n") } };
}
