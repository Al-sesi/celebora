"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { localImageSrcSet } from "@/components/ui/SmartImage";
import type { AlbumWithMedia, MediaWithUrls } from "@/lib/types";

type Props = {
  albums: AlbumWithMedia[];
  slug?: string;
  mode: "preview" | "live";
  downloadsEnabled: boolean;
  memories?: boolean;
};

const PAGE = 12;

function aspectOf(media: MediaWithUrls): string {
  if (media.width && media.height && media.width > 0 && media.height > 0) {
    const ratio = Math.min(Math.max(media.width / media.height, 0.62), 1.9);
    return `${ratio}`;
  }
  return "0.8";
}

function ThumbImage({ src, alt }: { src: string; alt: string }) {
  const [loaded, setLoaded] = useState(false);
  const local = localImageSrcSet(src);
  const state = `object-cover transition duration-700 ${loaded ? "scale-100 opacity-100" : "scale-105 opacity-0"}`;
  return (
    <>
      {!loaded && <span className="img-skeleton absolute inset-0" aria-hidden="true" />}
      {local ? (
        <picture>
          <source type="image/avif" srcSet={local.srcSet} sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" />
          <img
            src={src}
            alt={alt}
            width={local.w}
            height={local.h}
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setLoaded(true)}
            className={`absolute inset-0 h-full w-full ${state}`}
          />
        </picture>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className={state}
        />
      )}
    </>
  );
}

export function Gallery({ albums, slug, mode, downloadsEnabled, memories = false }: Props) {
  const [activeAlbum, setActiveAlbum] = useState<string>("all");
  const [visible, setVisible] = useState(PAGE);
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const trackedRef = useRef(false);

  const canDownload = mode === "live" && downloadsEnabled && Boolean(slug);

  const active = useMemo(() => albums.find((a) => a.id === activeAlbum) ?? null, [albums, activeAlbum]);
  const items = useMemo(() => {
    const source = active ? active.media : albums.flatMap((a) => a.media);
    return source;
  }, [active, albums]);

  useEffect(() => {
    if (mode !== "live" || !slug || trackedRef.current) return;
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting) || trackedRef.current) return;
        trackedRef.current = true;
        observer.disconnect();
        try {
          const payload = new Blob([JSON.stringify({ slug, type: "gallery_view" })], { type: "application/json" });
          if (navigator.sendBeacon && navigator.sendBeacon("/api/track", payload)) return;
          void fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload, keepalive: true });
        } catch {
          // Analytics must never affect the gallery experience.
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [mode, slug, items.length]);

  const shown = items.slice(0, visible);
  const lightboxIndex = lightboxId ? items.findIndex((m) => m.id === lightboxId) : -1;
  const lightboxItem = lightboxIndex >= 0 ? items[lightboxIndex] : null;

  const closeLightbox = useCallback(() => setLightboxId(null), []);
  const step = useCallback(
    (delta: number) => {
      if (lightboxIndex < 0 || items.length === 0) return;
      const next = (lightboxIndex + delta + items.length) % items.length;
      setLightboxId(items[next].id);
    },
    [items, lightboxIndex],
  );

  useEffect(() => {
    if (!lightboxId) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeLightbox();
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    }
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [lightboxId, closeLightbox, step]);

  function selectAlbum(id: string) {
    setActiveAlbum(id);
    setVisible(PAGE);
  }

  if (items.length === 0 && albums.length === 0) return null;

  const total = albums.reduce((sum, album) => sum + album.media.length, 0);
  const lightboxLocal = lightboxItem ? localImageSrcSet(lightboxItem.url || lightboxItem.thumbUrl) : null;
  const lightboxAlbum = lightboxItem
    ? albums.find((album) => album.id === lightboxItem.album_id) ?? null
    : null;

  return (
    <div ref={rootRef}>
      <div className="mb-7 flex flex-wrap items-center justify-center gap-2">
        {albums.length > 1 && (
          <button
            type="button"
            onClick={() => selectAlbum("all")}
            className={`rounded-full px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${
              activeAlbum === "all"
                ? "bg-[var(--t-accent)] text-[var(--t-on-accent)]"
                : "border border-[var(--t-line)] bg-[var(--t-surface)] text-[var(--t-ink)] hover:border-[var(--t-accent)]"
            }`}
          >
            All photos <span className="opacity-60">({total})</span>
          </button>
        )}
        {albums.map((album) => (
          <button
            key={album.id}
            type="button"
            onClick={() => selectAlbum(album.id)}
            className={`rounded-full px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${
              activeAlbum === album.id
                ? "bg-[var(--t-accent)] text-[var(--t-on-accent)]"
                : "border border-[var(--t-line)] bg-[var(--t-surface)] text-[var(--t-ink)] hover:border-[var(--t-accent)]"
            }`}
          >
            {album.name} <span className="opacity-60">({album.media.length})</span>
          </button>
        ))}
      </div>

      {(active?.description || (active && canDownload && active.id !== "unassigned")) && (
        <div className="mx-auto mb-6 flex max-w-2xl flex-col items-center gap-3 text-center">
          {active?.description && <p className="text-sm leading-relaxed text-[var(--t-muted)]">{active.description}</p>}
          {active && canDownload && active.id !== "unassigned" && (
            <a
              href={`/api/albums/${active.id}/download?p=${encodeURIComponent(slug ?? "")}`}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--t-accent)] px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--t-accent)] transition hover:bg-[var(--t-accent)] hover:text-[var(--t-on-accent)]"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3.5v10.5M8 10.5l4 3.5 4-3.5M4.5 17v2A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-2" />
              </svg>
              Download album (.zip)
            </a>
          )}
        </div>
      )}

      <div className="columns-2 gap-3 sm:columns-3 sm:gap-4 lg:columns-4 [&>*]:mb-3 sm:[&>*]:mb-4">
        {shown.map((media) => {
          const caption = media.caption || "";
          const alt = caption || (media.kind === "video" ? "Celebration video" : "Celebration photograph");
          return (
            <figure key={media.id} className="break-inside-avoid">
              <button
                type="button"
                onClick={() => setLightboxId(media.id)}
                className="group relative block w-full overflow-hidden rounded-2xl bg-[var(--t-accent-soft)]/30 text-left shadow-[0_18px_40px_-28px_rgba(0,0,0,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--t-accent)]"
                style={{ aspectRatio: aspectOf(media) }}
                aria-label={
                  media.kind === "video" ? `Play video${caption ? `: ${caption}` : ""}` : `Open photograph${caption ? `: ${caption}` : ""}`
                }
              >
                {media.kind === "image" ? (
                  media.thumbUrl || media.url ? (
                    <ThumbImage src={media.thumbUrl || media.url} alt={alt} />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-xs text-[var(--t-muted)]">Image unavailable</span>
                  )
                ) : media.thumbUrl ? (
                  <>
                    <ThumbImage src={media.thumbUrl} alt={alt} />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/35">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-black shadow-lg">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M9 6.8v10.4L18 12 9 6.8Z" />
                        </svg>
                      </span>
                    </span>
                  </>
                ) : (
                  <>
                  <video src={`${media.url}#t=0.1`} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-black shadow-lg">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M9 6.8v10.4L18 12 9 6.8Z" />
                        </svg>
                      </span>
                    </span>
                  </>
                )}
                {media.kind === "image" && (
                  <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
                )}
              </button>
              {caption && (
                <figcaption className="mt-2 line-clamp-2 px-1 text-[12px] leading-snug text-[var(--t-muted)]">{caption}</figcaption>
              )}
            </figure>
          );
        })}
      </div>

      {items.length > shown.length && (
        <div className="mt-8 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => setVisible((count) => count + PAGE)}
            className="rounded-full border border-[var(--t-accent)] px-6 py-3 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--t-accent)] transition hover:bg-[var(--t-accent)] hover:text-[var(--t-on-accent)]"
          >
            Load more
          </button>
          <span className="text-[11px] text-[var(--t-muted)]">
            Showing {shown.length} of {items.length}
          </span>
        </div>
      )}

      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.caption || "Gallery viewer"}
          className="fixed inset-0 z-[100] flex flex-col bg-black/95 text-white"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeLightbox();
          }}
        >
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">
                {lightboxItem.caption || lightboxAlbum?.name || (memories ? "Memory" : "Photograph")}
              </p>
              <p className="text-[11px] text-white/60">
                {lightboxIndex + 1} of {items.length}
                {lightboxItem.contributor_name ? ` · Shared by ${lightboxItem.contributor_name}` : ""}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {canDownload && (
                <a
                  href={`/api/download?p=${encodeURIComponent(slug ?? "")}&m=${lightboxItem.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/30 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-white hover:text-black"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 3.5v10.5M8 10.5l4 3.5 4-3.5M4.5 17v2A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-2" />
                  </svg>
                  Download
                </a>
              )}
              <button
                ref={closeRef}
                type="button"
                onClick={closeLightbox}
                aria-label="Close viewer"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/30 text-white transition hover:bg-white hover:text-black"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
          </div>

          <div className="relative flex flex-1 items-center justify-center overflow-hidden px-3 pb-4 sm:px-16">
            {items.length > 1 && (
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous"
                className="absolute left-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/40 text-white backdrop-blur transition hover:bg-white hover:text-black sm:left-5"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m14.5 6-6 6 6 6" />
                </svg>
              </button>
            )}
            {lightboxItem.kind === "image" ? (
              lightboxLocal ? (
                <picture>
                  <source type="image/avif" srcSet={lightboxLocal.srcSet} sizes="100vw" />
                  <img
                    key={lightboxItem.id}
                    src={lightboxItem.url || lightboxItem.thumbUrl}
                    alt={lightboxItem.caption || "Celebration photograph"}
                    className="absolute inset-0 h-full w-full object-contain"
                  />
                </picture>
              ) : (
                <Image
                  key={lightboxItem.id}
                  src={lightboxItem.url || lightboxItem.thumbUrl}
                  alt={lightboxItem.caption || "Celebration photograph"}
                  fill
                  sizes="100vw"
                  className="object-contain"
                />
              )
            ) : (
              <video
                key={lightboxItem.id}
                src={lightboxItem.url}
                controls
                autoPlay
                playsInline
                className="max-h-full max-w-full rounded-lg shadow-2xl"
              />
            )}
            {items.length > 1 && (
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next"
                className="absolute right-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/40 text-white backdrop-blur transition hover:bg-white hover:text-black sm:right-5"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m9.5 6 6 6-6 6" />
                </svg>
              </button>
            )}
          </div>

          {(lightboxItem.description || lightboxItem.caption) && (
            <div className="px-5 pb-5 text-center">
              {lightboxItem.caption && <p className="text-sm font-medium text-white">{lightboxItem.caption}</p>}
              {lightboxItem.description && (
                <p className="mx-auto mt-1 max-w-xl text-xs leading-relaxed text-white/70">{lightboxItem.description}</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
