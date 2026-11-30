/** Frame geometry in pixels; mirrors reels/lineage_reels/design/layout.py (safe areas are conservative social-export defaults). */
export const W = 1080
export const H = 1920
export const FPS = 30
export const SAFE = { left: 120, right: W - 120, top: 192, bottom: H - 384 }
export const HEADER = { top: SAFE.top, bottom: SAFE.top + 150 }
export const CAPTION = { top: SAFE.bottom - 190, bottom: SAFE.bottom }
export const STAGE = { top: HEADER.bottom + 24, bottom: CAPTION.top - 24 }
/** Manim-style world units: 120 px per unit, origin at frame centre, y up. */
export const UNIT = 120
export const toPx = (x: number, y: number): [number, number] => [W / 2 + x * UNIT, H / 2 - y * UNIT]
