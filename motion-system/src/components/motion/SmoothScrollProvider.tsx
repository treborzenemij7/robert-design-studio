"use client";

import { useEffect, type ReactNode } from "react";
import { MotionConfig } from "motion/react";

export interface SmoothScrollProviderProps {
  children: ReactNode;
  /** Enables optional Lenis smooth scroll when prefers-reduced-motion is NOT active. */
  enableLenis?: boolean;
  /** Lenis lerp factor (0.06 = silky, 0.12 = responsive). */
  lerp?: number;
  /** Override reduced motion behavior for QA ("user" | "always" | "never"). */
  reducedMotion?: "user" | "always" | "never";
}

export function SmoothScrollProvider({
  children,
  enableLenis = true,
  lerp = 0.09,
  reducedMotion = "user",
}: SmoothScrollProviderProps) {
  useEffect(() => {
    if (!enableLenis || typeof window === "undefined") return;
    if (reducedMotion === "always") return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches && reducedMotion === "user") return;

    let rafId = 0;
    let cancelled = false;
    let destroyLenis: (() => void) | undefined;

    // Dynamic import keeps Lenis strictly optional and tree-shakeable
    import("lenis")
      .then(({ default: Lenis }) => {
        if (cancelled) return;
        const lenis = new Lenis({
          lerp,
          smoothWheel: true,
          syncTouch: false,
        });
        const raf = (time: number) => {
          lenis.raf(time);
          rafId = requestAnimationFrame(raf);
        };
        rafId = requestAnimationFrame(raf);
        destroyLenis = () => {
          cancelAnimationFrame(rafId);
          lenis.destroy();
        };
      })
      .catch(() => {
        // Lenis is optional; native scrolling continues seamlessly if unavailable
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      destroyLenis?.();
    };
  }, [enableLenis, lerp, reducedMotion]);

  return <MotionConfig reducedMotion={reducedMotion}>{children}</MotionConfig>;
}
