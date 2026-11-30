/**
 * Reel mark: a rounded square around a rounded play triangle, drawn as a hairline outline in the
 * surrounding text colour (no fill, no colour of its own). Decorative by itself; the link that
 * wraps it carries the accessible name.
 */
export function ReelIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <rect x="3" y="3" width="18" height="18" rx="5.5" />
      <path d="M10.1 8.7v6.6c0 .55.6.88 1.06.6l5.25-3.3c.44-.28.44-.92 0-1.2l-5.25-3.3a.7.7 0 0 0-1.06.6Z" />
    </svg>
  )
}
