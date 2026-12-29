/**
 * Centralized motion physics, timing curves, clip-path geometry & mobile budgets.
 * Strictly motion-only: defines ZERO colors or visual palette tokens.
 */

export const MOTION_EASE = {
  /** Expo-out for sculptural entrances & focal reveals */
  expoOut: [0.16, 1, 0.3, 1] as const,
  /** Sharp symmetric S-curve for route curtains & mask splits */
  curtain: [0.76, 0, 0.24, 1] as const,
  /** Smooth editorial deceleration for mega-menu & layout shifts */
  editorial: [0.22, 1, 0.36, 1] as const,
  /** Fast responsive exit */
  quickOut: [0.4, 0, 0.2, 1] as const,
};

export const MOTION_SPRING = {
  /** Snappy UI indicator (mega-menu layoutId pill, active tabs) */
  snappy: { type: "spring" as const, stiffness: 420, damping: 34, mass: 0.7 },
  /** Weighted kinetic typography & card focus */
  weighted: { type: "spring" as const, stiffness: 260, damping: 28, mass: 0.9 },
  /** Silky scroll-linked smoothing (useSpring over useScroll) */
  scrollSmooth: { stiffness: 140, damping: 26, mass: 0.25 },
  /** Carousel 3D momentum settle */
  carousel: { type: "spring" as const, stiffness: 220, damping: 26, mass: 0.85 },
};

export const MOTION_DURATION = {
  fast: 0.22,
  base: 0.42,
  slow: 0.72,
  routeCover: 0.52,
  routeReveal: 0.58,
  staggerLine: 0.065,
  staggerChar: 0.022,
};

export const MOTION_LIMITS = {
  /** Above this character count, KineticText disables filter: blur() to protect 60fps */
  maxBlurChars: 48,
  /** Max particle count in RouteTransitionOverlay("particles") */
  particlesDesktop: 120,
  particlesMobile: 56,
  /** Mobile breakpoint for simplified 3D perspective / scroll distance */
  mobileMaxWidthPx: 768,
};

/** Helper to compute a circular focal clip-path string. */
export function circleClipPath(radiusPct: number, cxPct = 50, cyPct = 50): string {
  const r = Math.max(0, Math.min(160, radiusPct));
  return `circle(${r.toFixed(2)}% at ${cxPct}% ${cyPct}%)`;
}
