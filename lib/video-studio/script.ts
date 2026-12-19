export type ScriptScene = { id: string; seconds: number; narration: string };
export type AdScript = {
  brand: string;
  site: string;
  durations: Record<string, { scenes: ScriptScene[] }>;
};

export const SCENE_IDS = ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"] as const;
export const SCENE_COUNT = SCENE_IDS.length;

export function parseAdScript(raw: unknown): AdScript {
  if (!raw || typeof raw !== "object") throw new Error("Advertisement script is invalid.");
  const data = raw as { brand?: unknown; site?: unknown; durations?: unknown };
  if (typeof data.brand !== "string" || typeof data.site !== "string") {
    throw new Error("Advertisement script is invalid.");
  }
  if (!data.durations || typeof data.durations !== "object") {
    throw new Error("Advertisement script has no durations.");
  }
  const durations: AdScript["durations"] = {};
  for (const key of Object.keys(data.durations as Record<string, unknown>)) {
    const entry = (data.durations as Record<string, unknown>)[key] as { scenes?: unknown } | undefined;
    if (!entry || !Array.isArray(entry.scenes)) throw new Error(`Advertisement script for ${key}s is invalid.`);
    const scenes: ScriptScene[] = entry.scenes.map((scene, index) => {
      const s = scene as { id?: unknown; seconds?: unknown; narration?: unknown };
      if (typeof s.id !== "string" || typeof s.seconds !== "number" || typeof s.narration !== "string") {
        throw new Error(`Advertisement script scene ${index + 1} in ${key}s is invalid.`);
      }
      return { id: s.id, seconds: s.seconds, narration: s.narration };
    });
    if (scenes.length !== SCENE_COUNT) {
      throw new Error(`Advertisement script for ${key}s must have ${SCENE_COUNT} scenes.`);
    }
    scenes.forEach((scene, index) => {
      if (scene.id !== SCENE_IDS[index]) {
        throw new Error(`Advertisement script for ${key}s has an unexpected scene order.`);
      }
    });
    durations[key] = { scenes };
  }
  return { brand: data.brand, site: data.site, durations };
}

export function scenesFor(script: AdScript, duration: 60 | 90 | 120): ScriptScene[] {
  const entry = script.durations[String(duration)];
  if (!entry) throw new Error(`Advertisement script has no ${duration}-second version.`);
  return entry.scenes;
}
