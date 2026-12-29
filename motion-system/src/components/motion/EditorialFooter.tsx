"use client";

import { useRef, type ReactNode } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { MOTION_EASE } from "./motion-config";

export type EditorialFooterVariant = "monumentalMask" | "atmosphericCta";

export interface FooterColumn {
  heading: string;
  links: Array<{ label: string; href: string }>;
}

export interface EditorialFooterProps {
  variant?: EditorialFooterVariant;
  /** Giant display wordmark for `monumentalMask`. */
  wordmark?: string;
  /** CSS background-image value (url(...) or gradient) masked inside the giant wordmark. */
  maskTexture?: string;
  /** Navigation link columns. */
  columns?: FooterColumn[];
  /** CTA headline & slot for `atmosphericCta`. */
  ctaTitle?: ReactNode;
  ctaSubtitle?: ReactNode;
  ctaSlot?: ReactNode;
  /** Legal / copyright bar content. */
  bottomNote?: ReactNode;
  onNavigate?: (href: string) => void;
  className?: string;
}

// Neutral architectural diagonal-grain SVG texture (no brand color imposed)
const DEFAULT_MASK_TEXTURE =
  "repeating-linear-gradient(125deg, currentColor 0px, currentColor 2px, transparent 2px, transparent 10px), radial-gradient(circle at 30% 40%, currentColor 0%, transparent 72%)";

/**
 * Module 5: EditorialFooter (ref. 21ST, 00:23-00:29)
 * Two editorial footer architectures:
 *  - `monumentalMask`: giant display wordmark with scroll-parallax masked texture
 *  - `atmosphericCta`: multi-depth layered scroll planes + centered CTA/form slot
 */
export function EditorialFooter({
  variant = "monumentalMask",
  wordmark = "STUDIO",
  maskTexture = DEFAULT_MASK_TEXTURE,
  columns = [],
  ctaTitle,
  ctaSubtitle,
  ctaSlot,
  bottomNote,
  onNavigate,
  className = "",
}: EditorialFooterProps) {
  const footerRef = useRef<HTMLElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: footerRef,
    offset: ["start end", "end end"],
  });

  // Parallax geometry for monumentalMask
  const wordmarkY = useTransform(scrollYProgress, [0, 1], [68, 0]);
  const wordmarkScale = useTransform(scrollYProgress, [0, 1], [0.94, 1]);
  const maskPosY = useTransform(scrollYProgress, [0, 1], ["15%", "78%"]);

  // Multi-depth horizon layers for atmosphericCta
  const depthFarY = useTransform(scrollYProgress, [0, 1], [-48, 0]);
  const depthMidY = useTransform(scrollYProgress, [0, 1], [36, -12]);
  const depthNearY = useTransform(scrollYProgress, [0, 1], [72, 0]);
  const depthOpacity = useTransform(scrollYProgress, [0, 0.7], [0.25, 1]);

  const handleLink = (e: React.MouseEvent, href: string) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(href);
    }
  };

  if (variant === "atmosphericCta") {
    return (
      <footer
        ref={footerRef}
        className={`relative overflow-hidden border-t border-current/15 ${className}`}
      >
        {/* Multi-depth atmospheric geometric planes (pure currentColor alpha — theme neutral) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden"
        >
          <motion.div
            style={prefersReduced ? undefined : { y: depthFarY }}
            className="absolute -top-24 left-1/2 -translate-x-1/2 w-[140%] h-72 rounded-[100%] border border-current/10 bg-current/[0.03] will-change-transform"
          />
          <motion.div
            style={prefersReduced ? undefined : { y: depthMidY }}
            className="absolute top-12 left-1/2 -translate-x-1/2 w-[115%] h-80 rounded-[100%] border border-current/12 bg-current/[0.04] will-change-transform"
          />
          <motion.div
            style={prefersReduced ? undefined : { y: depthNearY }}
            className="absolute -bottom-28 left-1/2 -translate-x-1/2 w-[92%] h-72 rounded-[100%] border border-current/15 bg-current/[0.05] will-change-transform"
          />
        </div>

        <motion.div
          style={prefersReduced ? undefined : { opacity: depthOpacity }}
          className="relative z-10 max-w-5xl mx-auto px-6 py-20 sm:py-28 text-center space-y-6"
        >
          {ctaTitle && (
            <div className="text-3xl sm:text-5xl md:text-6xl font-semibold tracking-tight leading-[1.02]">
              {ctaTitle}
            </div>
          )}
          {ctaSubtitle && (
            <div className="text-sm sm:text-base opacity-75 max-w-xl mx-auto">
              {ctaSubtitle}
            </div>
          )}
          {ctaSlot && <div className="pt-2">{ctaSlot}</div>}
        </motion.div>

        {(columns.length > 0 || bottomNote) && (
          <div className="relative z-10 max-w-6xl mx-auto px-6 pb-10 pt-8 border-t border-current/12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs opacity-75">
            <div>{bottomNote}</div>
            {columns.length > 0 && (
              <div className="flex flex-wrap gap-5">
                {columns.flatMap((c) => c.links).map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => handleLink(e, link.href)}
                    className="hover:opacity-100 opacity-80 transition-opacity"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </footer>
    );
  }

  // Variant: monumentalMask
  return (
    <footer
      ref={footerRef}
      className={`relative overflow-hidden border-t border-current/15 pt-16 pb-8 ${className}`}
    >
      <div className="max-w-6xl mx-auto px-6">
        {columns.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-8 pb-12 border-b border-current/12">
            {columns.map((col) => (
              <div key={col.heading} className="space-y-3">
                <h3 className="text-[11px] font-mono uppercase tracking-[0.2em] opacity-60">
                  {col.heading}
                </h3>
                <ul className="space-y-2 text-sm">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        onClick={(e) => handleLink(e, link.href)}
                        className="opacity-80 hover:opacity-100 transition-opacity"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {/* Giant masked wordmark with scroll-driven internal texture parallax */}
        <div className="py-8 sm:py-12 overflow-hidden select-none">
          <motion.div
            style={
              prefersReduced
                ? undefined
                : {
                    y: wordmarkY,
                    scale: wordmarkScale,
                  }
            }
            initial={prefersReduced ? false : { opacity: 0.35 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: MOTION_EASE.expoOut }}
            className="will-change-transform"
          >
            <motion.span
              style={{
                backgroundImage: maskTexture,
                backgroundSize: "140% 180%",
                backgroundPositionX: "50%",
                backgroundPositionY: prefersReduced ? "50%" : maskPosY,
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
                WebkitTextStroke: "1px color-mix(in srgb, currentColor 35%, transparent)",
              }}
              className="block w-full text-center font-bold uppercase tracking-[-0.055em] leading-[0.84] text-[clamp(3.6rem,16vw,15rem)]"
            >
              {wordmark}
            </motion.span>
          </motion.div>
        </div>

        {bottomNote && (
          <div className="pt-6 border-t border-current/12 flex flex-wrap items-center justify-between gap-4 text-xs font-mono opacity-65">
            {bottomNote}
          </div>
        )}
      </div>
    </footer>
  );
}
