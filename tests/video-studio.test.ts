import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseAdScript, scenesFor, SCENE_COUNT, SCENE_IDS } from "@/lib/video-studio/script";
import {
  allocate,
  buildPlan,
  buildRenderStages,
  captionChunks,
  CLOSE_FADE_SECONDS,
  FADE_COLOR,
  NARRATION_LEAD,
  OPEN_FADE_SECONDS,
  SCENE_FADE_SECONDS,
  XFADE_SECONDS,
  type SceneStage,
} from "@/lib/video-studio/timeline";
import {
  AD_ASPECTS,
  AD_ASPECT_KEYS,
  AD_DURATIONS,
  AD_MUSIC_KEYS,
  AD_VOICE_KEYS,
  durationLabel,
  isActiveStatus,
  mediaUrlFor,
  normaliseTitle,
  rowToAdVideo,
  validateAdOptions,
  type AdAspect,
  type AdDuration,
  type AdOptions,
  type PricingEntry,
} from "@/lib/video-studio/types";

const ASSETS = path.join(process.cwd(), "assets", "ad");
const script = parseAdScript(JSON.parse(readFileSync(path.join(ASSETS, "script.json"), "utf8")));

const PRICING: PricingEntry[] = [
  { name: "Classic", price: "₦19,999" },
  { name: "Premium", price: "₦39,999" },
  { name: "Luxury", price: "₦89,999" },
];

function options(overrides: Partial<AdOptions> = {}): AdOptions {
  return { title: "Celebora — Test", duration: 90, aspect: "16:9", voice: "female", music: "warm", ...overrides };
}

describe("video studio request validation", () => {
  it("accepts a complete valid request and normalises the title", () => {
    const parsed = validateAdOptions({
      title: "  Celebora   autumn   campaign ",
      duration: 90,
      aspect: "9:16",
      voice: "male",
      music: "elegant",
    });
    expect(parsed).toEqual({
      ok: true,
      options: { title: "Celebora autumn campaign", duration: 90, aspect: "9:16", voice: "male", music: "elegant" },
    });
  });

  it("rejects missing or invalid fields with clear messages", () => {
    expect(validateAdOptions(null).ok).toBe(false);
    expect(validateAdOptions({ ...options(), title: "   " }).ok).toBe(false);
    expect(validateAdOptions({ ...options(), title: "x".repeat(101) }).ok).toBe(false);
    expect(validateAdOptions({ ...options(), duration: 45 }).ok).toBe(false);
    expect(validateAdOptions({ ...options(), aspect: "4:3" }).ok).toBe(false);
    expect(validateAdOptions({ ...options(), voice: "robot" }).ok).toBe(false);
    expect(validateAdOptions({ ...options(), music: "jazz" }).ok).toBe(false);
    for (const duration of AD_DURATIONS) {
      expect(validateAdOptions({ ...options(), duration }).ok).toBe(true);
    }
    for (const aspect of AD_ASPECT_KEYS) {
      expect(validateAdOptions({ ...options(), aspect }).ok).toBe(true);
    }
    for (const voice of AD_VOICE_KEYS) {
      expect(validateAdOptions({ ...options(), voice }).ok).toBe(true);
    }
    for (const music of AD_MUSIC_KEYS) {
      expect(validateAdOptions({ ...options(), music }).ok).toBe(true);
    }
  });

  it("limits titles to 100 characters and collapses whitespace", () => {
    expect(normaliseTitle("  a   b  ")).toBe("a b");
    expect(normaliseTitle("x".repeat(100))).toHaveLength(100);
    expect(normaliseTitle("x".repeat(101))).toBeNull();
    expect(normaliseTitle(42)).toBeNull();
  });

  it("maps database rows and builds admin-only media URLs", () => {
    const row = rowToAdVideo({
      id: "0b0f7d2e-1111-4222-8333-444455556666",
      title: "Launch",
      status: "ready",
      progress: 100,
      stage: "Ready",
      error: null,
      duration_seconds: 60,
      aspect: "16:9",
      width: 1920,
      height: 1080,
      fps: 25,
      voice: "female",
      music: "warm",
      storage_path: "ad-videos/x.mp4",
      file_size: 12345678,
      created_by_email: "admin@example.com",
      created_at: "2026-12-19T10:00:00.000Z",
      started_at: null,
      completed_at: "2026-12-19T10:02:00.000Z",
    });
    expect(row.durationSeconds).toBe(60);
    expect(row.fileSize).toBe(12345678);
    expect(row.aspect).toBe("16:9");
    expect(isActiveStatus(row.status)).toBe(false);
    expect(isActiveStatus("rendering")).toBe(true);
    expect(isActiveStatus("queued")).toBe(true);
    expect(mediaUrlFor(row.id)).toBe(`/api/admin/video-studio/${row.id}/media`);
    expect(mediaUrlFor(row.id, true)).toBe(`/api/admin/video-studio/${row.id}/media?download=1`);
    expect(durationLabel(90)).toBe("1:30");
    expect(durationLabel(120)).toBe("2:00");
  });
});

describe("advertisement script and assets", () => {
  it("covers 60, 90 and 120 seconds with eight scenes whose slots match the duration", () => {
    for (const duration of AD_DURATIONS) {
      const scenes = scenesFor(script, duration);
      expect(scenes).toHaveLength(SCENE_COUNT);
      expect(scenes.map((scene) => scene.id)).toEqual([...SCENE_IDS]);
      const total = scenes.reduce((sum, scene) => sum + scene.seconds, 0);
      expect(total).toBeCloseTo(duration, 2);
      for (const scene of scenes) {
        expect(scene.seconds).toBeGreaterThan(0);
        expect(scene.narration.length).toBeGreaterThan(0);
      }
    }
  });

  it("ships narration for every duration, scene and voice plus both music beds", () => {
    for (const duration of AD_DURATIONS) {
      for (const voice of AD_VOICE_KEYS) {
        for (const sceneId of SCENE_IDS) {
          const file = path.join(ASSETS, "audio", "narration", String(duration), `${sceneId}-${voice}.mp3`);
          expect(existsSync(file), file).toBe(true);
        }
      }
    }
    for (const music of ["warm", "elegant"]) {
      expect(existsSync(path.join(ASSETS, "audio", "music", `${music}.mp3`))).toBe(true);
    }
  });

  it("rejects a malformed script", () => {
    expect(() => parseAdScript(null)).toThrow();
    expect(() => parseAdScript({ brand: "Celebora", site: "celebora.com.ng", durations: {} })).not.toThrow();
    expect(() =>
      parseAdScript({ brand: "Celebora", site: "celebora.com.ng", durations: { "60": { scenes: [] } } }),
    ).toThrow();
  });
});

describe("caption chunking", () => {
  it("splits narration into short readable chunks without losing words", () => {
    for (const duration of AD_DURATIONS) {
      for (const scene of scenesFor(script, duration)) {
        const chunks = captionChunks(scene.narration);
        expect(chunks.length).toBeGreaterThan(0);
        expect(chunks.join(" ")).toBe(scene.narration.replace(/\s+/g, " ").trim());
        for (const chunk of chunks) {
          expect(chunk.split(" ").length).toBeLessThanOrEqual(6);
          expect(chunk.length).toBeLessThanOrEqual(44);
        }
      }
    }
  });

  it("handles a single long word gracefully", () => {
    expect(captionChunks("Supercalifragilisticexpialidocious")).toEqual(["Supercalifragilisticexpialidocious"]);
  });
});

describe("timeline allocation", () => {
  it("shares a slot proportionally when nothing is capped", () => {
    expect(allocate(10, [{ weight: 0.5 }, { weight: 0.3 }, { weight: 0.2 }])).toEqual([5, 3, 2]);
  });

  it("fixes capped shots and redistributes the remainder", () => {
    const spans = allocate(8, [{ weight: 0.4, cap: 1.65 }, { weight: 0.6 }]);
    expect(spans[0]).toBeCloseTo(1.65, 3);
    expect(spans[1]).toBeCloseTo(6.35, 3);
    expect(spans.reduce((a, b) => a + b, 0)).toBeCloseTo(8, 5);
  });

  it("keeps spans summing exactly to the slot for every scene", () => {
    for (const duration of AD_DURATIONS) {
      for (const aspect of AD_ASPECT_KEYS) {
        const plan = buildPlan({ options: options({ duration, aspect }), script, pricing: PRICING });
        for (const scene of scenesFor(script, duration)) {
          const sceneSpans = plan.shots.filter(
            (shot) => shot.scene === SCENE_IDS.indexOf(scene.id as (typeof SCENE_IDS)[number]) + 1,
          );
          const sum = sceneSpans.reduce((total, shot) => total + shot.span, 0);
          expect(sum).toBeCloseTo(scene.seconds, 2);
          for (const shot of sceneSpans) expect(shot.span).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe("plan and filter graph", () => {
  const combos: Array<{ duration: AdDuration; aspect: AdAspect }> = [
    { duration: 60, aspect: "16:9" },
    { duration: 90, aspect: "16:9" },
    { duration: 90, aspect: "9:16" },
    { duration: 120, aspect: "1:1" },
  ];

  it("produces a plan for every aspect and duration with exact totals", () => {
    for (const { duration, aspect } of combos) {
      const plan = buildPlan({ options: options({ duration, aspect }), script, pricing: PRICING });
      const dims = AD_ASPECTS[aspect];
      expect(plan.width).toBe(dims.width);
      expect(plan.height).toBe(dims.height);
      expect(plan.fps).toBe(25);
      expect(plan.total).toBe(duration);
      expect(plan.transition).toBe(XFADE_SECONDS);
      expect(plan.shots.reduce((sum, shot) => sum + shot.span, 0)).toBeCloseTo(duration, 2);
      expect(plan.narration).toHaveLength(SCENE_COUNT);
      expect(plan.music).not.toBeNull();
      expect(plan.shots[0].file).toBe("scenes/wedding-prep.jpg");
      expect(plan.shots[plan.shots.length - 1].file).toBe("cards/endcard.png");
    }
  });

  it("narrates each scene from its start and can omit music", () => {
    const plan = buildPlan({ options: options({ duration: 60, music: "none" }), script, pricing: PRICING });
    expect(plan.music).toBeNull();
    const scenes = scenesFor(script, 60);
    let cursor = 0;
    plan.narration.forEach((cue, index) => {
      expect(cue.start).toBeCloseTo(cursor + NARRATION_LEAD, 3);
      expect(cue.file).toBe(`audio/narration/60/${SCENE_IDS[index]}-female.mp3`);
      cursor += scenes[index].seconds;
    });
    const { scenes: stages, final } = buildRenderStages(
      buildPlan({ options: options({ duration: 60, music: "none" }), script, pricing: PRICING }),
    );
    expect(final.inputs.some((input) => input.file.includes("music"))).toBe(false);
    expect(final.inputs.every((input) => !input.file.includes("/audio/narration/") || input.kind === "audio")).toBe(true);
    expect(stages).toHaveLength(SCENE_COUNT);
  });

  it("includes the required on-screen copy, captions and live pricing", () => {
    const plan = buildPlan({ options: options({ duration: 90 }), script, pricing: PRICING });
    const copy = plan.texts.map((text) => text.text);
    for (const required of [
      "Every Special Moment",
      "Deserves to Be Remembered.",
      "INTRODUCING CELEBORA",
      "One Celebration.",
      "One Beautiful Website.",
      "Memories That Last.",
      "The Celebration May End.",
      "The Memories Live On.",
      "Classic ₦19,999   ·   Premium ₦39,999   ·   Luxury ₦89,999",
    ]) {
      expect(copy).toContain(required);
    }
    expect(copy.some((text) => text.includes("20,000"))).toBe(false);
    const captions = plan.texts.filter((text) => text.id.startsWith("cap-"));
    expect(captions.length).toBeGreaterThan(20);
    for (const text of plan.texts) {
      expect(plan.textFiles.find((file) => file.path === text.file)?.content).toBe(text.text);
      expect(text.end).toBeGreaterThan(text.start);
      expect(text.start).toBeGreaterThanOrEqual(0);
      expect(text.end).toBeLessThanOrEqual(plan.total + 0.001);
    }
  });

  it("stacks the price lines for vertical and square videos", () => {
    for (const aspect of ["9:16", "1:1"] as AdAspect[]) {
      const plan = buildPlan({ options: options({ duration: 60, aspect }), script, pricing: PRICING });
      const lines = plan.texts.filter((text) => text.id.startsWith("s8-price-"));
      expect(lines.map((line) => line.text)).toEqual([
        "Classic ₦19,999",
        "Premium ₦39,999",
        "Luxury ₦89,999",
      ]);
      for (const [index, line] of lines.entries()) {
        expect(line.x).toBe("(w-text_w)/2");
        expect(line.start).toBe(lines[0].start);
        expect(line.end).toBe(lines[0].end);
        if (index > 0) expect(line.y).toBeGreaterThan(lines[index - 1].y + line.size);
      }
      const captionY = plan.texts.find((text) => text.id.startsWith("cap-"))!.y;
      expect(lines[lines.length - 1].y + lines[lines.length - 1].size < captionY).toBe(true);
      // The bundled Linux renderer is FFmpeg 6.0, which predates drawtext's
      // text_align option, so the graph must never rely on it.
      const priceStage = buildRenderStages(plan).scenes.find((stage) => stage.scene === 8)!;
      expect(priceStage.filter).not.toContain("text_align");
      expect(priceStage.filter.match(/drawtext=fontfile=[^;]*?y=/g)?.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("references only assets that exist on disk", () => {
    for (const { duration, aspect } of combos) {
      const plan = buildPlan({ options: options({ duration, aspect }), script, pricing: PRICING });
      for (const asset of plan.assets) {
        expect(existsSync(path.join(ASSETS, asset)), asset).toBe(true);
      }
      for (const file of ["fonts/Fraunces-SemiBold.ttf", "fonts/Fraunces-Italic.ttf", "fonts/Manrope-Bold.ttf", "fonts/Manrope-SemiBold.ttf"]) {
        expect(plan.assets).toContain(file);
      }
    }
  });

  it("splits the video into per-scene graphs and a final assembly graph", () => {
    for (const { duration, aspect } of combos) {
      const plan = buildPlan({ options: options({ duration, aspect }), script, pricing: PRICING });
      const { scenes: stages, final } = buildRenderStages(plan);
      expect(stages).toHaveLength(SCENE_COUNT);

      let cursor = 0;
      let cursorFrames = 0;
      stages.forEach((stage, stageIndex) => {
        const sceneShots = plan.shots.filter((shot) => shot.scene === stage.scene);
        expect(sceneShots.length).toBeGreaterThan(0);
        const span = sceneShots.reduce((sum, shot) => sum + shot.span, 0);
        expect(stage.start).toBeCloseTo(cursor, 2);
        expect(stage.span).toBeCloseTo(span, 2);
        expect(stage.duration).toBeCloseTo(span, 2);
        expect(stage.frames).toBe(Math.round((cursor + span) * 25) - Math.round(cursor * 25));
        cursorFrames += stage.frames;
        expect(stage.frames).toBeGreaterThan(2);
        cursor += span;

        const transitions = [...stage.filter.matchAll(/\[pt\d+\]trim=start=([\d.]+):end=([\d.]+),setpts=PTS-STARTPTS/g)];
        expect(transitions).toHaveLength(sceneShots.length - 1);
        transitions.forEach((match, index) => {
          const expected = sceneShots.slice(0, index + 1).reduce((sum, shot) => sum + shot.span, 0);
          expect(Number(match[1])).toBeCloseTo(expected, 2);
          expect(Number(match[2])).toBeCloseTo(expected + XFADE_SECONDS, 2);
        });
        expect(stage.filter).toContain(`fade=t=in:st=0:d=${XFADE_SECONDS}:alpha=1`);
        expect(stage.filter).not.toContain("xfade");
        expect(stage.filter).toContain("[vscene]");
        expect(stage.filter).not.toContain("[aout]");
        expect(stage.inputs.every((input) => input.kind !== "audio")).toBe(true);

        // Scene-boundary dips are baked into each clip; the opening and closing
        // fades belong to the first and last scenes.
        const fadeIn = stageIndex === 0 ? OPEN_FADE_SECONDS : SCENE_FADE_SECONDS;
        const fadeOut = stageIndex === stages.length - 1 ? CLOSE_FADE_SECONDS : SCENE_FADE_SECONDS;
        const closeAt = Math.round(((stage.frames - 1) / 25) * 1000) / 1000;
        expect(stage.filter).toContain(
          `fade=t=in:st=0:d=${fadeIn}:color=${FADE_COLOR},fade=t=out:st=${Math.round((closeAt - fadeOut) * 1000) / 1000}:d=${fadeOut}:color=${FADE_COLOR},setsar=1,format=yuv420p[vscene]`,
        );

        // Blur-fit branches rescale differently sized sources, so every shot
        // output must normalise SAR before the crossfade concat.
        const shotOutputs = [...stage.filter.matchAll(/settb=AVTB\[b\d+\]/g)];
        expect(shotOutputs.length).toBe(sceneShots.length);
        for (const match of shotOutputs) {
          expect(stage.filter.slice((match.index ?? 0) - 25, match.index)).toBe(",setsar=1,format=yuv420p,");
        }

        // Every box and text window inside this scene's nominal span is shifted to local time.
        const boxes = plan.boxes.filter((box) => box.end - stage.start > 0.03 && box.start < stage.start + stage.span - 0.02);
        const drawboxes = [...stage.filter.matchAll(/drawbox=x=(\d+):y=(\d+):w=(\d+):h=(\d+)/g)];
        expect(drawboxes).toHaveLength(boxes.length);
        for (const box of boxes) {
          const A = Math.round(Math.max(0, box.start - stage.start) * 1000) / 1000;
          const B = Math.round(Math.min(stage.span, box.end - stage.start) * 1000) / 1000;
          expect(stage.filter).toContain(
            `drawbox=x=${box.x}:y=${box.y}:w=${box.w}:h=${box.h}:color=${box.color}:t=fill:enable='between(t,${A},${B})'`,
          );
        }
        const texts = plan.texts.filter((text) => text.end - stage.start > 0.03 && text.start < stage.start + stage.span - 0.02);
        const drawtexts = [...stage.filter.matchAll(/drawtext=/g)];
        expect(drawtexts).toHaveLength(texts.length);
        for (const text of texts) {
          expect(stage.filter).toContain(`textfile=${text.file}`);
        }
      });
      expect(cursor).toBeCloseTo(duration, 2);
      expect(cursorFrames).toBe(duration * 25);
      expect(stages.reduce((sum, stage) => sum + stage.filter.split("drawtext=").length - 1, 0)).toBe(plan.texts.length);
      expect(stages.reduce((sum, stage) => sum + stage.filter.split("drawbox=").length - 1, 0)).toBe(plan.boxes.length);

      const joined = stages.map((stage) => stage.filter).join("\n");
      const allInputs = stages.flatMap((stage) => stage.inputs);
      expect(allInputs.some((input) => (input.kind as string) === "loop")).toBe(false);
      const overlayInputs = allInputs.filter((input) => input.kind === "overlay");
      expect(overlayInputs.length).toBeGreaterThanOrEqual(plan.images.length);
      for (const input of overlayInputs) {
        expect(plan.images.some((img) => `a/${img.file}` === input.file), input.file).toBe(true);
      }
      for (const img of plan.images) {
        expect(overlayInputs.some((input) => input.file === `a/${img.file}`), img.file).toBe(true);
      }
      expect(joined).toContain("format=yuva420p");
      expect(joined).toContain("overlay=x=0:y=0:format=yuv420");

      // Every crossfade happens between shots inside a scene; scene boundaries
      // are dips baked into the clips.
      const shotCount = plan.shots.length;
      const sceneTransitions = joined.match(/concat=n=3:v=1:a=0/g) ?? [];
      expect(sceneTransitions).toHaveLength(shotCount - SCENE_COUNT);
      expect(joined).not.toContain("xfade");
      expect(final.filter).not.toContain("xfade");
      expect(final.filter).not.toContain("[vout]");
      expect(final.inputs.every((input) => input.kind === "audio")).toBe(true);

      for (const shot of plan.shots) {
        if (shot.kind === "still") {
          expect(joined).toContain(`zoompan=z='${shot.motion.zf}+(${shot.motion.zt}-${shot.motion.zf})*on/`);
        }
      }
      if (aspect === "16:9") {
        expect(joined).toContain("loop=loop=-1:size=1:start=0,setpts=N/(25*TB)");
        expect(joined).toContain("crop=1920:1080:0:'clip((ih-1080)");
        expect(joined).toContain("crop=w=iw:h='min(ih,trunc(iw*1080/1920/2)*2)':x=0:y='(ih-oh)*0.5'");
        expect(joined).not.toContain("gblur");
      }

      // Final mux: audio-only graph; narration cues are 1-based because the
      // concat list is input 0.
      plan.narration.forEach((cue, k) => {
        expect(final.filter).toContain(
          `[${k + 1}:a]aresample=48000,pan=stereo|c0=c0|c1=c0,adelay=${Math.round(cue.start * 1000)}:all=1[nar${k}]`,
        );
      });
      if (plan.music) {
        expect(final.filter).toContain(
          `[${plan.narration.length + 1}:a]aresample=48000,atrim=0:${duration},asetpts=PTS-STARTPTS,volume=${plan.music.volume}`,
        );
      } else {
        expect(final.inputs.some((input) => input.file.includes("music"))).toBe(false);
      }
      expect(final.filter).toContain(`amix=inputs=${plan.narration.length + (plan.music ? 1 : 0)}`);
      expect(final.filter).toContain("loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[aout]");
      for (const input of final.inputs) {
        if (input.file.startsWith("a/")) {
          expect(existsSync(path.join(ASSETS, input.file.slice(2))), input.file).toBe(true);
        }
      }
    }
  });

  it("uses blur-fit compositing for vertical and square stills", () => {
    for (const aspect of ["9:16", "1:1"] as AdAspect[]) {
      const stages = buildRenderStages(buildPlan({ options: options({ aspect }), script, pricing: PRICING }));
      const frames = stages.scenes.map((stage: SceneStage) => stage.filter).join("\n");
      expect(frames).toContain("gblur=sigma=3");
      expect(frames).toContain("overlay=x=(1080-w)/2");
    }
    const wide = buildRenderStages(buildPlan({ options: options({ aspect: "16:9" }), script, pricing: PRICING }))
      .scenes.map((stage) => stage.filter)
      .join("\n");
    expect(wide).not.toContain("gblur");
    expect(wide).toContain("crop=1920:1080:0:'clip((ih-1080)");
  });
});
