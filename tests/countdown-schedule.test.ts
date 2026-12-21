import { describe, expect, it } from "vitest";
import {
  buildCountdownBrief,
  buildCountdownSchedule,
  countdownDesignAt,
} from "@/lib/countdown";
import {
  CELEBRATION_TIME_ZONE,
  celebrationDateKey,
  celebrationMs,
  endOfCelebrationDayMs,
  isCelebrationOver,
  parseClockMinutes,
  resolveCountdown,
  type CountdownEvent,
  type CountdownSchedule,
} from "@/lib/countdown-schedule";
import { buildDemoSite } from "@/lib/demo";
import { formatEventDate } from "@/lib/format";
import { getTemplate } from "@/lib/templates";
import type { ProjectEvent, SiteRenderData } from "@/lib/types";

const DAY_MS = 86_400_000;

function scheduleOf(
  events: Array<Partial<CountdownEvent> & { id: string; date: string }>,
  fallbackDate: string | null = null,
): CountdownSchedule {
  return {
    timeZone: CELEBRATION_TIME_ZONE,
    events: events.map((event, index) => ({
      name: event.name ?? event.id,
      startTime: event.startTime ?? null,
      endTime: event.endTime ?? null,
      venue: event.venue ?? "",
      imageUrl: event.imageUrl ?? "",
      sortOrder: event.sortOrder ?? index,
      ...event,
    })),
    fallback: { date: fallbackDate, venueLine: "" },
    photos: { hero: "", gallery: "", background: "" },
  };
}

function at(date: string, time?: string | null): number {
  const ms = celebrationMs(date, time);
  if (ms === null) throw new Error(`Invalid test instant: ${date} ${time ?? ""}`);
  return ms;
}

function eventOf(partial: Partial<ProjectEvent> & { id: string; name: string }): ProjectEvent {
  return {
    project_id: "p",
    event_date: null,
    start_time: null,
    end_time: null,
    venue: null,
    address: null,
    description: null,
    dress_code: null,
    image_url: null,
    sort_order: 0,
    ...partial,
  };
}

// Thursday 4 March 2027, Friday 5 March 2027 and Saturday 6 March 2027.
const THU = "2027-03-04";
const FRI = "2027-03-05";
const SAT = "2027-03-06";
const SUN_START = at("2027-03-07", "00:00");

const WEEKEND = scheduleOf([
  { id: "health", name: "Health Talk", date: THU, startTime: "10:00", endTime: "12:00", venue: "Community Hall" },
  { id: "picnic", name: "Picnic", date: FRI, startTime: "12:00", endTime: "17:00", venue: "Riverside Park" },
  { id: "nikkah", name: "Nikkah", date: SAT, startTime: "14:00", endTime: "18:00", venue: "Central Mosque" },
]);

describe("celebration time helpers (Africa/Lagos, UTC+1)", () => {
  it("interprets wall-clock dates and times in the celebration timezone", () => {
    expect(CELEBRATION_TIME_ZONE).toBe("Africa/Lagos");
    expect(celebrationMs("2027-01-15", "10:00")).toBe(Date.UTC(2027, 0, 15, 9, 0, 0));
    expect(celebrationMs("2027-01-15", null)).toBe(Date.UTC(2027, 0, 14, 23, 0, 0));
    expect(celebrationMs("2027-01-15", "10:00:30")).toBe(Date.UTC(2027, 0, 15, 9, 0, 0));
    expect(celebrationMs("2027-01-15", "00:00")).toBe(celebrationMs("2027-01-15", null));
    expect(endOfCelebrationDayMs("2027-01-15")).toBe(at("2027-01-15") + DAY_MS - 1);
  });

  it("treats missing or malformed times as midnight and rejects impossible dates", () => {
    expect(celebrationMs("2027-01-15", "")).toBe(celebrationMs("2027-01-15", null));
    expect(celebrationMs("2027-01-15", "not-a-time")).toBe(celebrationMs("2027-01-15", null));
    expect(celebrationMs("2027-02-30", "10:00")).toBeNull();
    expect(celebrationMs("not-a-date", "10:00")).toBeNull();
    expect(celebrationMs("", null)).toBeNull();
    expect(celebrationMs(null, "10:00")).toBeNull();
  });

  it("parses clock values and derives celebration-local date keys", () => {
    expect(parseClockMinutes("09:05")).toBe(545);
    expect(parseClockMinutes("9:05")).toBe(545);
    expect(parseClockMinutes("23:59:59")).toBe(1439);
    expect(parseClockMinutes("24:00")).toBeNull();
    expect(parseClockMinutes("10:60")).toBeNull();
    expect(parseClockMinutes("")).toBeNull();
    expect(parseClockMinutes(null)).toBeNull();

    // 23:30 UTC is already 00:30 the next day in Lagos.
    expect(celebrationDateKey(Date.UTC(2027, 0, 14, 23, 30, 0))).toBe("2027-01-15");
    expect(celebrationDateKey(Date.UTC(2027, 0, 14, 22, 59, 59))).toBe("2027-01-14");
  });
});

describe("resolveCountdown multi-event schedule", () => {
  it("selects the first upcoming event by actual date and time before the celebration", () => {
    const selection = resolveCountdown(WEEKEND, at("2027-03-03", "12:00"));
    expect(selection).toMatchObject({ status: "event", phase: "upcoming" });
    if (selection.status !== "event") return;
    expect(selection.event.id).toBe("health");
    expect(selection.event.name).toBe("Health Talk");
    expect(selection.event.date).toBe(THU);
    expect(selection.event.startTime).toBe("10:00");
    expect(selection.event.venue).toBe("Community Hall");
    expect(selection.startMs).toBe(at(THU, "10:00"));
    expect(selection.endMs).toBe(at(THU, "12:00"));
  });

  it("shows the active event as live while it runs and moves on once it ends", () => {
    const live = resolveCountdown(WEEKEND, at(THU, "10:30"));
    expect(live).toMatchObject({ status: "event", phase: "live" });
    if (live.status === "event") expect(live.event.id).toBe("health");

    // Exactly at the end time Thursday's event has ended, so Friday's Picnic is next.
    const afterThu = resolveCountdown(WEEKEND, at(THU, "12:00"));
    expect(afterThu).toMatchObject({ status: "event", phase: "upcoming" });
    if (afterThu.status === "event") {
      expect(afterThu.event.id).toBe("picnic");
      expect(afterThu.event.name).toBe("Picnic");
      expect(afterThu.event.date).toBe(FRI);
      expect(afterThu.startMs).toBe(at(FRI, "12:00"));
    }

    const friLive = resolveCountdown(WEEKEND, at(FRI, "15:00"));
    expect(friLive.status === "event" && friLive.phase).toBe("live");
    expect(friLive.status === "event" && friLive.event.id).toBe("picnic");

    const afterFri = resolveCountdown(WEEKEND, at(FRI, "17:00"));
    expect(afterFri).toMatchObject({ status: "event", phase: "upcoming" });
    if (afterFri.status === "event") {
      expect(afterFri.event.id).toBe("nikkah");
      expect(afterFri.event.name).toBe("Nikkah");
    }

    const satLive = resolveCountdown(WEEKEND, at(SAT, "15:00"));
    expect(satLive.status === "event" && satLive.phase).toBe("live");
    expect(satLive.status === "event" && satLive.event.id).toBe("nikkah");
  });

  it("reports completion once every scheduled event has ended", () => {
    expect(resolveCountdown(WEEKEND, at(SAT, "18:00"))).toEqual({ status: "complete" });
    expect(resolveCountdown(WEEKEND, at("2027-03-07", "00:00"))).toEqual({ status: "complete" });
    expect(resolveCountdown(WEEKEND, at("2027-06-01", "09:00"))).toEqual({ status: "complete" });
  });

  it("orders events by schedule, never by entry order", () => {
    const shuffled = scheduleOf([
      { id: "nikkah", name: "Nikkah", date: SAT, startTime: "14:00", endTime: "18:00", sortOrder: 0 },
      { id: "picnic", name: "Picnic", date: FRI, startTime: "12:00", endTime: "17:00", sortOrder: 1 },
      { id: "health", name: "Health Talk", date: THU, startTime: "10:00", endTime: "12:00", sortOrder: 2 },
    ]);
    const before = resolveCountdown(shuffled, at("2027-03-03", "12:00"));
    expect(before.status === "event" && before.event.id).toBe("health");
    const afterThu = resolveCountdown(shuffled, at(THU, "13:00"));
    expect(afterThu.status === "event" && afterThu.event.id).toBe("picnic");
    const afterFri = resolveCountdown(shuffled, at(FRI, "17:01"));
    expect(afterFri.status === "event" && afterFri.event.id).toBe("nikkah");
    expect(resolveCountdown(shuffled, at(SAT, "18:00"))).toEqual({ status: "complete" });
  });

  it("uses scheduled start times when two events share the same day", () => {
    const sameDay = scheduleOf([
      { id: "gala", name: "Evening Gala", date: SAT, startTime: "14:00", endTime: "17:00", sortOrder: 0 },
      { id: "session", name: "Morning Session", date: SAT, startTime: "11:00", endTime: "13:00", sortOrder: 1 },
    ]);
    const morning = resolveCountdown(sameDay, at(SAT, "12:00"));
    expect(morning.status === "event" && morning.event.id).toBe("session");
    expect(morning.status === "event" && morning.phase).toBe("live");

    const gap = resolveCountdown(sameDay, at(SAT, "13:30"));
    expect(gap).toMatchObject({ status: "event", phase: "upcoming" });
    expect(gap.status === "event" && gap.event.id).toBe("gala");

    const evening = resolveCountdown(sameDay, at(SAT, "15:00"));
    expect(evening.status === "event" && evening.event.id).toBe("gala");
    expect(evening.status === "event" && evening.phase).toBe("live");
  });

  it("shows an event without a specific time for its whole calendar day", () => {
    const openDay = scheduleOf([{ id: "open", name: "Open House", date: FRI }], THU);
    const before = resolveCountdown(openDay, at(THU, "23:59"));
    expect(before).toMatchObject({ status: "event", phase: "upcoming" });
    if (before.status === "event") expect(before.startMs).toBe(at(FRI, "00:00"));

    const startOfDay = resolveCountdown(openDay, at(FRI, "00:00"));
    expect(startOfDay).toMatchObject({ status: "event", phase: "live" });

    const late = resolveCountdown(openDay, at(FRI, "23:59"));
    expect(late).toMatchObject({ status: "event", phase: "live" });
    if (late.status === "event") expect(late.endMs).toBe(endOfCelebrationDayMs(FRI));

    expect(resolveCountdown(openDay, at(SAT, "00:00"))).toEqual({ status: "complete" });
  });

  it("keeps a start-only event active until the next event starts or its day ends", () => {
    const sameDay = scheduleOf([
      { id: "a", name: "A", date: THU, startTime: "18:00" },
      { id: "b", name: "B", date: THU, startTime: "20:00" },
    ]);
    const between = resolveCountdown(sameDay, at(THU, "19:00"));
    expect(between.status === "event" && between.event.id).toBe("a");
    if (between.status === "event") expect(between.endMs).toBe(at(THU, "20:00"));

    const next = resolveCountdown(sameDay, at(THU, "20:00"));
    expect(next.status === "event" && next.event.id).toBe("b");
    if (next.status === "event") expect(next.endMs).toBe(endOfCelebrationDayMs(THU));

    const nextDay = scheduleOf([{ id: "solo", name: "Solo", date: THU, startTime: "10:00" }]);
    expect(resolveCountdown(nextDay, at(THU, "23:58"))).toMatchObject({ status: "event", phase: "live" });
    expect(resolveCountdown(nextDay, at(FRI, "00:00"))).toEqual({ status: "complete" });
  });

  it("treats an end time at or before the start time as running past midnight", () => {
    const overnight = scheduleOf([
      { id: "night", name: "Night Party", date: SAT, startTime: "22:00", endTime: "02:00" },
    ]);
    const lateNight = resolveCountdown(overnight, at("2027-03-07", "01:00"));
    expect(lateNight).toMatchObject({ status: "event", phase: "live" });
    if (lateNight.status === "event") expect(lateNight.endMs).toBe(at("2027-03-07", "02:00"));
    expect(resolveCountdown(overnight, at("2027-03-07", "02:00"))).toEqual({ status: "complete" });
  });

  it("falls back to the single celebration date when there are no dated events", () => {
    const future = scheduleOf([], "2027-03-10");
    const before = resolveCountdown(future, at("2027-03-09", "12:00"));
    expect(before).toMatchObject({ status: "fallback", phase: "upcoming", date: "2027-03-10" });
    if (before.status === "fallback") {
      expect(before.startMs).toBe(at("2027-03-10", "00:00"));
      expect(before.endMs).toBe(endOfCelebrationDayMs("2027-03-10"));
    }
    expect(resolveCountdown(future, at("2027-03-10", "12:00"))).toMatchObject({ status: "fallback", phase: "live" });
    expect(resolveCountdown(future, at("2027-03-11", "00:00"))).toEqual({ status: "complete" });
    expect(resolveCountdown(scheduleOf([], null), at("2027-03-09", "12:00"))).toEqual({ status: "none" });
    expect(resolveCountdown(scheduleOf([], "not-a-date"), at("2027-03-09", "12:00"))).toEqual({ status: "none" });
  });

  it("ignores events whose date is missing or invalid", () => {
    const schedule = scheduleOf(
      [
        { id: "broken", name: "Broken", date: "not-a-date", startTime: "10:00" },
        { id: "real", name: "Real", date: FRI, startTime: "12:00", endTime: "17:00" },
      ],
      THU,
    );
    const selection = resolveCountdown(schedule, at(THU, "12:00"));
    expect(selection.status === "event" && selection.event.id).toBe("real");
  });
});

describe("isCelebrationOver", () => {
  const events = [
    { id: "health", event_date: THU, start_time: "10:00", end_time: "12:00", sort_order: 0 },
    { id: "picnic", event_date: FRI, start_time: "12:00", end_time: "17:00", sort_order: 1 },
    { id: "nikkah", event_date: SAT, start_time: "14:00", end_time: "18:00", sort_order: 2 },
  ];

  it("stays false while any scheduled event is still ahead, even after the first date passed", () => {
    expect(isCelebrationOver(THU, events, at(THU, "13:00"))).toBe(false);
    expect(isCelebrationOver(THU, events, at(FRI, "13:00"))).toBe(false);
    expect(isCelebrationOver(THU, events, at(SAT, "15:00"))).toBe(false);
  });

  it("becomes true once the last event ends or when no events exist and the date has passed", () => {
    expect(isCelebrationOver(THU, events, at(SAT, "18:00"))).toBe(true);
    expect(isCelebrationOver("2027-03-03", [], at("2027-03-04", "00:00"))).toBe(true);
    expect(isCelebrationOver("2027-03-05", [], at("2027-03-04", "12:00"))).toBe(false);
    expect(isCelebrationOver(THU, [], at(THU, "12:00"))).toBe(false);
  });
});

function threeEventData(): SiteRenderData {
  const data = buildDemoSite("aurelia");
  data.content.brideName = "Amara";
  data.content.groomName = "Tunde";
  data.content.date = THU;
  data.content.venueName = "Fallback Hall";
  data.content.venueAddress = "12 Unity Road";
  data.content.heroImage = "";
  data.settings.backgroundImage = "";
  data.albums = [];
  data.events = [
    eventOf({
      id: "e-health",
      name: "Health Talk",
      event_date: THU,
      start_time: "10:00",
      end_time: "12:00",
      venue: "Community Hall",
      address: "2 Clinic Street",
      sort_order: 0,
    }),
    eventOf({
      id: "e-picnic",
      name: "Picnic",
      event_date: FRI,
      start_time: "12:00",
      end_time: "17:00",
      venue: "Riverside Park",
      address: "",
      sort_order: 1,
    }),
    eventOf({
      id: "e-nikkah",
      name: "Nikkah",
      event_date: SAT,
      start_time: "14:00",
      end_time: "18:00",
      venue: "",
      address: "",
      sort_order: 2,
    }),
  ];
  return data;
}

describe("buildCountdownBrief and downloadable countdown design", () => {
  const template = getTemplate("aurelia");

  it("builds a normalised schedule with venue fallbacks", () => {
    const data = threeEventData();
    data.events[0].start_time = "9:05";
    data.events[0].end_time = "11:30:00";
    const schedule = buildCountdownSchedule(data);
    expect(schedule.timeZone).toBe(CELEBRATION_TIME_ZONE);
    expect(schedule.events.map((event) => event.id)).toEqual(["e-health", "e-picnic", "e-nikkah"]);
    expect(schedule.events[0]).toMatchObject({ startTime: "09:05", endTime: "11:30", venue: "Community Hall, 2 Clinic Street" });
    expect(schedule.events[1].venue).toBe("Riverside Park");
    expect(schedule.events[2].venue).toBe("Fallback Hall, 12 Unity Road");
    expect(schedule.fallback).toEqual({ date: THU, venueLine: "Fallback Hall, 12 Unity Road" });
  });

  it("produces a downloadable design that always matches the active upcoming event", () => {
    const data = threeEventData();
    const brief = buildCountdownBrief(data, template);

    const before = countdownDesignAt(brief, at("2027-03-03", "12:00"));
    expect(before).not.toBeNull();
    expect(before).toMatchObject({
      eventName: "Health Talk",
      date: THU,
      time: "10:00",
      dateText: formatEventDate(THU),
      timeText: "10:00 AM – 12:00 PM",
      venue: "Community Hall, 2 Clinic Street",
      names: { primary: "Amara", secondary: "Tunde" },
    });

    const afterThu = countdownDesignAt(brief, at(THU, "12:00"));
    expect(afterThu).toMatchObject({
      eventName: "Picnic",
      date: FRI,
      time: "12:00",
      dateText: formatEventDate(FRI),
      timeText: "12:00 PM – 5:00 PM",
      venue: "Riverside Park",
    });

    const afterFri = countdownDesignAt(brief, at(FRI, "17:00"));
    expect(afterFri).toMatchObject({
      eventName: "Nikkah",
      date: SAT,
      time: "14:00",
      dateText: formatEventDate(SAT),
      timeText: "2:00 PM – 6:00 PM",
      venue: "Fallback Hall, 12 Unity Road",
    });

    expect(countdownDesignAt(brief, at(SAT, "18:00"))).toBeNull();
  });

  it("handles events that start without a specific time and single-date celebrations", () => {
    const data = threeEventData();
    data.events = [
      eventOf({
        id: "e-open",
        name: "Open House",
        event_date: FRI,
        venue: "The Garden",
        address: "",
      }),
    ];
    const brief = buildCountdownBrief(data, template);
    const design = countdownDesignAt(brief, at(THU, "12:00"));
    expect(design).toMatchObject({ eventName: "Open House", date: FRI, time: null, timeText: "", venue: "The Garden" });
    expect(countdownDesignAt(brief, at(SAT, "00:00"))).toBeNull();

    data.events = [];
    data.content.date = SAT;
    const single = countdownDesignAt(buildCountdownBrief(data, template), at(THU, "12:00"));
    expect(single).toMatchObject({
      eventName: "",
      date: SAT,
      time: null,
      timeText: "",
      dateText: formatEventDate(SAT),
      venue: "Fallback Hall, 12 Unity Road",
    });
    expect(countdownDesignAt(buildCountdownBrief(data, template), at(SAT, "23:59"))).not.toBeNull();
    expect(countdownDesignAt(buildCountdownBrief(data, template), SUN_START)).toBeNull();
  });

  it("uses the event's own photo only when the celebration has no hero photo", () => {
    const data = threeEventData();
    data.events[0].image_url = "https://cdn.example.com/health.jpg";
    data.content.heroImage = "";
    const brief = buildCountdownBrief(data, template);
    expect(countdownDesignAt(brief, at("2027-03-03", "12:00"))?.photoUrl).toBe("https://cdn.example.com/health.jpg");
    expect(countdownDesignAt(brief, at(THU, "12:00"))?.photoUrl).toBe("");

    data.events[1].image_url = "https://cdn.example.com/picnic.jpg";
    const withPicnic = buildCountdownBrief(data, template);
    expect(countdownDesignAt(withPicnic, at(THU, "12:00"))?.photoUrl).toBe("https://cdn.example.com/picnic.jpg");
  });
});
