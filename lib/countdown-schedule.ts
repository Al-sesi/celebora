/**
 * Timezone-aware multi-event schedule logic shared by the live countdown, the
 * downloadable countdown graphic and the past/upcoming checks across the site.
 *
 * Owners enter event dates as YYYY-MM-DD and times as HH:MM wall-clock values
 * (there is no per-project timezone field on the platform), so every value is
 * interpreted in the celebration's timezone, Africa/Lagos (WAT, UTC+1, no
 * daylight saving). That keeps the countdown identical for visitors in any
 * device timezone and for the server.
 */

export const CELEBRATION_TIME_ZONE = "Africa/Lagos";
const CELEBRATION_UTC_OFFSET_MINUTES = 60;
const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/;

export type CountdownEvent = {
  id: string;
  name: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  /** Display venue line (event venue/address, falling back to the celebration venue). */
  venue: string;
  imageUrl: string;
  sortOrder: number;
};

export type CountdownSchedule = {
  timeZone: typeof CELEBRATION_TIME_ZONE;
  events: CountdownEvent[];
  fallback: { date: string | null; venueLine: string };
  photos: { hero: string; gallery: string; background: string };
};

export type CountdownSelection =
  | { status: "event"; event: CountdownEvent; startMs: number; endMs: number; phase: "upcoming" | "live" }
  | { status: "fallback"; date: string; startMs: number; endMs: number; phase: "upcoming" | "live" }
  | { status: "complete" }
  | { status: "none" };

/** Parses an HH:MM (or HH:MM:SS) clock value into minutes after midnight, or null when absent/invalid. */
export function parseClockMinutes(time: string | null | undefined): number | null {
  const text = (time ?? "").trim();
  if (!text) return null;
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?/.exec(text);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function parseDateParts(date: string | null | undefined): { y: number; m: number; d: number } | null {
  const match = DATE_RE.exec((date ?? "").trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return null;
  return { y, m, d };
}

/** Epoch milliseconds of a celebration-local wall-clock date/time. Missing/invalid time means 00:00. */
export function celebrationMs(date: string | null | undefined, time?: string | null): number | null {
  const parts = parseDateParts(date);
  if (!parts) return null;
  const minutes = parseClockMinutes(time) ?? 0;
  const wall = Date.UTC(parts.y, parts.m - 1, parts.d, 0, 0, 0, 0) + minutes * MINUTE_MS;
  return wall - CELEBRATION_UTC_OFFSET_MINUTES * MINUTE_MS;
}

/** Epoch milliseconds of the last instant (23:59:59.999) of a celebration-local date. */
export function endOfCelebrationDayMs(date: string | null | undefined): number | null {
  const start = celebrationMs(date, null);
  return start === null ? null : start + DAY_MS - 1;
}

/** YYYY-MM-DD of the instant `nowMs` in the celebration timezone. */
export function celebrationDateKey(nowMs: number): string {
  const shifted = new Date(nowMs + CELEBRATION_UTC_OFFSET_MINUTES * MINUTE_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Current celebration-local date (YYYY-MM-DD). */
export function celebrationToday(nowMs: number = Date.now()): string {
  return celebrationDateKey(nowMs);
}

/** Current epoch milliseconds; kept behind a helper so components can seed clocks without reading the wall clock inline. */
export function currentTimeMs(): number {
  return Date.now();
}

type TimedEvent = { event: CountdownEvent; startMs: number; explicitEndMs: number | null };

function timeline(events: CountdownEvent[]): TimedEvent[] {
  const timed: TimedEvent[] = [];
  for (const event of events) {
    const startMs = celebrationMs(event.date, event.startTime);
    if (startMs === null) continue;
    const explicitEndMs = event.endTime ? celebrationMs(event.date, event.endTime) : null;
    timed.push({ event, startMs, explicitEndMs });
  }
  timed.sort((a, b) => a.startMs - b.startMs || a.event.sortOrder - b.event.sortOrder || a.event.id.localeCompare(b.event.id));
  return timed;
}

/**
 * Resolves which event is active at `nowMs`.
 *
 * - Events are ordered by their actual start date/time, never by entry order.
 * - An event with `end_time` stays active until that end (an end at or before
 *   the start is treated as running past midnight).
 * - An event without `end_time` runs until the next scheduled event starts, or
 *   to the end of its calendar day when nothing else follows that day.
 * - An event without any time covers its whole calendar day.
 * - The active event is the earliest one that has not yet ended. When it has
 *   started but not ended its phase is "live"; when every event has ended the
 *   schedule is "complete"; with no dated events and no date it is "none".
 */
export function resolveCountdown(schedule: CountdownSchedule, nowMs: number): CountdownSelection {
  const timed = timeline(schedule.events);
  if (timed.length > 0) {
    for (let i = 0; i < timed.length; i += 1) {
      const item = timed[i];
      const dayEnd = endOfCelebrationDayMs(item.event.date) ?? item.startMs + DAY_MS - 1;
      let endMs: number;
      if (item.explicitEndMs !== null) {
        endMs = item.explicitEndMs;
        if (endMs <= item.startMs) endMs += DAY_MS;
      } else {
        const nextStart = timed[i + 1]?.startMs;
        endMs = nextStart !== undefined && nextStart > item.startMs ? Math.min(nextStart, dayEnd) : dayEnd;
      }
      if (endMs > nowMs) {
        return {
          status: "event",
          event: item.event,
          startMs: item.startMs,
          endMs,
          phase: nowMs < item.startMs ? "upcoming" : "live",
        };
      }
    }
    return { status: "complete" };
  }

  const fallbackDate = schedule.fallback.date;
  if (!fallbackDate) return { status: "none" };
  const startMs = celebrationMs(fallbackDate, null);
  if (startMs === null) return { status: "none" };
  const endMs = startMs + DAY_MS - 1;
  if (endMs <= nowMs) return { status: "complete" };
  return {
    status: "fallback",
    date: fallbackDate,
    startMs,
    endMs,
    phase: nowMs < startMs ? "upcoming" : "live",
  };
}

/** True once every scheduled event (or the single celebration date) is over. */
export function isCelebrationOver(
  contentDate: string | null | undefined,
  events: Array<{
    id?: string | null;
    event_date?: string | null;
    start_time?: string | null;
    end_time?: string | null;
    sort_order?: number | null;
  }>,
  nowMs: number = Date.now(),
): boolean {
  const schedule: CountdownSchedule = {
    timeZone: CELEBRATION_TIME_ZONE,
    events: events.map((event, index) => ({
      id: event.id ?? `event-${index}`,
      name: "",
      date: event.event_date ?? "",
      startTime: event.start_time ?? null,
      endTime: event.end_time ?? null,
      venue: "",
      imageUrl: "",
      sortOrder: typeof event.sort_order === "number" ? event.sort_order : index,
    })),
    fallback: { date: (contentDate ?? "").trim() || null, venueLine: "" },
    photos: { hero: "", gallery: "", background: "" },
  };
  return resolveCountdown(schedule, nowMs).status === "complete";
}
