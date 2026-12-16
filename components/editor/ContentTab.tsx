"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Icon } from "@/components/ui/Icon";
import { Field, inputClass, Notice, Panel } from "@/components/editor/ui";
import { uploadOwnerFile } from "@/components/editor/upload";
import { contentFieldLabel, getOccasionCategory } from "@/lib/occasions";
import type { ContentFieldKey, OccasionCategorySlug, SiteContent, Speaker } from "@/lib/types";

const TEXTAREAS = new Set<ContentFieldKey>([
  "story",
  "description",
  "birthdayMessage",
  "message",
  "achievementMessage",
  "thankYouMessage",
  "giftInfo",
  "rsvpNote",
]);

const PLACEHOLDERS: Partial<Record<ContentFieldKey, string>> = {
  title: "e.g. Amara & Tunde",
  hostName: "e.g. The Adeyemi Family",
  description: "A short welcome for your guests…",
  story: "How it all began, in your own words…",
  birthdayMessage: "A few words for the celebrant…",
  message: "Share a message with your guests…",
  achievementMessage: "Celebrate the milestone…",
  thankYouMessage: "Thank you for celebrating with us…",
  age: "e.g. 30",
  location: "e.g. Lagos, Nigeria",
  venueName: "e.g. The Grand Hall",
  venueAddress: "Street address for directions",
  venueUrl: "https://maps.google.com/…",
  dressCode: "e.g. Black tie · Emerald & gold",
  giftInfo: "Registry details or bank transfer note",
  rsvpNote: "e.g. Kindly respond by 1 March",
  institution: "e.g. University of Lagos",
  course: "e.g. BSc Computer Science",
  companyName: "e.g. Horizon Technologies",
  brideName: "e.g. Amara",
  groomName: "e.g. Tunde",
  parentsNames: "e.g. Mr & Mrs Okoye",
  babyName: "e.g. Ayomide",
};

export function ContentTab({
  projectId,
  categorySlug,
  content,
  mediaUrls,
  onChange,
  onAsset,
}: {
  projectId: string;
  categorySlug: OccasionCategorySlug;
  content: SiteContent;
  mediaUrls: Record<string, string>;
  onChange: (next: SiteContent) => void;
  onAsset: (path: string, url: string) => void;
}) {
  const category = getOccasionCategory(categorySlug);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  function set<K extends keyof SiteContent>(key: K, value: SiteContent[K]) {
    onChange({ ...content, [key]: value });
  }

  async function handleHero(file: File | undefined) {
    if (!file) return;
    setError("");
    setUploading(true);
    const result = await uploadOwnerFile({ projectId, purpose: "cover", file });
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
    if (!result.ok || !result.path || !result.url) {
      setError(result.error || "The photo could not be uploaded.");
      return;
    }
    onAsset(result.path, result.url);
    set("heroImage", result.path);
  }

  const heroUrl = content.heroImage
    ? /^https?:\/\//i.test(content.heroImage)
      ? content.heroImage
      : mediaUrls[content.heroImage] ?? ""
    : "";

  const fields = category.contentFields.filter((key) => !(categorySlug === "weddings" && key === "hostName"));

  return (
    <div className="flex flex-col gap-4">
      {error ? <Notice ok={false} text={error} /> : null}

      <Panel title="Main photograph" description="The cover image guests see first.">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative h-32 w-full overflow-hidden rounded-2xl bg-cream sm:w-52">
            {heroUrl ? (
              <Image src={heroUrl} alt="" fill sizes="(max-width: 640px) 100vw, 208px" className="object-cover" />
            ) : (
              <span className="grid h-full w-full place-items-center text-muted">
                <Icon name="image" size={24} />
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2.5">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => void handleHero(e.target.files?.[0])} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-[0.8rem] font-medium text-ink transition hover:border-ink disabled:opacity-50"
            >
              <Icon name="upload" size={14} />
              {uploading ? "Uploading…" : heroUrl ? "Replace photo" : "Upload photo"}
            </button>
            {heroUrl ? (
              <button
                type="button"
                onClick={() => set("heroImage", "")}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[0.8rem] text-muted transition hover:text-ink"
              >
                Remove
              </button>
            ) : null}
          </div>
        </div>
      </Panel>

      <Panel title="Words & details" description="Everything guests read on your website.">
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((key) => {
            if (key === "heroImage") return null;
            const label = contentFieldLabel(key, category);

            if (key === "date") {
              return (
                <Field key={key} label={label}>
                  <input type="date" className={inputClass} value={content.date} onChange={(e) => set("date", e.target.value)} />
                </Field>
              );
            }

            if (TEXTAREAS.has(key)) {
              return (
                <Field key={key} label={label} className="sm:col-span-2">
                  <textarea
                    rows={key === "story" || key === "description" ? 5 : 4}
                    className={`${inputClass} resize-y`}
                    value={String(content[key] ?? "")}
                    placeholder={PLACEHOLDERS[key]}
                    onChange={(e) => set(key, e.target.value as never)}
                  />
                </Field>
              );
            }

            if (key === "achievements" || key === "sponsors") {
              const list = content[key];
              const noun = key === "achievements" ? "achievement" : "sponsor";
              return (
                <div key={key} className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted">{label}</span>
                  <div className="flex flex-col gap-2">
                    {list.map((item, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          className={inputClass}
                          value={item}
                          placeholder={key === "achievements" ? "e.g. First Class Honours" : "e.g. Horizon Bank"}
                          onChange={(e) => {
                            const next = [...list];
                            next[index] = e.target.value;
                            set(key, next);
                          }}
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${noun}`}
                          onClick={() => set(key, list.filter((_, i) => i !== index))}
                          className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-muted transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                        >
                          <Icon name="trash" size={14} />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => set(key, [...list, ""])}
                      className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-line px-4 py-2 text-[0.78rem] font-medium text-ink transition hover:border-gold"
                    >
                      <Icon name="plus" size={13} />
                      Add {noun}
                    </button>
                  </div>
                </div>
              );
            }

            if (key === "speakers") {
              const list = content.speakers;
              return (
                <div key={key} className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted">{label}</span>
                  <div className="flex flex-col gap-3">
                    {list.map((speaker, index) => (
                      <div key={speaker.id} className="rounded-[1.1rem] border border-line bg-cream/30 p-3.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-gold-deep">
                            Speaker {index + 1}
                          </span>
                          <button
                            type="button"
                            aria-label="Remove speaker"
                            onClick={() => set("speakers", list.filter((s) => s.id !== speaker.id))}
                            className="grid h-8 w-8 place-items-center rounded-full border border-line text-muted transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                          >
                            <Icon name="trash" size={13} />
                          </button>
                        </div>
                        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                          <input className={inputClass} value={speaker.name} placeholder="Full name" onChange={(e) => updateSpeaker(content, onChange, list, speaker.id, { name: e.target.value })} />
                          <input className={inputClass} value={speaker.role} placeholder="Role or title" onChange={(e) => updateSpeaker(content, onChange, list, speaker.id, { role: e.target.value })} />
                          <textarea rows={2} className={`${inputClass} resize-y sm:col-span-2`} value={speaker.bio} placeholder="Short bio" onChange={(e) => updateSpeaker(content, onChange, list, speaker.id, { bio: e.target.value })} />
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => set("speakers", [...list, { id: `sp-${Math.random().toString(36).slice(2, 8)}`, name: "", role: "", bio: "" }])}
                      className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-line px-4 py-2 text-[0.78rem] font-medium text-ink transition hover:border-gold"
                    >
                      <Icon name="plus" size={13} />
                      Add speaker
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <Field key={key} label={label} className={key === "title" ? "sm:col-span-2" : ""}>
                <input
                  className={inputClass}
                  value={String(content[key] ?? "")}
                  placeholder={PLACEHOLDERS[key]}
                  onChange={(e) => set(key, e.target.value as never)}
                />
              </Field>
            );
          })}
          <Field label="Tagline" hint="A short line shown under the title." className="sm:col-span-2">
            <input
              className={inputClass}
              value={content.tagline}
              placeholder="e.g. Together with our families"
              onChange={(e) => set("tagline", e.target.value)}
            />
          </Field>
        </div>
      </Panel>
    </div>
  );
}

function updateSpeaker(
  content: SiteContent,
  onChange: (next: SiteContent) => void,
  list: Speaker[],
  id: string,
  patch: Partial<Speaker>,
) {
  onChange({ ...content, speakers: list.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
}
