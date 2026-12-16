"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Root wrapper for a rendered celebration website. Owns the `.tsite` element and
 * the motion layer: scroll reveals (opt-in via `.js-motion` so no-JS guests still
 * see everything), plus subtle parallax and pointer-tilt on luxury heroes.
 * `animate` is disabled inside the editor's scaled live preview.
 */
export function TemplateRoot({
  children,
  style,
  templateSlug,
  animate = true,
}: {
  children: ReactNode;
  style: CSSProperties;
  templateSlug: string;
  animate?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!animate || reduce) return;

    root.classList.add("js-motion");

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    let pending = false;
    const scan = () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        root.querySelectorAll(".reveal:not(.is-visible)").forEach((el) => io.observe(el));
      });
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(root, { childList: true, subtree: true });

    const fine = window.matchMedia("(pointer: fine)").matches;
    const parallax = Array.from(root.querySelectorAll<HTMLElement>("[data-parallax]"));
    const tilts = fine ? Array.from(root.querySelectorAll<HTMLElement>("[data-tilt]")) : [];
    const cleanup: (() => void)[] = [];
    let raf = 0;

    if (parallax.length > 0) {
      const onScroll = () => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const vh = window.innerHeight;
          for (const el of parallax) {
            const speed = Number(el.dataset.parallax) || 0.1;
            const rect = el.getBoundingClientRect();
            const offset = rect.top + rect.height / 2 - vh / 2;
            el.style.transform = `translate3d(0, ${(-offset * speed).toFixed(1)}px, 0)`;
          }
        });
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });
      cleanup.push(() => {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        if (raf) cancelAnimationFrame(raf);
        for (const el of parallax) el.style.transform = "";
      });
    }

    for (const el of tilts) {
      const move = (ev: PointerEvent) => {
        const rect = el.getBoundingClientRect();
        const px = (ev.clientX - rect.left) / rect.width - 0.5;
        const py = (ev.clientY - rect.top) / rect.height - 0.5;
        el.style.transform = `perspective(900px) rotateX(${(-py * 4).toFixed(2)}deg) rotateY(${(px * 5).toFixed(2)}deg)`;
      };
      const leave = () => {
        el.style.transform = "";
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
      cleanup.push(() => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerleave", leave);
        el.style.transform = "";
      });
    }

    return () => {
      io.disconnect();
      mo.disconnect();
      root.classList.remove("js-motion");
      for (const fn of cleanup) fn();
    };
  }, [animate]);

  return (
    <div
      ref={ref}
      className="tsite min-h-screen overflow-x-clip antialiased"
      style={style}
      data-template={templateSlug}
    >
      {children}
    </div>
  );
}