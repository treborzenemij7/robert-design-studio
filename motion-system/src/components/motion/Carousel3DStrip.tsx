"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { motion, useReducedMotion, type PanInfo } from "motion/react";
import { MOTION_LIMITS, MOTION_SPRING } from "./motion-config";

export interface Carousel3DItem {
  id: string;
  title: string;
  subtitle?: string;
  tag?: string;
  content: ReactNode;
}

export interface Carousel3DStripProps {
  items: Carousel3DItem[];
  initialIndex?: number;
  /** CSS perspective distance in px. Default: 1100. */
  perspectivePx?: number;
  /** Max Y-rotation (deg) per step away from center. Default: 22. */
  curveAngleDeg?: number;
  /** Card spacing along X in px (desktop). Default: 310. */
  cardSpacingPx?: number;
  onActiveChange?: (index: number, item: Carousel3DItem) => void;
  className?: string;
}

/**
 * Module 6: Carousel3DStrip (ref. 21ST, 00:30-00:35)
 * Horizontal 3D perspective strip with side-card curvature, pointer drag, wheel step,
 * keyboard navigation, hovered/active focus lift, mobile simplification & reduced-motion support.
 */
export function Carousel3DStrip({
  items,
  initialIndex = 0,
  perspectivePx = 1100,
  curveAngleDeg = 22,
  cardSpacingPx = 310,
  onActiveChange,
  className = "",
}: Carousel3DStripProps) {
  const prefersReduced = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(
    Math.max(0, Math.min(items.length - 1, initialIndex))
  );
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const wheelLockRef = useRef<number>(0);

  useEffect(() => {
    const check = () =>
      setIsMobile(window.innerWidth < MOTION_LIMITS.mobileMaxWidthPx);
    check();
    window.addEventListener("resize", check, { passive: true });
    return () => window.removeEventListener("resize", check);
  }, []);

  const goTo = useCallback(
    (next: number) => {
      if (items.length === 0) return;
      const clamped = Math.max(0, Math.min(items.length - 1, next));
      setActiveIndex(clamped);
      onActiveChange?.(clamped, items[clamped]);
    },
    [items, onActiveChange]
  );

  // Wheel horizontal/trackpad stepping (throttled so 1 gesture = 1 card)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (Math.abs(delta) < 12) return;
      e.preventDefault();
      const now = performance.now();
      if (now - wheelLockRef.current < 260) return;
      wheelLockRef.current = now;
      goTo(activeIndex + (delta > 0 ? 1 : -1));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [activeIndex, goTo]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const swipeThreshold = 42;
    const velocityThreshold = 260;
    if (info.offset.x < -swipeThreshold || info.velocity.x < -velocityThreshold) {
      goTo(activeIndex + 1);
    } else if (info.offset.x > swipeThreshold || info.velocity.x > velocityThreshold) {
      goTo(activeIndex - 1);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goTo(activeIndex + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goTo(activeIndex - 1);
    }
  };

  const spacing = isMobile ? Math.round(cardSpacingPx * 0.78) : cardSpacingPx;
  const maxAngle = isMobile ? curveAngleDeg * 0.45 : curveAngleDeg;

  return (
    <div
      className={`w-full select-none ${className}`}
      role="region"
      aria-roledescription="carousel"
      aria-label="Carrusel 3D interactivo"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      {/* 3D Perspective Stage */}
      <motion.div
        ref={stageRef}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.14}
        onDragEnd={handleDragEnd}
        style={{
          perspective: prefersReduced ? "none" : `${perspectivePx}px`,
          touchAction: "pan-y",
        }}
        className="relative h-[380px] sm:h-[430px] w-full overflow-hidden flex items-center justify-center cursor-grab active:cursor-grabbing"
      >
        {items.map((item, idx) => {
          const offset = idx - activeIndex;
          const abs = Math.abs(offset);
          const isActive = offset === 0;
          const isHovered = hoveredIndex === idx;

          // Hide cards far outside viewport for crisp 60fps performance
          if (abs > 3) return null;

          const x = offset * spacing;
          const rotateY = prefersReduced
            ? 0
            : Math.max(-54, Math.min(54, offset * -maxAngle));
          const z = prefersReduced
            ? 0
            : (isActive ? 42 : -abs * 86) + (isHovered ? 22 : 0);
          const y = prefersReduced ? 0 : abs * abs * 7 - (isHovered ? 6 : 0);
          const scale =
            (isActive ? 1.03 : Math.max(0.76, 1 - abs * 0.1)) +
            (isHovered && !prefersReduced ? 0.03 : 0);
          const opacity = isActive
            ? 1
            : Math.max(0.28, 1 - abs * 0.28) + (isHovered ? 0.14 : 0);

          return (
            <motion.article
              key={item.id}
              onClick={() => !isActive && goTo(idx)}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex((cur) => (cur === idx ? null : cur))}
              animate={{
                x,
                y,
                z,
                rotateY,
                scale,
                opacity: Math.min(1, opacity),
              }}
              transition={
                prefersReduced ? { duration: 0.16 } : MOTION_SPRING.carousel
              }
              style={{
                zIndex: 20 - abs + (isHovered ? 2 : 0),
                transformStyle: "preserve-3d",
              }}
              aria-current={isActive ? "true" : undefined}
              className={`absolute w-[250px] sm:w-[296px] h-[330px] sm:h-[372px] rounded-2xl border overflow-hidden flex flex-col justify-between p-5 backdrop-blur-sm will-change-transform transition-colors ${
                isActive
                  ? "border-current/35 bg-current/[0.06] shadow-2xl"
                  : "border-current/15 bg-current/[0.025] cursor-pointer"
              }`}
            >
              <div className="flex-1 min-h-0 rounded-xl overflow-hidden border border-current/10">
                {item.content}
              </div>

              <div className="pt-4 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold tracking-tight truncate">
                    {item.title}
                  </h3>
                  {item.tag && (
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full border border-current/20 opacity-75 shrink-0">
                      {item.tag}
                    </span>
                  )}
                </div>
                {item.subtitle && (
                  <p className="text-xs opacity-65 truncate">{item.subtitle}</p>
                )}
              </div>
            </motion.article>
          );
        })}
      </motion.div>

      {/* Controls & Progress Dots */}
      <div className="mt-4 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => goTo(activeIndex - 1)}
          disabled={activeIndex === 0}
          aria-label="Tarjeta anterior"
          className="px-3.5 py-1.5 rounded-full border border-current/20 text-xs font-mono uppercase tracking-widest disabled:opacity-30 hover:border-current/45 transition-opacity cursor-pointer"
        >
          ←
        </button>

        <div className="flex items-center gap-1.5" role="tablist" aria-label="Posición del carrusel">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={idx === activeIndex}
              aria-label={`Ir a ${item.title}`}
              onClick={() => goTo(idx)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === activeIndex
                  ? "w-7 bg-current opacity-90"
                  : "w-1.5 bg-current opacity-25 hover:opacity-50"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => goTo(activeIndex + 1)}
          disabled={activeIndex === items.length - 1}
          aria-label="Siguiente tarjeta"
          className="px-3.5 py-1.5 rounded-full border border-current/20 text-xs font-mono uppercase tracking-widest disabled:opacity-30 hover:border-current/45 transition-opacity cursor-pointer"
        >
          →
        </button>
      </div>
    </div>
  );
}
