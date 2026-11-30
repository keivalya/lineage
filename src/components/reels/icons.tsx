/** Line glyphs for the reels feed, drawn like ReelIcon: 24-unit grid, 1.6 stroke, currentColor. */

const line = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

/** Thumb up, or down when `down`; filled when the vote is on, so the state never rests on colour. */
export function ThumbIcon({ down = false, on = false, size = 22 }: { down?: boolean; on?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" style={down ? { transform: 'rotate(180deg)' } : undefined}>
      <g {...line} fill={on ? 'currentColor' : 'none'}>
        <path d="M7.5 10.5v9.5H4.6a1.1 1.1 0 0 1-1.1-1.1v-7.3a1.1 1.1 0 0 1 1.1-1.1h2.9Z" />
        <path d="M7.5 10.5 11.2 3.6a1.9 1.9 0 0 1 3.5 1.3l-.9 4.4h4.9a2 2 0 0 1 2 2.4l-1.3 6.7a2 2 0 0 1-2 1.6H7.5" />
      </g>
    </svg>
  )
}

/** Speaker with waves, or with a cross when muted. */
export function SoundIcon({ muted, size = 20 }: { muted: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <g {...line}>
        <path d="M4.5 9.2h3.1l4.6-3.8v13.2l-4.6-3.8H4.5a1 1 0 0 1-1-1V10.2a1 1 0 0 1 1-1Z" />
        {muted ? (
          <path d="m16 9.5 5 5m0-5-5 5" />
        ) : (
          <>
            <path d="M15.6 9.2a3.9 3.9 0 0 1 0 5.6" />
            <path d="M18.2 6.6a7.6 7.6 0 0 1 0 10.8" />
          </>
        )}
      </g>
    </svg>
  )
}

/** A large rounded play triangle, shown while a reel is paused. */
export function PlayGlyph({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M8.6 6.3v11.4c0 .7.8 1.1 1.4.7l8.4-5.7c.5-.4.5-1.1 0-1.4L10 5.6c-.6-.4-1.4 0-1.4.7Z" fill="currentColor" />
    </svg>
  )
}

export function ChevronIcon({ up = false, size = 20 }: { up?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path {...line} d={up ? 'm6.5 14.5 5.5-5.5 5.5 5.5' : 'm6.5 9.5 5.5 5.5 5.5-5.5'} />
    </svg>
  )
}
