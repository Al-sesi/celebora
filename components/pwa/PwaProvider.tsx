"use client";

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import {
  BACK_ONLINE_TEXT,
  isPrivatePath,
  OFFLINE_BANNER_TEXT,
  OFFLINE_DASHBOARD_TEXT,
} from "@/lib/pwa/policy";
import { syncAllPending } from "@/lib/pwa/sync";
import { useOnline } from "@/lib/pwa/use-online";

type InstallMode = "ios" | "generic";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type PwaContextValue = {
  online: boolean;
  canInstall: boolean;
  isIos: boolean;
  isStandalone: boolean;
  promptInstall: () => Promise<void>;
  openInstallGuide: (mode?: InstallMode) => void;
};

const PwaContext = createContext<PwaContextValue | null>(null);

export function usePwa(): PwaContextValue {
  const context = useContext(PwaContext);
  if (!context) throw new Error("usePwa must be used inside PwaProvider");
  return context;
}

function warmAssets(worker: ServiceWorker | null): void {
  if (!worker) return;
  window.setTimeout(() => {
    try {
      const urls = new Set<string>();
      const origin = window.location.origin;
      for (const entry of performance.getEntriesByType("resource")) {
        const name = (entry as PerformanceResourceTiming).name;
        let path = "";
        try {
          const parsed = new URL(name);
          if (parsed.origin !== origin) continue;
          path = parsed.pathname;
        } catch {
          continue;
        }
        if (
          path.startsWith("/_next/static/") ||
          path.startsWith("/images/") ||
          path.startsWith("/icons/") ||
          path.startsWith("/splash/") ||
          path === "/_next/image" ||
          path === "/manifest.webmanifest"
        ) {
          urls.add(name);
          if (urls.size >= 100) break;
        }
      }
      for (const critical of [
        "/manifest.webmanifest",
        "/icon.svg",
        "/icons/icon-192.png",
        "/icons/icon-512.png",
      ]) {
        urls.add(origin + critical);
      }
      worker.postMessage({ type: "WARM_CACHE", urls: Array.from(urls) });
    } catch {
      // Asset warming is best-effort.
    }
  }, 1200);
}

function OfflineStatusBanner({ online, backOnline }: { online: boolean; backOnline: boolean }) {
  const pathname = usePathname() || "/";
  const offlineMessage = isPrivatePath(pathname) ? OFFLINE_DASHBOARD_TEXT : OFFLINE_BANNER_TEXT;

  useEffect(() => {
    if (!online) return;
    try {
      navigator.serviceWorker?.controller?.postMessage({ type: "CACHE_PAGE", url: window.location.href });
    } catch {
      // Page caching is best-effort.
    }
  }, [pathname, online]);

  if (!online) {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex justify-center px-4 print:hidden">
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto flex max-w-[min(94vw,580px)] items-start gap-3 rounded-2xl border border-gold/35 bg-ink/95 px-4 py-3 text-[0.82rem] leading-relaxed text-ivory shadow-[var(--shadow-lift)] backdrop-blur"
        >
          <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gold/20 text-gold">
            <Icon name="alert" size={14} />
          </span>
          <span>{offlineMessage}</span>
        </div>
      </div>
    );
  }

  if (backOnline) {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex justify-center px-4 print:hidden">
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-gold/40 bg-ink/95 px-4 py-2.5 text-[0.82rem] text-ivory shadow-[var(--shadow-lift)]"
        >
          <Icon name="check-circle" size={15} />
          {BACK_ONLINE_TEXT}
        </div>
      </div>
    );
  }

  return null;
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const online = useOnline();
  const [canInstall, setCanInstall] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [guideMode, setGuideMode] = useState<InstallMode | null>(null);
  const [updateReady, setUpdateReady] = useState(false);
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const [backOnline, setBackOnline] = useState(false);

  const bipRef = useRef<BeforeInstallPromptEvent | null>(null);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const reloadOnControllerChangeRef = useRef(false);
  const wasOnlineRef = useRef(online);

  useEffect(() => {
    const ua = navigator.userAgent || "";
    const ios =
      /iphone|ipad|ipod/i.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);

    const timer = window.setTimeout(() => {
      setIsIos(ios);
      setIsStandalone(standalone);
    }, 0);

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      bipRef.current = event as BeforeInstallPromptEvent;
      setCanInstall(true);
    };
    const onInstalled = () => {
      bipRef.current = null;
      setCanInstall(false);
      setIsStandalone(true);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let cancelled = false;

    const onControllerChange = () => {
      if (reloadOnControllerChangeRef.current) {
        reloadOnControllerChangeRef.current = false;
        window.location.reload();
        return;
      }
      try {
        navigator.serviceWorker.controller?.postMessage({ type: "CACHE_PAGE", url: window.location.href });
      } catch {
        // Page caching is best-effort.
      }
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        });
        if (cancelled) return;
        registrationRef.current = registration;
        if (registration.waiting && navigator.serviceWorker.controller) {
          setUpdateReady(true);
        }
        registration.addEventListener("updatefound", () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (installing.state === "installed" && navigator.serviceWorker.controller) {
              setUpdateReady(true);
            }
          });
        });
        const ready = await navigator.serviceWorker.ready;
        if (cancelled) return;
        const worker = ready.active ?? navigator.serviceWorker.controller;
        warmAssets(worker);
        try {
          worker?.postMessage({ type: "CACHE_PAGE", url: window.location.href });
        } catch {
          // Page caching is best-effort.
        }
      } catch {
        // Service workers are unavailable (e.g. some private browsing modes).
      }
    };
    void register();

    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      void navigator.serviceWorker
        .getRegistration()
        .then((registration) => registration?.update())
        .catch(() => undefined);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  useEffect(() => {
    const wasOnline = wasOnlineRef.current;
    wasOnlineRef.current = online;
    if (online && !wasOnline) {
      router.refresh();
      void syncAllPending();
      const show = window.setTimeout(() => setBackOnline(true), 0);
      const hide = window.setTimeout(() => setBackOnline(false), 3500);
      return () => {
        window.clearTimeout(show);
        window.clearTimeout(hide);
      };
    }
    if (!online) {
      const hide = window.setTimeout(() => setBackOnline(false), 0);
      return () => window.clearTimeout(hide);
    }
    return undefined;
  }, [online, router]);

  useEffect(() => {
    const onOnline = () => {
      void syncAllPending();
    };
    window.addEventListener("online", onOnline);
    const timer = window.setTimeout(() => {
      if (navigator.onLine) void syncAllPending();
    }, 900);
    return () => {
      window.removeEventListener("online", onOnline);
      window.clearTimeout(timer);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (isStandalone) return;
    const event = bipRef.current;
    if (event) {
      try {
        await event.prompt();
        const choice = await event.userChoice;
        if (choice.outcome === "accepted") {
          bipRef.current = null;
          setCanInstall(false);
        }
      } catch {
        setGuideMode(isIos ? "ios" : "generic");
      }
      return;
    }
    setGuideMode(isIos ? "ios" : "generic");
  }, [isIos, isStandalone]);

  const openInstallGuide = useCallback(
    (mode?: InstallMode) => {
      setGuideMode(mode ?? (isIos ? "ios" : "generic"));
    },
    [isIos],
  );

  const updateNow = useCallback(() => {
    const waiting = registrationRef.current?.waiting;
    if (waiting) {
      reloadOnControllerChangeRef.current = true;
      waiting.postMessage({ type: "SKIP_WAITING" });
      window.setTimeout(() => {
        if (reloadOnControllerChangeRef.current) {
          reloadOnControllerChangeRef.current = false;
          window.location.reload();
        }
      }, 1800);
      return;
    }
    window.location.reload();
  }, []);

  const value = useMemo<PwaContextValue>(
    () => ({
      online,
      canInstall,
      isIos,
      isStandalone,
      promptInstall,
      openInstallGuide,
    }),
    [online, canInstall, isIos, isStandalone, promptInstall, openInstallGuide],
  );

  return (
    <PwaContext.Provider value={value}>
      {children}

      <Suspense fallback={null}>
        <OfflineStatusBanner online={online} backOnline={backOnline} />
      </Suspense>

      {updateReady && !updateDismissed ? (
        <div className="pointer-events-none fixed inset-x-0 top-3 z-[75] flex justify-center px-3 print:hidden">
          <div
            role="status"
            className="pointer-events-auto flex w-full max-w-xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/40 bg-white/95 px-4 py-3 text-[0.84rem] text-ink shadow-[var(--shadow-lift)] backdrop-blur"
          >
            <span className="inline-flex items-center gap-2">
              <Icon name="sparkle" size={15} />
              A new version of Celebora is ready.
            </span>
            <span className="flex items-center gap-2">
              <button
                type="button"
                onClick={updateNow}
                className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-1.5 text-[0.78rem] font-semibold text-ivory transition hover:bg-charcoal"
              >
                <Icon name="refresh" size={13} />
                Update now
              </button>
              <button
                type="button"
                onClick={() => setUpdateDismissed(true)}
                className="rounded-full px-3 py-1.5 text-[0.78rem] text-muted transition hover:text-ink"
              >
                Later
              </button>
            </span>
          </div>
        </div>
      ) : null}

      {guideMode ? (
        <div
          className="fixed inset-0 z-[95] flex items-end justify-center bg-ink/60 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Install Celebora"
        >
          <button
            type="button"
            aria-label="Close install instructions"
            className="absolute inset-0 cursor-default"
            onClick={() => setGuideMode(null)}
          />
          <div className="relative w-full max-w-md rounded-[1.75rem] border border-line bg-white p-6 shadow-[var(--shadow-lift)] sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-ink text-gold">
                <Icon name="download" size={19} />
              </span>
              <button
                type="button"
                onClick={() => setGuideMode(null)}
                aria-label="Close"
                className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted transition hover:border-ink hover:text-ink"
              >
                <Icon name="close" size={15} />
              </button>
            </div>
            {guideMode === "ios" ? (
              <>
                <h2 className="mt-4 font-display text-[1.45rem] leading-tight text-ink">
                  Add Celebora to your Home Screen
                </h2>
                <p className="mt-1.5 text-[0.86rem] text-muted">
                  Install Celebora on your iPhone or iPad in a few taps using Safari.
                </p>
                <ol className="mt-4 flex flex-col gap-3 text-[0.88rem] text-charcoal">
                  <li className="flex gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-cream text-[0.72rem] font-semibold text-gold-deep">1</span>
                    <span>Open <strong className="font-semibold text-ink">celebora.com.ng</strong> in Safari.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-cream text-[0.72rem] font-semibold text-gold-deep">2</span>
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      Tap the Share button
                      <span className="inline-flex items-center gap-1 rounded-lg border border-line bg-ivory px-2 py-1 text-[0.78rem] font-medium text-ink">
                        <Icon name="share" size={13} /> Share
                      </span>
                      in the Safari toolbar.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-cream text-[0.72rem] font-semibold text-gold-deep">3</span>
                    <span>Scroll down and tap <strong className="font-semibold text-ink">Add to Home Screen</strong>.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-cream text-[0.72rem] font-semibold text-gold-deep">4</span>
                    <span>Tap <strong className="font-semibold text-ink">Add</strong>. Celebora will open like an app from your Home Screen.</span>
                  </li>
                </ol>
              </>
            ) : (
              <>
                <h2 className="mt-4 font-display text-[1.45rem] leading-tight text-ink">
                  Install Celebora
                </h2>
                <p className="mt-1.5 text-[0.86rem] text-muted">
                  Keep Celebora one tap away and open your saved pages even without a connection.
                </p>
                <ul className="mt-4 flex flex-col gap-3 text-[0.88rem] text-charcoal">
                  <li className="flex gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-cream text-[0.72rem] font-semibold text-gold-deep">1</span>
                    <span>On <strong className="font-semibold text-ink">Android</strong>, open Celebora in Chrome and tap the menu (⋮), then <strong className="font-semibold text-ink">Install app</strong> or <strong className="font-semibold text-ink">Add to Home screen</strong>.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-cream text-[0.72rem] font-semibold text-gold-deep">2</span>
                    <span>On <strong className="font-semibold text-ink">desktop Chrome or Edge</strong>, click the install icon in the address bar, or open the browser menu and choose <strong className="font-semibold text-ink">Install Celebora</strong>.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-cream text-[0.72rem] font-semibold text-gold-deep">3</span>
                    <span>On <strong className="font-semibold text-ink">iPhone or iPad</strong>, use Safari: tap Share, then <strong className="font-semibold text-ink">Add to Home Screen</strong>.</span>
                  </li>
                </ul>
              </>
            )}
            <button
              type="button"
              onClick={() => setGuideMode(null)}
              className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-ink px-5 py-3 text-[0.86rem] font-semibold text-ivory transition hover:bg-charcoal"
            >
              Got it
            </button>
          </div>
        </div>
      ) : null}
    </PwaContext.Provider>
  );
}
