"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_SPRING,
} from "./motion-config";

export interface MegaMenuCardItem {
  id: string;
  title: string;
  subtitle?: string;
  href: string;
  badge?: string;
  media?: ReactNode;
}

export interface MegaMenuEditorialItem {
  id: string;
  title: string;
  description?: string;
  href: string;
  /** Preview visual shown on hover/focus in the editorial right column. */
  preview: ReactNode;
}

export type MegaMenuSection =
  | {
      id: string;
      label: string;
      layout: "cards";
      items: MegaMenuCardItem[];
    }
  | {
      id: string;
      label: string;
      layout: "editorial";
      items: MegaMenuEditorialItem[];
    };

export interface AnimatedMegaMenuProps {
  brand: ReactNode;
  sections: MegaMenuSection[];
  /** Optional trailing CTA / action slot in the navbar. */
  trailing?: ReactNode;
  /** Optional click interceptor (useful to wire RouteTransitionOverlay). */
  onNavigate?: (href: string) => void;
  className?: string;
}

/**
 * Module 2: AnimatedMegaMenu (ref. NavBar Gallery, 00:07-00:12)
 * Interpolates dropdown height & directional content via ResizeObserver + layoutId + AnimatePresence.
 * Supports case-study card grids and editorial hover-preview layouts.
 */
export function AnimatedMegaMenu({
  brand,
  sections,
  trailing,
  onNavigate,
  className = "",
}: AnimatedMegaMenuProps) {
  const prefersReduced = useReducedMotion();
  const scopeId = useId();

  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [hoveredEditorialId, setHoveredEditorialId] = useState<string | null>(
    null
  );
  const [panelHeight, setPanelHeight] = useState<number>(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeSection = activeIndex !== null ? sections[activeIndex] : null;
  const direction =
    activeIndex !== null && prevIndex !== null
      ? activeIndex >= prevIndex
        ? 1
        : -1
      : 0;

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openSection = useCallback((idx: number) => {
    clearCloseTimer();
    setActiveIndex((cur) => {
      if (cur !== idx) setPrevIndex(cur);
      return idx;
    });
    const sec = sections[idx];
    if (sec?.layout === "editorial" && sec.items[0]) {
      setHoveredEditorialId(sec.items[0].id);
    }
  }, [sections]);

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setActiveIndex(null);
      setPrevIndex(null);
    }, 140);
  }, []);

  // Measure active panel height smoothly with ResizeObserver
  useEffect(() => {
    const el = contentRef.current;
    if (!el || activeIndex === null) return;
    const update = () => setPanelHeight(el.scrollHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [activeIndex, hoveredEditorialId]);

  // Escape & outside pointer close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveIndex(null);
        setMobileOpen(false);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActiveIndex(null);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      clearCloseTimer();
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  const handleLinkClick = (e: React.MouseEvent, href: string) => {
    setActiveIndex(null);
    setMobileOpen(false);
    if (onNavigate) {
      e.preventDefault();
      onNavigate(href);
    }
  };

  const activeEditorialItem =
    activeSection?.layout === "editorial"
      ? activeSection.items.find((i) => i.id === hoveredEditorialId) ??
        activeSection.items[0]
      : null;

  return (
    <nav
      ref={navRef}
      aria-label="Navegación principal"
      onMouseLeave={scheduleClose}
      className={`relative z-50 w-full border-b border-current/12 backdrop-blur-md ${className}`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="shrink-0">{brand}</div>

        {/* Desktop Triggers */}
        <div className="hidden md:flex items-center gap-1" role="menubar">
          {sections.map((section, idx) => {
            const isOpen = activeIndex === idx;
            return (
              <button
                key={section.id}
                type="button"
                role="menuitem"
                aria-expanded={isOpen}
                aria-haspopup="true"
                onMouseEnter={() => openSection(idx)}
                onFocus={() => openSection(idx)}
                onClick={() => (isOpen ? setActiveIndex(null) : openSection(idx))}
                className="relative px-4 py-2 text-sm font-medium rounded-full cursor-pointer transition-opacity hover:opacity-100 opacity-85"
              >
                {isOpen && (
                  <motion.span
                    layoutId={`mega-pill-${scopeId}`}
                    transition={
                      prefersReduced ? { duration: 0 } : MOTION_SPRING.snappy
                    }
                    className="absolute inset-0 rounded-full bg-current/10 border border-current/15 -z-10"
                  />
                )}
                <span className="inline-flex items-center gap-1.5">
                  {section.label}
                  <motion.svg
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { duration: MOTION_DURATION.fast, ease: MOTION_EASE.editorial }
                    }
                    className="w-3.5 h-3.5 opacity-70"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path d="M6 9l6 6 6-6" />
                  </motion.svg>
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          {trailing && <div className="hidden md:block">{trailing}</div>}
          <button
            type="button"
            aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden px-3 py-1.5 text-xs font-mono uppercase tracking-widest rounded-full border border-current/20"
          >
            {mobileOpen ? "Cerrar" : "Menú"}
          </button>
        </div>
      </div>

      {/* Desktop Interpolated Mega-Menu Panel */}
      <AnimatePresence>
        {activeSection && (
          <motion.div
            key="mega-shell"
            initial={
              prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }
            }
            animate={
              prefersReduced
                ? { opacity: 1, height: panelHeight || "auto" }
                : { opacity: 1, y: 0, scale: 1, height: panelHeight || "auto" }
            }
            exit={
              prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.99 }
            }
            transition={
              prefersReduced
                ? { duration: 0.12 }
                : {
                    height: MOTION_SPRING.weighted,
                    opacity: { duration: MOTION_DURATION.fast },
                    y: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.editorial },
                  }
            }
            onMouseEnter={clearCloseTimer}
            style={{ backgroundColor: "var(--mega-bg, Canvas)" }}
            className="hidden md:block absolute left-0 right-0 top-full overflow-hidden border-b border-current/15 shadow-2xl"
          >
            <div ref={contentRef} className="max-w-6xl mx-auto px-6 py-7">
              <AnimatePresence mode="popLayout" initial={false} custom={direction}>
                <motion.div
                  key={activeSection.id}
                  custom={direction}
                  initial={
                    prefersReduced
                      ? { opacity: 0 }
                      : { opacity: 0, x: direction * 28 }
                  }
                  animate={{ opacity: 1, x: 0 }}
                  exit={
                    prefersReduced
                      ? { opacity: 0 }
                      : { opacity: 0, x: direction * -28 }
                  }
                  transition={
                    prefersReduced
                      ? { duration: 0.1 }
                      : { duration: 0.28, ease: MOTION_EASE.editorial }
                  }
                >
                  {activeSection.layout === "cards" ? (
                    <div className="grid grid-cols-3 gap-4">
                      {activeSection.items.map((item, i) => (
                        <motion.a
                          key={item.id}
                          href={item.href}
                          onClick={(e) => handleLinkClick(e, item.href)}
                          initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={
                            prefersReduced
                              ? { duration: 0 }
                              : {
                                  delay: i * 0.04,
                                  duration: 0.3,
                                  ease: MOTION_EASE.expoOut,
                                }
                          }
                          whileHover={prefersReduced ? undefined : { y: -3 }}
                          className="group rounded-xl border border-current/12 bg-current/[0.03] hover:border-current/30 p-4 flex flex-col gap-3 transition-colors"
                        >
                          {item.media && (
                            <div className="aspect-[16/10] w-full rounded-lg overflow-hidden border border-current/10">
                              {item.media}
                            </div>
                          )}
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-sm">
                              {item.title}
                            </span>
                            {item.badge && (
                              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full border border-current/20 opacity-75">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          {item.subtitle && (
                            <p className="text-xs opacity-70 leading-relaxed">
                              {item.subtitle}
                            </p>
                          )}
                        </motion.a>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-12 gap-8 items-stretch">
                      <ul className="col-span-5 space-y-1">
                        {activeSection.items.map((item) => {
                          const isCurrent = activeEditorialItem?.id === item.id;
                          return (
                            <li key={item.id}>
                              <a
                                href={item.href}
                                onMouseEnter={() => setHoveredEditorialId(item.id)}
                                onFocus={() => setHoveredEditorialId(item.id)}
                                onClick={(e) => handleLinkClick(e, item.href)}
                                className="relative block px-4 py-3 rounded-xl transition-opacity"
                              >
                                {isCurrent && (
                                  <motion.span
                                    layoutId={`editorial-hl-${scopeId}`}
                                    transition={
                                      prefersReduced
                                        ? { duration: 0 }
                                        : MOTION_SPRING.snappy
                                    }
                                    className="absolute inset-0 rounded-xl bg-current/[0.06] border border-current/15 -z-10"
                                  />
                                )}
                                <div className="text-sm font-medium">
                                  {item.title}
                                </div>
                                {item.description && (
                                  <div className="text-xs opacity-65 mt-0.5">
                                    {item.description}
                                  </div>
                                )}
                              </a>
                            </li>
                          );
                        })}
                      </ul>

                      <div className="col-span-7 relative rounded-2xl border border-current/12 overflow-hidden min-h-[220px]">
                        <AnimatePresence mode="wait">
                          {activeEditorialItem && (
                            <motion.div
                              key={activeEditorialItem.id}
                              initial={
                                prefersReduced
                                  ? { opacity: 0 }
                                  : {
                                      opacity: 0,
                                      scale: 1.04,
                                      clipPath: "inset(6% 0% 0% 0%)",
                                    }
                              }
                              animate={{
                                opacity: 1,
                                scale: 1,
                                clipPath: "inset(0% 0% 0% 0%)",
                              }}
                              exit={
                                prefersReduced
                                  ? { opacity: 0 }
                                  : { opacity: 0, scale: 0.98 }
                              }
                              transition={
                                prefersReduced
                                  ? { duration: 0.1 }
                                  : { duration: 0.34, ease: MOTION_EASE.expoOut }
                              }
                              className="w-full h-full"
                            >
                              {activeEditorialItem.preview}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Drawer Fallback */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={
              prefersReduced
                ? { duration: 0 }
                : { duration: 0.28, ease: MOTION_EASE.editorial }
            }
            style={{ backgroundColor: "var(--mega-bg, Canvas)" }}
            className="md:hidden overflow-hidden border-t border-current/12 px-4 py-4 space-y-5"
          >
            {sections.map((sec) => (
              <div key={sec.id} className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-widest opacity-60">
                  {sec.label}
                </div>
                <div className="grid gap-1.5">
                  {sec.items.map((item) => (
                    <a
                      key={item.id}
                      href={item.href}
                      onClick={(e) => handleLinkClick(e, item.href)}
                      className="block px-3 py-2 rounded-lg border border-current/10 text-sm"
                    >
                      {item.title}
                    </a>
                  ))}
                </div>
              </div>
            ))}
            {trailing && <div className="pt-2">{trailing}</div>}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
