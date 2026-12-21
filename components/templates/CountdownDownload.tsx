"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  COUNTDOWN_FORMATS,
  DEFAULT_COUNTDOWN_FORMAT,
  countdownFileName,
  countdownFormat,
  countdownView,
  type CountdownDesign,
  type CountdownFormatId,
} from "@/lib/countdown-design";
import {
  drawCountdown,
  ensureCountdownFonts,
  loadCountdownPhoto,
  readCountdownFonts,
  renderCountdownCanvas,
  type CountdownFontStacks,
} from "./countdown-render";

type Phase = "loading" | "ready" | "error";

function DownloadIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M12 3.5v11" />
      <path d="m7.6 10.4 4.4 4.4 4.4-4.4" />
      <path d="M4.5 17.5v1.6a1.4 1.4 0 0 0 1.4 1.4h12.2a1.4 1.4 0 0 0 1.4-1.4v-1.6" />
    </svg>
  );
}

function CloseIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true" className={className}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

function designSignature(design: CountdownDesign): string {
  return JSON.stringify([
    design.templateSlug,
    design.motif,
    design.dark,
    design.isCouple,
    design.names,
    design.monogram,
    design.eyebrow,
    design.tagline,
    design.date,
    design.time,
    design.dateText,
    design.timeText,
    design.eventName,
    design.venue,
    design.photoUrl,
    design.colors,
    design.categorySlug,
  ]);
}

function dataUrlToBlob(dataUrl: string): Blob | null {
  const match = /^data:image\/png;base64,(.+)$/.exec(dataUrl);
  if (!match) return null;
  const binary = atob(match[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: "image/png" });
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    const fallback = () => {
      try {
        resolve(dataUrlToBlob(canvas.toDataURL("image/png")));
      } catch {
        resolve(null);
      }
    };
    if (typeof canvas.toBlob !== "function") {
      fallback();
      return;
    }
    try {
      canvas.toBlob((blob) => resolve(blob ?? dataUrlToBlobSafe(canvas)), "image/png");
    } catch {
      fallback();
    }
  });
}

function dataUrlToBlobSafe(canvas: HTMLCanvasElement): Blob | null {
  try {
    return dataUrlToBlob(canvas.toDataURL("image/png"));
  } catch {
    return null;
  }
}

export function CountdownDownload({ design }: { design: CountdownDesign }) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<CountdownFormatId>(DEFAULT_COUNTDOWN_FORMAT);
  const [phase, setPhase] = useState<Phase>("loading");
  const [begun, setBegun] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  const buttonRef = useRef<HTMLButtonElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const fontsRef = useRef<CountdownFontStacks | null>(null);
  const renderIdRef = useRef(0);
  const readyKeyRef = useRef("");
  const designRef = useRef(design);
  const signature = useMemo(() => designSignature(design), [design]);

  // Keep the ref current before the render effects below run on the same commit.
  useEffect(() => {
    designRef.current = design;
  }, [design]);

  const openModal = useCallback(() => {
    setFormat(DEFAULT_COUNTDOWN_FORMAT);
    setBegun(false);
    setDownloadError("");
    setPhase("loading");
    setOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setOpen(false);
    setDownloading(false);
    setDownloadError("");
    window.requestAnimationFrame(() => buttonRef.current?.focus());
  }, []);

  // Lock page scroll + close on Escape while the modal is open.
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 30);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  // Release the preview canvas memory once the modal is closed.
  useEffect(() => {
    if (open) return;
    const canvas = previewRef.current;
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }, [open]);

  // Renders the live preview whenever the modal opens, the format changes, or the design updates.
  useEffect(() => {
    if (!open) {
      readyKeyRef.current = "";
      return;
    }
    const id = ++renderIdRef.current;
    let cancelled = false;
    const current = designRef.current;
    const key = `${format}|${signature}`;
    // A design tweak in the same format refreshes silently; opening or switching format shows the spinner.
    const silent = readyKeyRef.current.startsWith(`${format}|`);

    const run = async () => {
      if (!silent) setPhase("loading");
      setDownloadError("");
      try {
        const fonts = fontsRef.current ?? readCountdownFonts(buttonRef.current);
        fontsRef.current = fonts;
        const formatDef = countdownFormat(format);
        const view = countdownView(current.date, current.time, Date.now());
        if (cancelled || id !== renderIdRef.current) return;
        setBegun(view.kind === "begun");
        const sample = [
          current.names.primary,
          current.names.secondary,
          current.eventName,
          current.dateText,
          current.timeText,
          current.venue,
          current.tagline,
          current.eyebrow,
          current.monogram,
          "0123456789 ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz &",
        ].join(" ");
        const photoPromise = loadCountdownPhoto(current.photoUrl);
        const fontsPromise = ensureCountdownFonts(fonts, sample).then(() => {
          // Re-read stacks, e.g. when template fonts finished registering.
          const fresh = readCountdownFonts(buttonRef.current);
          fontsRef.current = fresh;
          return fresh;
        });
        const [photo, loadedFonts] = await Promise.all([photoPromise, fontsPromise]);
        if (cancelled || id !== renderIdRef.current) return;
        const canvas = previewRef.current;
        if (!canvas) return;
        drawCountdown(canvas, { design: current, format: formatDef, view, fonts: loadedFonts, photo });
        if (cancelled || id !== renderIdRef.current) return;
        readyKeyRef.current = key;
        setPhase("ready");
      } catch {
        if (!cancelled && id === renderIdRef.current) {
          readyKeyRef.current = "";
          setPhase("error");
        }
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [open, format, signature]);

  const handleDownload = useCallback(async () => {
    if (downloading) return;
    setDownloading(true);
    setDownloadError("");
    try {
      const current = designRef.current;
      const fonts = fontsRef.current ?? readCountdownFonts(buttonRef.current);
      fontsRef.current = fonts;
      const formatDef = countdownFormat(format);
      const { canvas, view } = await renderCountdownCanvas({ design: current, format: formatDef, fonts, nowMs: Date.now() });
      if (view.kind === "begun") {
        setBegun(true);
        setDownloading(false);
        return;
      }
      const blob = await canvasToPngBlob(canvas);
      if (!blob) {
        setDownloadError("We couldn't create the image. Please try again.");
        setDownloading(false);
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = countdownFileName(current, formatDef);
      link.rel = "noopener";
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch {
      setDownloadError("We couldn't create the image. Please try again.");
    } finally {
      setDownloading(false);
    }
  }, [downloading, format]);

  const formatDef = countdownFormat(format);
  const primaryName = design.names.secondary
    ? `${design.names.primary} & ${design.names.secondary}`
    : design.names.primary;
  const previewRatio = `${formatDef.width} / ${formatDef.height}`;
  const previewWidth = `min(100%, calc(58dvh * ${(formatDef.width / formatDef.height).toFixed(4)}))`;

  return (
    <>
      <div className="mt-8 flex justify-center">
        <button
          ref={buttonRef}
          type="button"
          onClick={openModal}
          data-countdown-download
          className="group inline-flex items-center gap-2.5 rounded-full border border-[var(--t-line)] bg-[var(--t-surface)] px-6 py-3 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--t-ink)] shadow-[0_14px_36px_-24px_rgba(0,0,0,0.5)] transition hover:border-[var(--t-accent)] hover:text-[var(--t-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--t-accent)] focus-visible:ring-offset-2"
        >
          <DownloadIcon className="h-4 w-4 text-[var(--t-accent)]" />
          Download Countdown
        </button>
      </div>

      {open
        ? createPortal(
            <div
              className="fixed inset-0 z-[200] flex items-end justify-center bg-ink/75 backdrop-blur-sm sm:items-center sm:p-6"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) closeModal();
              }}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="countdown-download-title"
                className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[1.75rem] bg-ivory font-sans text-ink shadow-[0_40px_120px_-30px_rgba(0,0,0,0.65)] sm:max-h-[90vh] sm:rounded-[1.75rem]"
              >
                <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-7 sm:py-5">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-gold-deep">Countdown graphic</p>
                    <h2 id="countdown-download-title" className="mt-1 truncate font-display text-xl leading-tight text-ink sm:text-2xl">
                      {design.eventName || `${primaryName} countdown`}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {[primaryName, design.dateText, design.timeText].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={closeModal}
                    aria-label="Close preview"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-white/70 text-muted transition hover:border-gold hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-deep"
                  >
                    <CloseIcon className="h-[18px] w-[18px]" />
                  </button>
                </div>

                <div className="grid min-h-0 flex-1 gap-0 overflow-y-auto md:grid-cols-[minmax(0,1fr)_320px] md:overflow-hidden">
                  <div className="flex min-h-[280px] items-center justify-center bg-cream px-4 py-5 sm:px-8 md:overflow-hidden md:py-8">
                    <div
                      className="relative overflow-hidden rounded-xl bg-white shadow-[0_26px_70px_-32px_rgba(23,20,15,0.55)] ring-1 ring-line"
                      style={{ width: previewWidth, aspectRatio: previewRatio }}
                    >
                      <canvas
                        ref={previewRef}
                        data-countdown-preview
                        data-countdown-format={format}
                        aria-label={`${primaryName} countdown graphic preview, ${formatDef.label} ${formatDef.width} by ${formatDef.height} pixels`}
                        className="block h-full w-full"
                      />
                      {phase === "loading" && (
                        <div className="absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-[2px]">
                          <div className="flex flex-col items-center gap-2 text-muted">
                            <span className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-gold-deep" aria-hidden="true" />
                            <span className="text-[11px] font-semibold uppercase tracking-[0.22em]">Preparing preview</span>
                          </div>
                        </div>
                      )}
                      {phase === "error" && (
                        <div className="absolute inset-0 flex items-center justify-center bg-white/90 p-6 text-center">
                          <p className="max-w-xs text-sm leading-relaxed text-muted">
                            We couldn&apos;t prepare the preview on this device. Please close and try again.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-5 border-t border-line bg-ivory px-5 py-5 sm:px-7 md:overflow-y-auto md:border-l md:border-t-0 md:py-6">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-muted">Format</p>
                      <div role="tablist" aria-label="Image format" className="mt-2.5 grid gap-2">
                        {COUNTDOWN_FORMATS.map((option) => {
                          const selected = option.id === format;
                          return (
                            <button
                              key={option.id}
                              type="button"
                              role="tab"
                              aria-selected={selected}
                              onClick={() => setFormat(option.id)}
                              data-countdown-format-tab={option.id}
                              className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-deep ${
                                selected
                                  ? "border-gold-deep bg-white shadow-[0_12px_30px_-22px_rgba(157,122,56,0.8)]"
                                  : "border-line bg-white/50 hover:border-gold"
                              }`}
                            >
                              <span className="flex items-center gap-3">
                                <span
                                  aria-hidden="true"
                                  className={`block shrink-0 rounded-[4px] border-2 ${selected ? "border-gold-deep bg-gold-soft/60" : "border-caramel/70"}`}
                                  style={{
                                    width: option.id === "story" ? 17 : option.id === "portrait" ? 22 : 24,
                                    height: option.id === "story" ? 28 : option.id === "portrait" ? 28 : 24,
                                  }}
                                />
                                <span>
                                  <span className="block text-sm font-semibold text-ink">{option.label}</span>
                                  <span className="block text-[11px] text-muted">{option.ratio}</span>
                                </span>
                              </span>
                              <span className="text-[11px] font-semibold tabular-nums text-muted">
                                {option.width} × {option.height}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-line bg-white/60 px-4 py-3 text-xs leading-relaxed text-muted">
                      <p className="font-semibold text-ink">Ready for social sharing</p>
                      <p className="mt-1">
                        High-resolution PNG with your names, event details, photo, date, time, venue and a live countdown in your{" "}
                        {design.templateName} design.
                      </p>
                    </div>

                    {begun && (
                      <div role="status" className="rounded-2xl border border-gold/60 bg-gold-soft/30 px-4 py-3 text-xs leading-relaxed text-ink">
                        This event has started, so its countdown graphic is no longer available.
                      </div>
                    )}

                    {downloadError && (
                      <p role="alert" className="text-xs font-semibold text-rose-deep">
                        {downloadError}
                      </p>
                    )}

                    <div className="mt-auto flex flex-col gap-2.5">
                      <button
                        type="button"
                        onClick={handleDownload}
                        disabled={phase !== "ready" || begun || downloading}
                        data-countdown-download-confirm
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-[11px] font-bold uppercase tracking-[0.2em] text-ivory transition hover:bg-charcoal disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-deep focus-visible:ring-offset-2"
                      >
                        <DownloadIcon className="h-4 w-4" />
                        {downloading ? "Preparing PNG…" : begun ? "Countdown ended" : `Download ${formatDef.label} PNG`}
                      </button>
                      <button
                        type="button"
                        onClick={closeModal}
                        className="inline-flex w-full items-center justify-center rounded-full border border-line bg-white/70 px-6 py-3 text-[11px] font-bold uppercase tracking-[0.2em] text-ink transition hover:border-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-deep"
                      >
                        Back to website
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
