"use client";

import { useRef, useState } from "react";
import { prepareImage } from "@/lib/image-client";
import { usePwa } from "@/components/pwa/PwaProvider";
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, formatFileSize } from "@/lib/media";

type AlbumOption = { id: string; name: string };

const MAX_FILES = 12;

export function GuestUploadForm({
  slug,
  token,
  albums,
  title,
}: {
  slug: string;
  token: string;
  albums: AlbumOption[];
  title: string;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { online } = usePwa();
  const [name, setName] = useState("");
  const [albumId, setAlbumId] = useState("");
  const [caption, setCaption] = useState("");
  const [website, setWebsite] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [error, setError] = useState("");
  const [uploaded, setUploaded] = useState(0);
  const [failures, setFailures] = useState<string[]>([]);

  function pickFiles(list: FileList | null) {
    setError("");
    if (!list) return;
    const valid: File[] = [];
    const rejected: string[] = [];
    for (const file of Array.from(list)) {
      if (file.type.startsWith("image/")) {
        if (file.size > MAX_IMAGE_BYTES) {
          rejected.push(`${file.name} is larger than ${Math.round(MAX_IMAGE_BYTES / (1024 * 1024))} MB`);
          continue;
        }
        valid.push(file);
      } else if (file.type.startsWith("video/")) {
        if (file.size > MAX_VIDEO_BYTES) {
          rejected.push(`${file.name} is larger than ${Math.round(MAX_VIDEO_BYTES / (1024 * 1024))} MB`);
          continue;
        }
        valid.push(file);
      } else {
        rejected.push(`${file.name} is not a photo or video`);
      }
    }
    if (valid.length > MAX_FILES) {
      rejected.push(`Only ${MAX_FILES} files can be sent at once — the first ${MAX_FILES} were kept`);
    }
    setFiles((prev) => {
      const merged = [...prev];
      for (const f of valid.slice(0, MAX_FILES)) {
        const duplicate = merged.some((m) => m.name === f.name && m.size === f.size && m.lastModified === f.lastModified);
        if (!duplicate && merged.length < MAX_FILES) merged.push(f);
      }
      return merged;
    });
    if (rejected.length > 0) setError(rejected.join(". ") + ".");
    if (inputRef.current) inputRef.current.value = "";
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Please enter your name so the host knows who sent the photos.");
      return;
    }
    if (files.length === 0) {
      setError("Choose at least one photo or video to upload.");
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setError("Uploading photos needs an internet connection. Your files have not been sent — reconnect and try again.");
      return;
    }

    setBusy(true);
    setFailures([]);
    setProgress({ current: 0, total: files.length });
    let okCount = 0;
    const failed: string[] = [];

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      setProgress({ current: i + 1, total: files.length });
      const form = new FormData();
      form.append("token", token);
      form.append("slug", slug);
      form.append("guestName", trimmed);
      form.append("caption", caption.trim());
      form.append("website", website);
      if (albumId) form.append("albumId", albumId);

      if (file.type.startsWith("video/")) {
        form.append("file", file);
      } else {
        try {
          const prepared = await prepareImage(file);
          form.append("file", new File([prepared.main], "photo.jpg", { type: "image/jpeg" }));
          form.append("thumb", new File([prepared.thumb], "thumb.jpg", { type: "image/jpeg" }));
          form.append("width", String(prepared.width));
          form.append("height", String(prepared.height));
        } catch {
          failed.push(`${file.name} could not be processed.`);
          continue;
        }
      }

      try {
        const response = await fetch("/api/guest-upload", { method: "POST", body: form });
        const data = (await response.json()) as { ok?: boolean; error?: string };
        if (!response.ok || !data.ok) {
          failed.push(`${file.name}: ${data.error || "the upload failed"}`);
        } else {
          okCount += 1;
        }
      } catch {
        failed.push(`${file.name}: check your connection and try again`);
      }
    }

    setBusy(false);
    setProgress({ current: 0, total: 0 });
    if (okCount > 0) {
      setUploaded(okCount);
      setFailures(failed);
      setFiles([]);
      setCaption("");
    } else {
      setError(failed[0] || "Your files could not be uploaded. Please try again.");
    }
  }

  if (uploaded > 0) {
    return (
      <div className="rounded-[2rem] border border-[var(--t-line)] bg-[var(--t-surface)] px-6 py-10 text-center shadow-[0_30px_80px_-50px_rgba(0,0,0,0.45)] sm:px-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--t-accent)]/12 text-[var(--t-accent)]">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7" />
          </svg>
        </div>
        <h2 className="t-display mt-5 font-[family-name:var(--t-display)] text-3xl text-[var(--t-ink)]">
          Thank you{name.trim() ? `, ${name.trim().split(/\s+/)[0]}` : ""}!
        </h2>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[var(--t-muted)]">
          Your {uploaded === 1 ? "file was" : `${uploaded} files were`} sent to the host of {title || "the celebration"}. They&apos;ll appear in the gallery once approved.
        </p>
        {failures.length > 0 ? (
          <div className="mx-auto mt-5 max-w-sm rounded-2xl border border-[var(--t-line)] bg-[var(--t-bg)] px-4 py-3 text-left text-xs leading-relaxed text-[var(--t-muted)]">
            <p className="font-semibold text-[var(--t-ink)]">Some files were not sent</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {failures.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <button
          type="button"
          onClick={() => {
            setUploaded(0);
            setFailures([]);
            setError("");
          }}
          className="mt-7 inline-flex items-center justify-center rounded-full bg-[var(--t-accent)] px-7 py-3 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--t-on-accent)] transition hover:opacity-90"
        >
          Upload more
        </button>
      </div>
    );
  }

  const labelClass = "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--t-muted)]";
  const fieldClass =
    "w-full rounded-2xl border border-[var(--t-line)] bg-[var(--t-bg)] px-4 py-3 text-sm text-[var(--t-ink)] outline-none transition placeholder:text-[var(--t-muted)]/60 focus:border-[var(--t-accent)]";

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-[2rem] border border-[var(--t-line)] bg-[var(--t-surface)] p-6 shadow-[0_30px_80px_-50px_rgba(0,0,0,0.45)] sm:p-9"
    >
      <div className="flex flex-col gap-5">
        <div>
          <label htmlFor="guest-name" className={labelClass}>
            Your name
          </label>
          <input
            id="guest-name"
            type="text"
            required
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Ada Obi"
            className={fieldClass}
            autoComplete="name"
          />
        </div>

        <div>
          <label htmlFor="guest-files" className={labelClass}>
            Photos &amp; videos
          </label>
          <input
            ref={inputRef}
            id="guest-files"
            type="file"
            accept="image/*,video/*"
            multiple
            onChange={(e) => pickFiles(e.target.files)}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--t-line)] bg-[var(--t-bg)] px-5 py-7 text-center transition hover:border-[var(--t-accent)] disabled:opacity-60"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--t-accent)]/12 text-[var(--t-accent)]">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 16V5m0 0-4 4m4-4 4 4M5 19h14" />
              </svg>
            </span>
            <span className="text-sm font-medium text-[var(--t-ink)]">Choose photos or videos</span>
            <span className="text-xs text-[var(--t-muted)]">
              Up to {MAX_FILES} files · photos under {Math.round(MAX_IMAGE_BYTES / (1024 * 1024))} MB · videos under {Math.round(MAX_VIDEO_BYTES / (1024 * 1024))} MB
            </span>
          </button>

          {files.length > 0 ? (
            <ul className="mt-3 flex flex-col gap-2">
              {files.map((file, index) => (
                <li
                  key={`${file.name}-${file.size}-${index}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--t-line)] bg-[var(--t-bg)] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[0.82rem] font-medium text-[var(--t-ink)]">{file.name}</p>
                    <p className="text-[0.7rem] text-[var(--t-muted)]">
                      {file.type.startsWith("video/") ? "Video" : "Photo"} · {formatFileSize(file.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    disabled={busy}
                    aria-label={`Remove ${file.name}`}
                    className="inline-flex min-h-9 shrink-0 items-center rounded-full border border-[var(--t-line)] px-3.5 py-2 text-[0.72rem] font-medium text-[var(--t-muted)] transition hover:border-[var(--t-accent)] hover:text-[var(--t-ink)]"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {albums.length > 0 ? (
          <div>
            <label htmlFor="guest-album" className={labelClass}>
              Which album is it for? (optional)
            </label>
            <select id="guest-album" value={albumId} onChange={(e) => setAlbumId(e.target.value)} className={fieldClass}>
              <option value="">Let the host decide</option>
              {albums.map((album) => (
                <option key={album.id} value={album.id}>
                  {album.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <div>
          <label htmlFor="guest-caption" className={labelClass}>
            Add a caption (optional)
          </label>
          <input
            id="guest-caption"
            type="text"
            maxLength={240}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="A few words about these moments"
            className={fieldClass}
          />
        </div>

        <div className="hidden" aria-hidden="true">
          <label htmlFor="guest-website">Website</label>
          <input
            id="guest-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        {!online ? (
          <p role="status" className="rounded-2xl border border-[var(--t-line)] bg-[var(--t-bg)] px-4 py-3 text-sm text-[var(--t-ink)]">
            You&apos;re offline. Sending photos to the host needs an internet connection — your files have not been sent.
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={busy || !online}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--t-accent)] px-6 py-3.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--t-on-accent)] transition hover:opacity-90 disabled:opacity-60"
        >
          {busy ? (
            progress.total > 0 ? (
              `Uploading ${progress.current} of ${progress.total}…`
            ) : (
              "Preparing…"
            )
          ) : (
            `Send ${files.length > 0 ? `${files.length} ${files.length === 1 ? "file" : "files"}` : "photos"}`
          )}
        </button>
        <p className="text-center text-xs leading-relaxed text-[var(--t-muted)]">
          Your files are shared privately with the host for review. They are not shown publicly until approved.
        </p>
      </div>
    </form>
  );
}
