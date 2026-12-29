"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_LIMITS,
} from "./motion-config";

export type RouteTransitionVariant = "dither" | "tear" | "particles";

export interface RouteTransitionOverlayProps {
  /** True while entering/covering the viewport; flip to false to reveal the new route. */
  isActive: boolean;
  variant?: RouteTransitionVariant;
  /** Duration in seconds for cover/reveal phases. Default: 0.52. */
  duration?: number;
  /** Optional label displayed centered while covered. */
  label?: string;
  /** Fires once the screen is fully covered (ideal time to call router.push). */
  onCovered?: () => void;
  /** Fires after exit animation finishes completely. */
  onComplete?: () => void;
  className?: string;
}

// 4x4 Bayer ordered dithering threshold matrix normalized to [0..1)
const BAYER_4X4 = [
  0 / 16, 8 / 16, 2 / 16, 10 / 16,
  12 / 16, 4 / 16, 14 / 16, 6 / 16,
  3 / 16, 11 / 16, 1 / 16, 9 / 16,
  15 / 16, 7 / 16, 13 / 16, 5 / 16,
];

function readThemeSurface(): { bg: string; fg: string } {
  if (typeof window === "undefined") return { bg: "Canvas", fg: "CanvasText" };
  const cs = window.getComputedStyle(document.body);
  return {
    bg: cs.backgroundColor || "Canvas",
    fg: cs.color || "CanvasText",
  };
}

function DitherCanvas({
  phase,
  duration,
}: {
  phase: "in" | "out";
  duration: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { fg } = readThemeSurface();
    const cell = window.innerWidth < MOTION_LIMITS.mobileMaxWidthPx ? 18 : 14;
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;

    const cols = Math.ceil(w / cell);
    const rows = Math.ceil(h / cell);
    const start = performance.now();
    const durMs = Math.max(120, duration * 1000);
    let rafId = 0;

    const draw = (now: number) => {
      const raw = Math.min(1, (now - start) / durMs);
      const t = raw * raw * (3 - 2 * raw);
      const progress = phase === "in" ? t : 1 - t;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = fg;

      for (let r = 0; r < rows; r++) {
        const yNorm = r / Math.max(1, rows - 1);
        for (let c = 0; c < cols; c++) {
          const bayer = BAYER_4X4[(r & 3) * 4 + (c & 3)];
          // Slight vertical sweep wave combined with Bayer threshold
          const threshold = bayer * 0.72 + yNorm * 0.28;
          if (progress >= threshold) {
            ctx.fillRect(c * cell, r * cell, cell, cell);
          }
        }
      }

      if (raw < 1) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [phase, duration]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none"
    />
  );
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
}

function ParticlesCanvas({ duration }: { duration: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { bg, fg } = readThemeSurface();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count =
      w < MOTION_LIMITS.mobileMaxWidthPx
        ? MOTION_LIMITS.particlesMobile
        : MOTION_LIMITS.particlesDesktop;

    const particles: Particle[] = Array.from({ length: count }, (_, i) => {
      const seed = Math.sin(i * 12.9898) * 43758.5453;
      const f1 = seed - Math.floor(seed);
      const seed2 = Math.sin((i + 17) * 78.233) * 43758.5453;
      const f2 = seed2 - Math.floor(seed2);
      return {
        x: f1 * w,
        y: h + f2 * 180,
        vx: (f1 - 0.5) * 3.2,
        vy: -(8 + f2 * 14),
        r: 2.5 + f2 * 7.5,
        life: 0.4 + f1 * 0.6,
      };
    });

    const start = performance.now();
    const durMs = Math.max(200, duration * 1000 * 1.4);
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durMs);
      ctx.clearRect(0, 0, w, h);

      // Base veil fades in softly behind particles
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.92;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = fg;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy *= 0.985;
        if (p.y < -24) p.y = h + 20;
        ctx.globalAlpha = Math.max(0, (1 - t * 0.6) * p.life * 0.65);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [duration]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none"
    />
  );
}

/**
 * Module 3: RouteTransitionOverlay (ref. Interlude, 00:13-00:18)
 * Route transition layer with `dither` (Bayer 4x4 canvas), `tear` (jagged clip split),
 * and `particles` (lightweight pooled canvas with guaranteed unmount cleanup).
 */
export function RouteTransitionOverlay({
  isActive,
  variant = "dither",
  duration = MOTION_DURATION.routeCover,
  label,
  onCovered,
  onComplete,
  className = "",
}: RouteTransitionOverlayProps) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!isActive || !onCovered) return;
    const ms = prefersReduced ? 140 : Math.round(duration * 1000);
    const id = setTimeout(onCovered, ms);
    return () => clearTimeout(id);
  }, [isActive, duration, onCovered, prefersReduced]);

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {isActive && (
        <motion.div
          key={`route-overlay-${variant}`}
          role="status"
          aria-live="polite"
          aria-label={label || "Transición de ruta"}
          className={`fixed inset-0 z-[90] pointer-events-auto flex items-center justify-center ${className}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: prefersReduced ? 0.14 : duration * 0.65,
            ease: MOTION_EASE.curtain,
          }}
        >
          {prefersReduced ? (
            <div
              style={{ backgroundColor: "Canvas" }}
              className="fixed inset-0 opacity-95"
            />
          ) : variant === "dither" ? (
            <DitherCanvas phase="in" duration={duration} />
          ) : variant === "tear" ? (
            <>
              {/* Upper-left jagged tear half */}
              <motion.div
                initial={{ x: "-100%", y: "-6%" }}
                animate={{ x: "0%", y: "0%" }}
                exit={{ x: "-104%", y: "-8%" }}
                transition={{ duration, ease: MOTION_EASE.curtain }}
                style={{
                  backgroundColor: "currentColor",
                  clipPath:
                    "polygon(0 0, 100% 0, 56% 18%, 62% 36%, 48% 52%, 58% 72%, 44% 88%, 52% 100%, 0 100%)",
                }}
                className="fixed inset-0 will-change-transform"
              />
              {/* Lower-right matching jagged tear half */}
              <motion.div
                initial={{ x: "100%", y: "6%" }}
                animate={{ x: "0%", y: "0%" }}
                exit={{ x: "104%", y: "8%" }}
                transition={{ duration, ease: MOTION_EASE.curtain }}
                style={{
                  backgroundColor: "currentColor",
                  clipPath:
                    "polygon(100% 0, 56% 18%, 62% 36%, 48% 52%, 58% 72%, 44% 88%, 52% 100%, 100% 100%)",
                }}
                className="fixed inset-0 will-change-transform"
              />
            </>
          ) : (
            <ParticlesCanvas duration={duration} />
          )}

          {label && (
            <motion.span
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24, ease: MOTION_EASE.expoOut }}
              style={{
                color: variant === "particles" ? "CanvasText" : "Canvas",
              }}
              className="relative z-10 font-mono text-xs uppercase tracking-[0.26em] px-4 py-2 rounded-full border border-current/25"
            >
              {label}
            </motion.span>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
