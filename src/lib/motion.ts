/** Motion tokens (mirrors the main site's DESIGN.md §7.2). */
export const EASE = {
  outExpo: "expo.out",
  inOut: "power2.inOut",
} as const;

export const DURATION = {
  fast: 0.2,
  base: 0.4,
  slow: 0.8,
} as const;

export const STAGGER = 0.06;

/** The same curves as CSS, for the Web Animations API (globals.css --ease-*). */
export const CSS_EASE = {
  outExpo: "cubic-bezier(0.16, 1, 0.3, 1)",
  standard: "cubic-bezier(0.4, 0, 0.2, 1)",
} as const;
