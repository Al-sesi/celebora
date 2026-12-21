import { describe, expect, it } from "vitest";
import { buildCountdownDesign, buildCountdownSchedule } from "@/lib/countdown";
import {
  COUNTDOWN_FORMATS,
  COUNTDOWN_MOTIFS,
  DEFAULT_COUNTDOWN_FORMAT,
  MOTIF_BY_TEMPLATE,
  countdownFileName,
  countdownFormat,
  countdownTargetMs,
  countdownView,
  defaultTagline,
  isDarkColor,
  motifForTemplate,
  relativeLuminance,
  slugifyFileName,
} from "@/lib/countdown-design";
import { celebrationDateKey, celebrationMs, resolveCountdown } from "@/lib/countdown-schedule";
import { buildDemoSite } from "@/lib/demo";
import { formatEventDate, formatTimeRange } from "@/lib/format";
import { TEMPLATES, getTemplate, resolveColors, templateTier } from "@/lib/templates";

// Dates are computed in the celebration timezone (Africa/Lagos) so the suite is
// independent of the machine timezone running the tests.
function dayOffset(days: number): string {
  const todayStart = celebrationMs(celebrationDateKey(Date.now()), null);
  if (todayStart === null) throw new Error("Unable to resolve today's date");
  return celebrationDateKey(todayStart + days * 86_400_000);
}

function aureliaData() {
  const template = getTemplate("aurelia");
  const data = buildDemoSite("aurelia");
  data.events = [];
  data.albums = [];
  data.content.heroImage = "";
  data.content.date = dayOffset(40);
  data.content.venueName = "";
  data.content.venueAddress = "";
  data.content.location = "";
  data.content.tagline = "";
  data.settings.backgroundImage = "";
  return { template, data };
}

describe("countdown formats", () => {
  it("offers portrait (default), square and story at exact social dimensions", () => {
    expect(COUNTDOWN_FORMATS.map((f) => [f.id, f.width, f.height])).toEqual([
      ["portrait", 1080, 1350],
      ["square", 1080, 1080],
      ["story", 1080, 1920],
    ]);
    expect(DEFAULT_COUNTDOWN_FORMAT).toBe("portrait");
    expect(countdownFormat("story")).toMatchObject({ width: 1080, height: 1920, ratio: "9:16" });
  });
});

describe("template motif mapping", () => {
  it("maps every built-in template to a known motif", () => {
    expect(Object.keys(MOTIF_BY_TEMPLATE).sort()).toEqual(TEMPLATES.map((t) => t.slug).sort());
    for (const template of TEMPLATES) {
      const motif = MOTIF_BY_TEMPLATE[template.slug];
      expect(COUNTDOWN_MOTIFS).toContain(motif);
      expect(motifForTemplate(template)).toBe(motif);
    }
  });

  it("covers all three template tiers with distinct motifs", () => {
    const tiers = { classic: new Set<string>(), premium: new Set<string>(), luxury: new Set<string>() };
    for (const template of TEMPLATES) {
      tiers[templateTier(template)].add(motifForTemplate(template));
    }
    expect(tiers.classic.size).toBeGreaterThan(3);
    expect(tiers.premium.size).toBeGreaterThan(3);
    expect(tiers.luxury.size).toBeGreaterThan(3);
  });

  it("falls back to keyword rules for catalogue additions", () => {
    expect(motifForTemplate({ slug: "petal-xyz", style: "Floral", name: "Petal Bloom" })).toBe("floral");
    expect(motifForTemplate({ slug: "aurora-x", style: "Celestial" })).toBe("celestial");
    expect(motifForTemplate({ slug: "noor-x", style: "Islamic" })).toBe("arch");
    expect(motifForTemplate({ slug: "gatsby-x", style: "Art Deco" })).toBe("deco");
    expect(motifForTemplate({ slug: "sankofa-x", name: "Adire Heritage" })).toBe("adire");
    expect(motifForTemplate({ slug: "scholar-x", style: "Graduation Honours" })).toBe("laurel");
    expect(motifForTemplate({ slug: "harbour-x", style: "Coastal" })).toBe("waves");
    expect(motifForTemplate({ slug: "fiesta-x", style: "Festive Confetti" })).toBe("festive");
    expect(motifForTemplate({ slug: "soleil-x", style: "Sunburst" })).toBe("sunburst");
    expect(motifForTemplate({ slug: "crown-x", style: "Royal" })).toBe("royal");
    expect(motifForTemplate({ slug: "onyx-x", style: "Noir" })).toBe("noir");
    expect(motifForTemplate({ slug: "gilded-x", style: "Luxury Gold" })).toBe("gold_frame");
    expect(motifForTemplate({ slug: "studio-x", style: "Modern", name: "Studio" })).toBe("modern");
    expect(motifForTemplate({ slug: "custom-x", style: "Abstract", name: "Studio" })).toBe("editorial");
  });
});

describe("countdownView", () => {
  // 15 January 2027, 10:00 in Africa/Lagos (UTC+1) is 09:00 UTC.
  const target = Date.UTC(2027, 0, 15, 9, 0, 0);
  const date = "2027-01-15";
  const time = "10:00";

  it("parses the target in the celebration timezone (Africa/Lagos), independent of the device clock zone", () => {
    expect(countdownTargetMs(date, time)).toBe(target);
    expect(countdownTargetMs(date, null)).toBe(Date.UTC(2027, 0, 14, 23, 0, 0));
    expect(countdownTargetMs("not-a-date", time)).toBeNull();
    expect(countdownTargetMs("", time)).toBeNull();
  });

  it("shows days, hours and minutes tiles when at least a day remains", () => {
    const now = target - (25 * 86400 + 2 * 3600 + 7 * 60 + 30) * 1000;
    const view = countdownView(date, time, now);
    expect(view.kind).toBe("counting");
    if (view.kind !== "counting") return;
    expect(view).toMatchObject({ days: 25, hours: 2, minutes: 7, seconds: 30, number: 25, unit: "DAYS", headline: "25 DAYS TO GO" });
    expect(view.tiles).toEqual([
      { label: "Days", value: 25 },
      { label: "Hours", value: 2 },
      { label: "Minutes", value: 7 },
    ]);
  });

  it("uses singular units and drops days below one day", () => {
    const oneDay = countdownView(date, time, target - (86400 + 5) * 1000);
    expect(oneDay.kind === "counting" && [oneDay.number, oneDay.unit, oneDay.headline]).toEqual([1, "DAY", "1 DAY TO GO"]);

    const hours = countdownView(date, time, target - (3 * 3600 + 15 * 60 + 20) * 1000);
    expect(hours.kind === "counting" && [hours.number, hours.unit, hours.headline]).toEqual([3, "HOURS", "3 HOURS TO GO"]);
    if (hours.kind === "counting") {
      expect(hours.tiles).toEqual([
        { label: "Hours", value: 3 },
        { label: "Minutes", value: 15 },
      ]);
    }

    const oneHour = countdownView(date, time, target - (3600 + 10) * 1000);
    expect(oneHour.kind === "counting" && [oneHour.number, oneHour.unit]).toEqual([1, "HOUR"]);
  });

  it("switches to minutes only under an hour and never shows zero minutes", () => {
    const minutes = countdownView(date, time, target - (20 * 60 + 15) * 1000);
    expect(minutes.kind === "counting" && [minutes.number, minutes.unit, minutes.headline]).toEqual([20, "MINUTES", "20 MINUTES TO GO"]);
    if (minutes.kind === "counting") expect(minutes.tiles).toEqual([{ label: "Minutes", value: 20 }]);

    const lastMinute = countdownView(date, time, target - 45 * 1000);
    expect(lastMinute.kind === "counting" && [lastMinute.number, lastMinute.unit, lastMinute.headline]).toEqual([1, "MINUTE", "1 MINUTE TO GO"]);
    if (lastMinute.kind === "counting") expect(lastMinute.tiles).toEqual([{ label: "Minutes", value: 1 }]);

    const singleMinute = countdownView(date, time, target - 60 * 1000);
    expect(singleMinute.kind === "counting" && [singleMinute.number, singleMinute.unit]).toEqual([1, "MINUTE"]);
  });

  it("reports begun instead of negative numbers once the event starts or the date is invalid", () => {
    expect(countdownView(date, time, target).kind).toBe("begun");
    expect(countdownView(date, time, target + 86400_000).kind).toBe("begun");
    expect(countdownView("", null, target)).toEqual({ kind: "begun", targetMs: null });
    expect(countdownView(null, null, target)).toEqual({ kind: "begun", targetMs: null });
  });
});

describe("tagline and filename helpers", () => {
  it("provides neutral default taglines per occasion type", () => {
    expect(defaultTagline(true, "weddings")).toBe("Our big day is coming!");
    expect(defaultTagline(false, "birthdays")).toBe("The countdown is on!");
    expect(defaultTagline(false, "graduations")).toBe("Counting down to the day");
    expect(defaultTagline(false, undefined)).toBe("Counting down to the day");
  });

  it("slugifies names and returns downloadable PNG filenames", () => {
    expect(slugifyFileName("Amara & Tunde")).toBe("amara-and-tunde");
    expect(slugifyFileName("  Chidera  Obi ")).toBe("chidera-obi");
    expect(slugifyFileName("Túndé Adéyemi")).toBe("tunde-adeyemi");
    expect(
      countdownFileName({ names: { primary: "Amara Obi", secondary: "Tunde Adeyemi" }, templateSlug: "aurelia" }, { width: 1080, height: 1350 }),
    ).toBe("amara-obi-tunde-adeyemi-countdown-1080x1350.png");
    expect(countdownFileName({ names: { primary: "", secondary: "" }, templateSlug: "aurelia" }, { width: 1080, height: 1920 })).toBe(
      "aurelia-countdown-1080x1920.png",
    );
  });

  it("detects dark backgrounds from their luminance", () => {
    expect(relativeLuminance("#000000")).toBe(0);
    expect(relativeLuminance("#ffffff")).toBeCloseTo(1, 5);
    expect(relativeLuminance("#111")).toBeLessThan(0.05);
    expect(isDarkColor("#101010")).toBe(true);
    expect(isDarkColor("#fbf7ef")).toBe(false);
    expect(isDarkColor("unknown-colour")).toBe(false);
  });
});

describe("buildCountdownDesign", () => {
  it("builds a complete design for every built-in template from demo content", () => {
    for (const template of TEMPLATES) {
      const data = buildDemoSite(template.slug);
      const now = Date.now();
      const selection = resolveCountdown(buildCountdownSchedule(data), now);
      expect(selection.status, template.slug).toBe("event");
      if (selection.status !== "event") continue;
      const design = buildCountdownDesign(data, template, now);
      expect(design, template.slug).not.toBeNull();
      if (!design) continue;
      expect(design.templateSlug).toBe(template.slug);
      expect(design.templateName).toBe(template.name);
      expect(design.motif).toBe(MOTIF_BY_TEMPLATE[template.slug]);
      expect(design.colors).toEqual(resolveColors(data.settings.colors, template));
      expect(design.dark).toBe(isDarkColor(design.colors.background));
      expect(design.date).toBe(selection.event.date);
      expect(design.time).toBe(selection.event.startTime);
      expect(design.eventName).toBe(selection.event.name);
      expect(design.timeText).toBe(formatTimeRange(selection.event.startTime, selection.event.endTime));
      expect(design.dateText).toBe(formatEventDate(selection.event.date));
      expect(design.dateText.length).toBeGreaterThan(0);
      expect(design.names.primary.length).toBeGreaterThan(0);
      expect(design.tagline).toBe(data.content.tagline.trim());
      expect(design.eyebrow).toBe((data.occasionName ?? "").trim());
      expect(design.venue).toBe(selection.event.venue);
      expect(design.venue.length).toBeGreaterThan(0);
      expect(design.photoUrl.length).toBeGreaterThan(0);
      expect(design.monogram.length).toBeGreaterThan(0);
      expect(design.categorySlug).toBe(data.categorySlug);
      expect(countdownFileName(design, countdownFormat("portrait"))).toMatch(/^[a-z0-9-]+-countdown-1080x1350\.png$/);
    }
  });

  it("uses the couple's names and a two-letter monogram when both are present", () => {
    const template = getTemplate("aurelia");
    const data = buildDemoSite("aurelia");
    data.content.brideName = "Sesi";
    data.content.groomName = "Aisha";
    const design = buildCountdownDesign(data, template);
    expect(design).not.toBeNull();
    if (!design) return;
    expect(design.isCouple).toBe(true);
    expect(design.names).toEqual({ primary: "Sesi", secondary: "Aisha" });
    expect(design.monogram).toBe("SA");
  });

  it("falls back to title, host name or company for single-celebrant events", () => {
    const template = getTemplate("fete");
    const data = buildDemoSite("fete");
    data.content.brideName = "";
    data.content.groomName = "";
    data.content.title = "Zainab";
    let design = buildCountdownDesign(data, template);
    expect(design?.isCouple).toBe(false);
    expect(design?.names).toEqual({ primary: "Zainab", secondary: "" });
    expect(design?.monogram).toBe("Z");

    data.content.title = "";
    data.content.hostName = "Zainab Bello";
    design = buildCountdownDesign(data, template);
    expect(design?.names.primary).toBe("Zainab Bello");

    data.content.hostName = "";
    data.content.companyName = "";
    design = buildCountdownDesign(data, template);
    expect(design?.names.primary).toBe("A Celebration");
  });

  it("returns null when the celebration date has passed", () => {
    const { template, data } = aureliaData();
    data.content.date = dayOffset(-1);
    expect(buildCountdownDesign(data, template)).toBeNull();
  });

  it("prefers the next upcoming event's date and time and still supports today's events", () => {
    const { template, data } = aureliaData();
    data.content.date = dayOffset(90);
    data.events = [
      {
        id: "e1",
        project_id: "p",
        name: "Past event",
        event_date: dayOffset(-3),
        start_time: "10:00",
        end_time: null,
        venue: "Old Hall",
        address: "",
        description: "",
        dress_code: "",
        image_url: "",
        sort_order: 0,
      },
      {
        id: "e2",
        project_id: "p",
        name: "Main ceremony",
        event_date: dayOffset(12),
        start_time: "14:30",
        end_time: null,
        venue: "City Hall",
        address: "5 Main St",
        description: "",
        dress_code: "",
        image_url: "",
        sort_order: 1,
      },
    ];
    const design = buildCountdownDesign(data, template);
    expect(design).not.toBeNull();
    expect(design?.date).toBe(dayOffset(12));
    expect(design?.time).toBe("14:30");
    expect(design?.timeText).toBe("2:30 PM");
    expect(design?.eventName).toBe("Main ceremony");
    expect(design?.venue).toBe("City Hall, 5 Main St");

    // An event happening today still counts down until its start time, then reads as live.
    data.events = [{ ...data.events[1], id: "today", event_date: dayOffset(0), venue: "", address: "" }];
    const morning = celebrationMs(dayOffset(0), "09:00");
    const evening = celebrationMs(dayOffset(0), "20:00");
    expect(morning).not.toBeNull();
    expect(evening).not.toBeNull();
    const today = buildCountdownDesign(data, template, morning ?? 0);
    expect(today?.date).toBe(dayOffset(0));
    expect(today?.time).toBe("14:30");
    expect(today?.eventName).toBe("Main ceremony");
    const live = buildCountdownDesign(data, template, evening ?? 0);
    expect(live?.date).toBe(dayOffset(0));
    expect(live?.eventName).toBe("Main ceremony");
  });

  it("builds graceful venue lines without inventing or duplicating details", () => {
    const { template, data } = aureliaData();
    data.content.venueName = "Grand Ballroom";
    data.content.venueAddress = "Ilorin";
    expect(buildCountdownDesign(data, template)?.venue).toBe("Grand Ballroom, Ilorin");

    data.content.venueAddress = "Grand Ballroom";
    expect(buildCountdownDesign(data, template)?.venue).toBe("Grand Ballroom");

    data.content.venueName = "";
    data.content.venueAddress = "";
    data.content.location = "Lagos, Nigeria";
    expect(buildCountdownDesign(data, template)?.venue).toBe("Lagos, Nigeria");

    data.content.location = "";
    expect(buildCountdownDesign(data, template)?.venue).toBe("");
  });

  it("picks the celebrant photo: hero, upcoming event, visible gallery, then background", () => {
    const { template, data } = aureliaData();
    expect(buildCountdownDesign(data, template)?.photoUrl).toBe("");

    data.settings.backgroundImage = "https://cdn.example.com/bg.jpg";
    expect(buildCountdownDesign(data, template)?.photoUrl).toBe("https://cdn.example.com/bg.jpg");

    data.albums = [
      {
        id: "a1",
        project_id: "p",
        owner_id: "o",
        name: "Highlights",
        description: "",
        visibility: "public",
        sort_order: 0,
        media: [
          {
            id: "m1",
            project_id: "p",
            owner_id: "o",
            album_id: "a1",
            kind: "video",
            storage_path: "v.mp4",
            thumb_path: "",
            caption: "",
            description: null,
            width: 0,
            height: 0,
            size_bytes: 0,
            source: "owner",
            contributor_name: null,
            status: "approved",
            sort_order: 0,
            created_at: "",
            url: "https://cdn.example.com/clip.mp4",
            thumbUrl: "",
          },
          {
            id: "m2",
            project_id: "p",
            owner_id: "o",
            album_id: "a1",
            kind: "image",
            storage_path: "p.jpg",
            thumb_path: "",
            caption: "",
            description: null,
            width: 0,
            height: 0,
            size_bytes: 0,
            source: "owner",
            contributor_name: null,
            status: "approved",
            sort_order: 1,
            created_at: "",
            url: "https://cdn.example.com/photo.jpg",
            thumbUrl: "https://cdn.example.com/photo-thumb.jpg",
          },
        ],
      },
    ];
    expect(buildCountdownDesign(data, template)?.photoUrl).toBe("https://cdn.example.com/photo.jpg");

    data.events = [
      {
        id: "e1",
        project_id: "p",
        name: "Ceremony",
        event_date: dayOffset(20),
        start_time: null,
        end_time: null,
        venue: "",
        address: "",
        description: "",
        dress_code: "",
        image_url: "https://cdn.example.com/event.jpg",
        sort_order: 0,
      },
    ];
    expect(buildCountdownDesign(data, template)?.photoUrl).toBe("https://cdn.example.com/event.jpg");

    data.content.heroImage = "https://cdn.example.com/hero.jpg";
    expect(buildCountdownDesign(data, template)?.photoUrl).toBe("https://cdn.example.com/hero.jpg");

    // Locked private galleries arrive with no albums, so private photos are never picked.
    data.content.heroImage = "";
    data.events = [];
    data.albums = [];
    expect(buildCountdownDesign(data, template)?.photoUrl).toBe("https://cdn.example.com/bg.jpg");
  });

  it("uses the customer tagline when present and a neutral default otherwise", () => {
    const { template, data } = aureliaData();
    expect(buildCountdownDesign(data, template)?.tagline).toBe("Our big day is coming!");
    data.content.tagline = "  Counting every sunrise!  ";
    expect(buildCountdownDesign(data, template)?.tagline).toBe("Counting every sunrise!");

    data.content.brideName = "";
    data.content.groomName = "";
    data.categorySlug = "birthdays";
    data.content.tagline = "";
    expect(buildCountdownDesign(data, template)?.tagline).toBe("The countdown is on!");
  });
});
