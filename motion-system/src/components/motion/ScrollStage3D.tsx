"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import {
  MOTION_LIMITS,
  MOTION_SPRING,
  circleClipPath,
} from "./motion-config";

export interface ScrollStageLayer {
  id: string;
  label?: string;
  /** Arbitrary visual sheet content (image, card, SVG, composition). */
  content: ReactNode;
}

export interface ScrollStage3DProps {
  /** Alternating 3D sheets revealed sequentially during scroll. */
  layers: ScrollStageLayer[];
  /** Display headline revealed via expanding focal clip-path. */
  headline: ReactNode;
  /** Optional subtitle or metadata rendered beneath the display headline. */
  subheadline?: ReactNode;
  /** Total scroll track height on desktop (Tailwind class or CSS length). */
  scrollHeightClassName?: string;
  /** Focal clip-path origin in percent [cx, cy]. Default: [50, 50]. */
  focalOrigin?: [number, number];
  /** Initial / final circular clip-path radius in percent. Default: [6, 115]. */
  clipRadiusRange?: [number, number];
  /** Perspective distance in px. Default: 1200. */
  perspectivePx?: number;
  className?: string;
}

interface LayerPlateProps {
  layer: ScrollStageLayer;
  index: number;
  total: number;
  progress: MotionValue<number>;
  isMobile: boolean;
}

function LayerPlate({
  layer,
  index,
  total,
  progress,
  isMobile,
}: LayerPlateProps) {
  // Reserve 0.0 -> 0.72 of scroll progress for alternating sheets; 0.62 -> 1.0 expands focal headline
  const segment = 0.72 / Math.max(1, total);
  const start = index * segment;
  const peak = start + segment * 0.5;
  const end = Math.min(0.88, start + segment * 1.15);

  const opacity = useTransform(
    progress,
    index === 0 ? [0, peak, end] : [Math.max(0, start - 0.06), start + 0.04, peak, end],
    index === 0 ? [1, 1, 0.12] : [0, 1, 1, 0.12]
  );

  const y = useTransform(
    progress,
    [Math.max(0, start - 0.08), peak, end],
    isMobile ? [40, 0, -32] : [90, 0, -72]
  );

  const scale = useTransform(
    progress,
    [Math.max(0, start - 0.08), peak, end],
    [0.88, 1, 0.92]
  );

  const rotateX = useTransform(
    progress,
    [Math.max(0, start - 0.08), peak, end],
    isMobile ? [0, 0, 0] : [14, 0, -11]
  );

  const rotateY = useTransform(
    progress,
    [Math.max(0, start - 0.08), peak, end],
    isMobile ? [0, 0, 0] : [index % 2 === 0 ? -7 : 7, 0, index % 2 === 0 ? 5 : -5]
  );

  return (
    <motion.div
      style={{
        opacity,
        y,
        scale,
        rotateX,
        rotateY,
        transformStyle: "preserve-3d",
        zIndex: index + 1,
      }}
      className="absolute inset-0 flex items-center justify-center p-4 sm:p-8 will-change-transform"
      aria-label={layer.label}
    >
      <div className="w-full max-w-3xl h-full max-h-[68vh] rounded-2xl border border-current/15 bg-current/[0.03] backdrop-blur-sm overflow-hidden shadow-2xl">
        {layer.content}
      </div>
    </motion.div>
  );
}

/**
 * Module 1: ScrollStage3D (ref. Codrops, 00:03-00:06)
 * Scroll-linked 3D sheet stage + expanding circular clip-path reveal over a display headline.
 */
export function ScrollStage3D({
  layers,
  headline,
  subheadline,
  scrollHeightClassName = "h-[240vh] md:h-[300vh]",
  focalOrigin = [50, 50],
  clipRadiusRange = [0, 115],
  perspectivePx = 1200,
  className = "",
}: ScrollStage3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () =>
      setIsMobile(window.innerWidth < MOTION_LIMITS.mobileMaxWidthPx);
    check();
    window.addEventListener("resize", check, { passive: true });
    return () => window.removeEventListener("resize", check);
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, MOTION_SPRING.scrollSmooth);

  // Circular focal clip-path expands during the second half of the stage
  const clipPath = useTransform(smoothProgress, (v) => {
    const t = Math.max(0, Math.min(1, (v - 0.56) / 0.4));
    // Expo-out focal expansion
    const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
    const radius =
      clipRadiusRange[0] + (clipRadiusRange[1] - clipRadiusRange[0]) * eased;
    return circleClipPath(radius, focalOrigin[0], focalOrigin[1]);
  });

  const headlineScale = useTransform(smoothProgress, [0.56, 0.96], [0.92, 1]);
  const headlineOpacity = useTransform(smoothProgress, [0.52, 0.66], [0, 1]);
  const progressBarScaleX = useTransform(smoothProgress, [0, 1], [0, 1]);

  if (prefersReduced) {
    return (
      <section className={`w-full py-12 space-y-6 ${className}`}>
        <div className="space-y-3 text-center max-w-3xl mx-auto px-4">
          <div className="text-3xl sm:text-5xl font-semibold tracking-tight">
            {headline}
          </div>
          {subheadline && (
            <div className="text-sm sm:text-base opacity-75">{subheadline}</div>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto px-4">
          {layers.map((layer) => (
            <div
              key={layer.id}
              className="rounded-2xl border border-current/15 bg-current/[0.03] overflow-hidden min-h-[220px]"
            >
              {layer.content}
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      ref={containerRef}
      className={`relative w-full ${scrollHeightClassName} ${className}`}
    >
      <div
        className="sticky top-0 h-[100svh] w-full overflow-hidden flex items-center justify-center"
        style={{ perspective: isMobile ? "none" : `${perspectivePx}px` }}
      >
        {/* Alternating 3D sheets */}
        <div className="relative w-full h-full">
          {layers.map((layer, index) => (
            <LayerPlate
              key={layer.id}
              layer={layer}
              index={index}
              total={layers.length}
              progress={smoothProgress}
              isMobile={isMobile}
            />
          ))}
        </div>

        {/* Expanding circular focal clip-path over display headline */}
        <motion.div
          style={{
            clipPath,
            WebkitClipPath: clipPath,
            opacity: headlineOpacity,
            backgroundColor: "var(--stage-reveal-bg, Canvas)",
          }}
          className="absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center pointer-events-none"
        >
          <motion.div
            style={{ scale: headlineScale }}
            className="max-w-4xl space-y-4 will-change-transform"
          >
            <div className="text-4xl sm:text-6xl md:text-7xl font-semibold tracking-tight leading-[0.98]">
              {headline}
            </div>
            {subheadline && (
              <div className="text-sm sm:text-lg opacity-75 max-w-2xl mx-auto">
                {subheadline}
              </div>
            )}
          </motion.div>
        </motion.div>

        {/* Minimal scroll progress hairline */}
        <div
          aria-hidden="true"
          className="absolute bottom-6 left-1/2 -translate-x-1/2 w-40 h-[2px] bg-current/15 overflow-hidden rounded-full z-40"
        >
          <motion.div
            style={{ scaleX: progressBarScaleX, transformOrigin: "0% 50%" }}
            className="h-full w-full bg-current"
          />
        </div>
      </div>
    </section>
  );
}
