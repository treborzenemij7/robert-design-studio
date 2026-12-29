"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_LIMITS,
  MOTION_SPRING,
} from "./motion-config";

export type KineticTextVariant =
  | "directionalBlur"
  | "lineStagger"
  | "springSlide"
  | "jitter"
  | "offsetBadge";

export interface KineticTextProps {
  text: string;
  variant?: KineticTextVariant;
  /** Direction for directionalBlur & springSlide. Default: "up". */
  direction?: "up" | "down" | "left" | "right";
  /** Optional badge label used by the `offsetBadge` variant. */
  badge?: string;
  /** Semantic element tag. Default: "h2". */
  as?: "h1" | "h2" | "h3" | "p" | "div" | "span";
  /** Explicitly disable CSS filter:blur() animation for strict 60fps budgets. */
  allowBlur?: boolean;
  /** Character ceiling above which filter:blur() auto-disables. Default: 48. */
  maxBlurChars?: number;
  /** Trigger animation on viewport entry (`true`) or immediately on mount (`false`). */
  inView?: boolean;
  /** Increment to force replay in demos / QA. */
  replayKey?: number | string;
  className?: string;
}

function getDirectionalOffset(direction: KineticTextProps["direction"]) {
  switch (direction) {
    case "down":
      return { x: 0, y: -26 };
    case "left":
      return { x: 32, y: 0 };
    case "right":
      return { x: -32, y: 0 };
    case "up":
    default:
      return { x: 0, y: 26 };
  }
}

/**
 * Module 4: KineticText (ref. Animata, 00:19-00:22)
 * Five kinetic typography engines (`directionalBlur`, `lineStagger`, `springSlide`,
 * `jitter`, `offsetBadge`) with automatic blur-FPS guard and prefers-reduced-motion fallback.
 */
export function KineticText({
  text,
  variant = "lineStagger",
  direction = "up",
  badge,
  as: Tag = "h2",
  allowBlur = true,
  maxBlurChars = MOTION_LIMITS.maxBlurChars,
  inView = true,
  replayKey = 0,
  className = "",
}: KineticTextProps) {
  const prefersReduced = useReducedMotion();

  const lines = useMemo(() => {
    const raw = text.split("\n").filter((l) => l.length > 0);
    return raw.length > 0 ? raw : [text];
  }, [text]);

  const words = useMemo(() => text.split(/\s+/).filter(Boolean), [text]);
  const chars = useMemo(() => Array.from(text), [text]);

  // Protect 60fps: skip expensive filter:blur() on long text blocks
  const useBlurFilter =
    allowBlur && !prefersReduced && text.length <= maxBlurChars;

  if (prefersReduced) {
    return (
      <Tag className={className}>
        {variant === "offsetBadge" && badge && (
          <span className="inline-block align-middle mr-3 px-2.5 py-0.5 text-[0.36em] font-mono uppercase tracking-[0.18em] rounded-full border border-current/25">
            {badge}
          </span>
        )}
        {text}
      </Tag>
    );
  }

  const triggerProps = inView
    ? {
        initial: "hidden" as const,
        whileInView: "visible" as const,
        viewport: { once: true, amount: 0.35 },
      }
    : {
        initial: "hidden" as const,
        animate: "visible" as const,
      };

  const offset = getDirectionalOffset(direction);

  if (variant === "directionalBlur") {
    return (
      <Tag className={className}>
        <motion.span
          key={`db-${replayKey}`}
          {...triggerProps}
          variants={{
            hidden: {},
            visible: {
              transition: { staggerChildren: 0.045 },
            },
          }}
          className="inline-flex flex-wrap gap-x-[0.28em]"
        >
          {words.map((word, idx) => (
            <motion.span
              key={`${word}-${idx}`}
              variants={{
                hidden: {
                  opacity: 0,
                  x: offset.x,
                  y: offset.y,
                  ...(useBlurFilter ? { filter: "blur(8px)" } : {}),
                },
                visible: {
                  opacity: 1,
                  x: 0,
                  y: 0,
                  ...(useBlurFilter ? { filter: "blur(0px)" } : {}),
                  transition: {
                    duration: MOTION_DURATION.base,
                    ease: MOTION_EASE.expoOut,
                  },
                },
              }}
              className="inline-block will-change-transform"
            >
              {word}
            </motion.span>
          ))}
        </motion.span>
      </Tag>
    );
  }

  if (variant === "lineStagger") {
    return (
      <Tag className={className}>
        <motion.span
          key={`ls-${replayKey}`}
          {...triggerProps}
          variants={{
            hidden: {},
            visible: {
              transition: { staggerChildren: MOTION_DURATION.staggerLine },
            },
          }}
          className="block"
        >
          {lines.map((line, idx) => (
            <span key={idx} className="block overflow-hidden py-[0.04em]">
              <motion.span
                variants={{
                  hidden: { y: "108%", opacity: 0.01 },
                  visible: {
                    y: "0%",
                    opacity: 1,
                    transition: {
                      duration: 0.58,
                      ease: MOTION_EASE.expoOut,
                    },
                  },
                }}
                className="block will-change-transform"
              >
                {line}
              </motion.span>
            </span>
          ))}
        </motion.span>
      </Tag>
    );
  }

  if (variant === "springSlide") {
    return (
      <Tag className={className}>
        <motion.span
          key={`ss-${replayKey}`}
          {...triggerProps}
          variants={{
            hidden: {},
            visible: {
              transition: { staggerChildren: 0.04 },
            },
          }}
          className="inline-flex flex-wrap gap-x-[0.28em]"
        >
          {words.map((word, idx) => (
            <motion.span
              key={`${word}-${idx}`}
              variants={{
                hidden: {
                  opacity: 0,
                  x: offset.x === 0 ? -28 : offset.x,
                  skewX: -6,
                },
                visible: {
                  opacity: 1,
                  x: 0,
                  skewX: 0,
                  transition: MOTION_SPRING.weighted,
                },
              }}
              className="inline-block will-change-transform"
            >
              {word}
            </motion.span>
          ))}
        </motion.span>
      </Tag>
    );
  }

  if (variant === "jitter") {
    return (
      <Tag className={className}>
        <motion.span
          key={`jt-${replayKey}`}
          {...triggerProps}
          variants={{
            hidden: {},
            visible: {
              transition: { staggerChildren: MOTION_DURATION.staggerChar },
            },
          }}
          className="inline-flex flex-wrap"
        >
          {chars.map((ch, idx) => {
            const dir = idx % 2 === 0 ? 1 : -1;
            return (
              <motion.span
                key={idx}
                variants={{
                  hidden: { opacity: 0, y: dir * 10, rotate: dir * 4 },
                  visible: {
                    opacity: 1,
                    y: [dir * 10, -dir * 3, dir * 1.5, 0],
                    rotate: [dir * 4, -dir * 2, 0],
                    transition: {
                      duration: 0.44,
                      ease: MOTION_EASE.expoOut,
                    },
                  },
                }}
                whileHover={{
                  y: dir * -3,
                  rotate: dir * 2.5,
                  transition: MOTION_SPRING.snappy,
                }}
                className="inline-block whitespace-pre will-change-transform"
              >
                {ch}
              </motion.span>
            );
          })}
        </motion.span>
      </Tag>
    );
  }

  // Variant: offsetBadge
  return (
    <Tag className={className}>
      <motion.span
        key={`ob-${replayKey}`}
        {...triggerProps}
        variants={{
          hidden: {},
          visible: { transition: { staggerChildren: 0.08 } },
        }}
        className="inline-flex flex-wrap items-center gap-x-3 gap-y-2"
      >
        {badge && (
          <motion.span
            variants={{
              hidden: { opacity: 0, y: -14, scale: 0.86, rotate: -4 },
              visible: {
                opacity: 1,
                y: -4,
                scale: 1,
                rotate: -1.5,
                transition: MOTION_SPRING.snappy,
              },
            }}
            whileHover={{ y: -6, rotate: 0, scale: 1.04 }}
            className="inline-flex items-center px-3 py-1 text-[0.34em] leading-none font-mono uppercase tracking-[0.2em] rounded-full border border-current/25 bg-current/[0.06] will-change-transform"
          >
            {badge}
          </motion.span>
        )}
        <span className="overflow-hidden inline-block">
          <motion.span
            variants={{
              hidden: { y: "100%", opacity: 0 },
              visible: {
                y: "0%",
                opacity: 1,
                transition: { duration: 0.54, ease: MOTION_EASE.expoOut },
              },
            }}
            className="inline-block will-change-transform"
          >
            {text}
          </motion.span>
        </span>
      </motion.span>
    </Tag>
  );
}
