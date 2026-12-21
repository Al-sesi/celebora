"use client";

import { useCallback, useEffect, useRef, useState, type TouchEvent as ReactTouchEvent } from "react";
import { createPortal } from "react-dom";
import { localImageSrcSet } from "@/components/ui/SmartImage";
import type { MediaWithUrls } from "@/lib/types";

type ViewerProps = {
  items: MediaWithUrls[];
  index: number;
  albums: { id: string; name: string }[];
  slug?: string;
  canDownload: boolean;
  memories: boolean;
  onClose: () => void;
  onStep: (delta: number) => void;
};

function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={direction === "left" ? "m14.5 6-6 6 6 6" : "m9.5 6 6 6-6 6"} />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.5v10.5M8 10.5l4 3.5 4-3.5M4.5 17v2A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-2" />
    </svg>
  );
}

function Spinner() {
  return (
    <span className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center" role="status" aria-label="Loading photo">
      <span className="h-9 w-9 animate-spin rounded-full border-2 border-white/25 border-t-white" aria-hidden="true" />
    </span>
  );
}

function StageError({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 text-center">
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="text-white/50" aria-hidden="true">
        <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
        <path d="m5 16 4.5-4.5 3 3L15 12l4 4M9 9.5h.01" />
      </svg>
      <p className="text-sm text-white/80">This photo couldn&apos;t be loaded.</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-full border border-white/40 px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-white hover:text-black"
        >
          Try again
        </button>
      )}
    </div>
  );
}

/** Full-resolution image with a subtle loading state, thumbnail fallback and manual retry. */
function StageImage({ item }: { item: MediaWithUrls }) {
  const primary = item.url || item.thumbUrl || "";
  const secondary = item.thumbUrl && item.thumbUrl !== primary ? item.thumbUrl : "";
  const candidates = primary ? (secondary ? [primary, secondary] : [primary]) : [];
  const [candidate, setCandidate] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "loaded" | "error">(candidates.length ? "loading" : "error");

  const src = candidates[Math.min(candidate, candidates.length - 1)] ?? "";
  const local = src ? localImageSrcSet(src) : null;
  const alt = item.caption || item.description || (item.kind === "video" ? "Celebration video" : "Celebration photograph");

  if (!src) return <StageError />;

  const handleError = () => {
    if (candidate + 1 < candidates.length) {
      setCandidate(candidate + 1);
      setStatus("loading");
      return;
    }
    setStatus("error");
  };

  const handleLoad = () => setStatus("loaded");

  const retry = () => {
    setCandidate(0);
    setAttempt((n) => n + 1);
    setStatus("loading");
  };

  if (status === "error") return <StageError onRetry={retry} />;

  const imgClass = `max-h-full max-w-full object-contain transition-opacity duration-300 ${status === "loaded" ? "opacity-100" : "opacity-0"}`;
  const key = `${src}:${attempt}`;

  return (
    <>
      {status === "loading" && <Spinner />}
      {local ? (
        <picture key={key} className="contents">
          <source type="image/avif" srcSet={local.srcSet} sizes="100vw" />
          <img
            src={src}
            alt={alt}
            width={local.w}
            height={local.h}
            draggable={false}
            decoding="async"
            onLoad={handleLoad}
            onError={handleError}
            className={`${imgClass} h-auto w-auto`}
          />
        </picture>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={key}
          src={src}
          alt={alt}
          draggable={false}
          decoding="async"
          onLoad={handleLoad}
          onError={handleError}
          className={`${imgClass} h-auto w-auto`}
        />
      )}
    </>
  );
}

/** Full-size video playback with a graceful error state and manual retry. */
function StageVideo({ item }: { item: MediaWithUrls }) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  if (failed) {
    return (
      <StageError
        onRetry={() => {
          setFailed(false);
          setAttempt((n) => n + 1);
        }}
      />
    );
  }

  return (
    <video
      key={`${item.id}:${attempt}`}
      src={item.url}
      poster={item.thumbUrl || undefined}
      controls
      autoPlay
      playsInline
      onError={() => setFailed(true)}
      className="max-h-full max-w-full rounded-lg shadow-2xl"
    />
  );
}

function GalleryViewer({ items, index, albums, slug, canDownload, memories, onClose, onStep }: ViewerProps) {
  const item = items[index];
  const total = items.length;
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchRef = useRef<{ x: number; y: number; time: number } | null>(null);

  // Lock page scroll without moving the visitor, and compensate for the scrollbar on desktop.
  useEffect(() => {
    const body = document.body;
    const root = document.documentElement;
    const scrollY = window.scrollY;
    const previous = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
      paddingRight: body.style.paddingRight,
      rootOverflow: root.style.overflow,
      scrollBehavior: root.style.scrollBehavior,
    };
    const gap = window.innerWidth - root.clientWidth;
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";
    if (gap > 0) body.style.paddingRight = `${gap}px`;
    root.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 30);
    return () => {
      window.clearTimeout(focusTimer);
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.left = previous.left;
      body.style.right = previous.right;
      body.style.width = previous.width;
      body.style.overflow = previous.overflow;
      body.style.paddingRight = previous.paddingRight;
      root.style.overflow = previous.rootOverflow;
      if (scrollY > 0 && window.scrollY !== scrollY) {
        // Restore instantly even when the site uses smooth scrolling, so the page does not jump to the top.
        root.style.scrollBehavior = "auto";
        window.scrollTo(0, scrollY);
        root.style.scrollBehavior = previous.scrollBehavior;
      }
    };
  }, []);

  // Preload only the neighbouring full-size photos so paging feels instant without loading the whole album.
  useEffect(() => {
    if (total < 2) return;
    const neighbours = [items[(index + 1) % total], items[(index - 1 + total) % total]];
    const preloaders: HTMLImageElement[] = [];
    for (const next of neighbours) {
      if (!next || next.kind !== "image") continue;
      const src = next.url || next.thumbUrl;
      if (!src) continue;
      const img = new Image();
      img.decoding = "async";
      img.src = src;
      preloaders.push(img);
    }
  }, [index, items, total]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowRight") {
        if (total > 1) {
          event.preventDefault();
          onStep(1);
        }
      } else if (event.key === "ArrowLeft") {
        if (total > 1) {
          event.preventDefault();
          onStep(-1);
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onStep, total]);

  const onTouchStart = useCallback((event: ReactTouchEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("video, button, a")) {
      touchRef.current = null;
      return;
    }
    if (event.touches.length !== 1) {
      touchRef.current = null;
      return;
    }
    const touch = event.touches[0];
    touchRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
  }, []);

  const onTouchEnd = useCallback(
    (event: ReactTouchEvent<HTMLDivElement>) => {
      const start = touchRef.current;
      touchRef.current = null;
      if (!start || total < 2) return;
      if ((event.target as HTMLElement).closest("video, button, a")) return;
      const touch = event.changedTouches[0];
      if (!touch) return;
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      const elapsed = Date.now() - start.time;
      if (elapsed > 900) return;
      if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      onStep(dx < 0 ? 1 : -1);
    },
    [onStep, total],
  );

  if (!item || typeof document === "undefined") return null;

  const album = albums.find((entry) => entry.id === item.album_id) ?? null;
  const title = item.caption || album?.name || (memories ? "Memory" : item.kind === "video" ? "Video" : "Photograph");
  const liveAlbum = album?.name && album.name !== title ? album.name : "";

  return createPortal(
    <div
      data-gallery-viewer
      role="dialog"
      aria-modal="true"
      aria-label={item.caption ? `Photo viewer: ${item.caption}` : "Photo viewer"}
      className="fixed inset-0 z-[300] flex h-[100dvh] w-full flex-col overscroll-none bg-black font-sans text-white"
    >
      <div
        className="flex shrink-0 items-center justify-between gap-3 px-3 pt-[max(0.6rem,env(safe-area-inset-top))] sm:px-6 sm:pt-3"
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white">{title}</p>
          <p className="mt-0.5 truncate text-[11px] text-white/65" aria-live="polite">
            <span className="font-semibold text-white/85">
              {index + 1} of {total}
            </span>
            {liveAlbum ? ` · ${liveAlbum}` : ""}
            {item.contributor_name ? ` · Shared by ${item.contributor_name}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {canDownload && slug && (
            <a
              href={`/api/download?p=${encodeURIComponent(slug)}&m=${item.id}`}
              className="inline-flex h-11 items-center gap-1.5 rounded-full border border-white/30 px-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-white hover:text-black"
            >
              <DownloadIcon />
              <span className="hidden sm:inline">Download</span>
              <span className="sr-only sm:hidden">Download photo</span>
            </a>
          )}
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close viewer"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white transition hover:bg-white hover:text-black"
          >
            <CloseIcon />
          </button>
        </div>
      </div>

      <div
        className="relative flex min-h-0 flex-1 touch-pan-y select-none items-center justify-center overflow-hidden px-3 py-3 sm:px-20 sm:py-4"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        {total > 1 && (
          <button
            type="button"
            onClick={() => onStep(-1)}
            aria-label="Previous photo"
            className="absolute left-3 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur transition hover:bg-white hover:text-black sm:flex sm:left-5"
          >
            <ChevronIcon direction="left" />
          </button>
        )}

        {item.kind === "image" ? (
          <div
            key={item.id}
            className="relative flex h-full w-full items-center justify-center"
            onClick={(event) => {
              if (event.target === event.currentTarget) onClose();
            }}
          >
            <StageImage item={item} />
          </div>
        ) : (
          <StageVideo key={item.id} item={item} />
        )}

        {total > 1 && (
          <button
            type="button"
            onClick={() => onStep(1)}
            aria-label="Next photo"
            className="absolute right-3 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur transition hover:bg-white hover:text-black sm:flex sm:right-5"
          >
            <ChevronIcon direction="right" />
          </button>
        )}
      </div>

      {(item.description || item.caption) && (
        <div className="hidden shrink-0 px-16 pb-2 text-center sm:block">
          {item.caption && <p className="text-sm font-medium text-white">{item.caption}</p>}
          {item.description && (
            <p className="mx-auto mt-1 max-w-xl text-xs leading-relaxed text-white/70">{item.description}</p>
          )}
        </div>
      )}

      {total > 1 && (
        <div className="flex shrink-0 items-center gap-3 px-4 pb-[max(0.9rem,env(safe-area-inset-bottom))] pt-1 sm:hidden">
          <button
            type="button"
            onClick={() => onStep(-1)}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 text-[11px] font-semibold uppercase tracking-[0.16em] text-white active:bg-white active:text-black"
          >
            <ChevronIcon direction="left" />
            Previous
          </button>
          <button
            type="button"
            onClick={() => onStep(1)}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 text-[11px] font-semibold uppercase tracking-[0.16em] text-white active:bg-white active:text-black"
          >
            Next
            <ChevronIcon direction="right" />
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
}

export { GalleryViewer };
