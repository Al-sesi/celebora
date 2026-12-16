"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Field, inputClass, MiniButton, Notice, Panel } from "@/components/editor/ui";
import { uploadOwnerFile } from "@/components/editor/upload";
import type { EditorEvent } from "@/components/editor/types";

function blankEvent(): EditorEvent {
  return {
    key: `ev-${Math.random().toString(36).slice(2, 9)}`,
    name: "",
    event_date: null,
    start_time: null,
    end_time: null,
    venue: null,
    address: null,
    description: null,
    dress_code: null,
    image_url: null,
  };
}

export function EventsTab({
  projectId,
  events,
  mediaUrls,
  onChange,
  onAsset,
}: {
  projectId: string;
  events: EditorEvent[];
  mediaUrls: Record<string, string>;
  onChange: (next: EditorEvent[]) => void;
  onAsset: (path: string, url: string) => void;
}) {
  const [error, setError] = useState("");

  function update(key: string, patch: Partial<EditorEvent>) {
    onChange(events.map((e) => (e.key === key ? { ...e, ...patch } : e)));
  }

  function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= events.length) return;
    const next = [...events];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  function remove(key: string) {
    onChange(events.filter((e) => e.key !== key));
  }

  function add() {
    onChange([...events, blankEvent()]);
  }

  return (
    <div className="flex flex-col gap-4">
      {error ? <Notice ok={false} text={error} /> : null}

      <Panel
        title="Events & schedule"
        description="Add every celebration — ceremony, reception, brunch. They appear in chronological order on your website."
        actions={
          <MiniButton tone="ink" onClick={add} disabled={events.length >= 30}>
            <Icon name="plus" size={14} />
            Add event
          </MiniButton>
        }
      >
        {events.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-[0.86rem] text-muted">
            No events yet. Add your first event so guests know when and where to be.
          </p>
        ) : (
          <ul className="flex flex-col gap-4">
            {events.map((event, index) => (
              <li key={event.key} className="rounded-[1.25rem] border border-line bg-cream/30 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-gold-deep">
                    Event {index + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Move event up"
                      onClick={() => move(index, -1)}
                      disabled={index === 0}
                      className="grid h-7 w-7 place-items-center rounded-full border border-line bg-white text-muted transition hover:border-ink hover:text-ink disabled:opacity-30"
                    >
                      <Icon name="arrow-up" size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label="Move event down"
                      onClick={() => move(index, 1)}
                      disabled={index === events.length - 1}
                      className="grid h-7 w-7 place-items-center rounded-full border border-line bg-white text-muted transition hover:border-ink hover:text-ink disabled:opacity-30"
                    >
                      <Icon name="arrow-down" size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label="Remove event"
                      onClick={() => remove(event.key)}
                      className="grid h-7 w-7 place-items-center rounded-full border border-line bg-white text-muted transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                    >
                      <Icon name="trash" size={13} />
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field label="Event name" className="sm:col-span-2">
                    <input
                      className={inputClass}
                      value={event.name}
                      placeholder="e.g. Ceremony, Reception, Brunch"
                      onChange={(e) => update(event.key, { name: e.target.value })}
                      maxLength={120}
                    />
                  </Field>
                  <Field label="Date">
                    <input
                      type="date"
                      className={inputClass}
                      value={event.event_date ?? ""}
                      onChange={(e) => update(event.key, { event_date: e.target.value || null })}
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Start time">
                      <input
                        type="time"
                        className={inputClass}
                        value={event.start_time ?? ""}
                        onChange={(e) => update(event.key, { start_time: e.target.value || null })}
                      />
                    </Field>
                    <Field label="End time">
                      <input
                        type="time"
                        className={inputClass}
                        value={event.end_time ?? ""}
                        onChange={(e) => update(event.key, { end_time: e.target.value || null })}
                      />
                    </Field>
                  </div>
                  <Field label="Venue">
                    <input
                      className={inputClass}
                      value={event.venue ?? ""}
                      placeholder="e.g. The Grand Hall"
                      onChange={(e) => update(event.key, { venue: e.target.value || null })}
                    />
                  </Field>
                  <Field label="Address">
                    <input
                      className={inputClass}
                      value={event.address ?? ""}
                      placeholder="Street address"
                      onChange={(e) => update(event.key, { address: e.target.value || null })}
                    />
                  </Field>
                  <Field label="Dress code">
                    <input
                      className={inputClass}
                      value={event.dress_code ?? ""}
                      placeholder="e.g. Traditional attire"
                      onChange={(e) => update(event.key, { dress_code: e.target.value || null })}
                    />
                  </Field>
                  <Field label="Description" className="sm:col-span-2">
                    <textarea
                      rows={2}
                      className={`${inputClass} resize-y`}
                      value={event.description ?? ""}
                      placeholder="Anything guests should know about this event…"
                      onChange={(e) => update(event.key, { description: e.target.value || null })}
                    />
                  </Field>
                  <div className="sm:col-span-2">
                    <EventPhoto
                      projectId={projectId}
                      imageRef={event.image_url}
                      url={
                        event.image_url
                          ? /^https?:\/\//i.test(event.image_url)
                            ? event.image_url
                            : mediaUrls[event.image_url] ?? ""
                          : ""
                      }
                      onUploaded={(path, url) => {
                        onAsset(path, url);
                        update(event.key, { image_url: path });
                      }}
                      onRemove={() => update(event.key, { image_url: null })}
                      onError={setError}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <p className="text-[0.76rem] leading-relaxed text-muted">
        Events that have already passed stay online with a “Celebrated” marker. Times are shown as you enter them.
      </p>
    </div>
  );
}

function EventPhoto({
  projectId,
  imageRef,
  url,
  onUploaded,
  onRemove,
  onError,
}: {
  projectId: string;
  imageRef: string | null;
  url: string;
  onUploaded: (path: string, url: string) => void;
  onRemove: () => void;
  onError: (message: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function handle(file: File | undefined) {
    if (!file) return;
    onError("");
    setBusy(true);
    const result = await uploadOwnerFile({ projectId, purpose: "event", file });
    setBusy(false);
    if (ref.current) ref.current.value = "";
    if (!result.ok || !result.path || !result.url) {
      onError(result.error || "The photo could not be uploaded.");
      return;
    }
    onUploaded(result.path, result.url);
  }

  return (
    <div className="flex items-center gap-3">
      <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-white">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="grid h-full w-full place-items-center text-muted">
            <Icon name="image" size={16} />
          </span>
        )}
      </div>
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => void handle(e.target.files?.[0])} />
      <MiniButton onClick={() => ref.current?.click()} disabled={busy}>
        <Icon name="upload" size={13} />
        {busy ? "Uploading…" : imageRef ? "Replace photo" : "Add photo"}
      </MiniButton>
      {imageRef ? (
        <button type="button" onClick={onRemove} className="text-[0.78rem] text-muted transition hover:text-ink">
          Remove
        </button>
      ) : null}
    </div>
  );
}
