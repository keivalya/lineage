import type { ActionFamily } from '@/lib/derive'

/** Action-family mark: solid for the main value, donut for the rarer variant in the family. */
export function Swatch({ color, size = 10 }: { color: { family: ActionFamily; variant: 'solid' | 'donut' } | null; size?: number }) {
  const r = size / 2 - 1
  if (!color) {
    return (
      <svg width={size} height={size} aria-hidden="true" style={{ verticalAlign: 'baseline' }}>
        <circle cx={size / 2} cy={size / 2} r={r} style={{ fill: 'var(--wash)', stroke: 'var(--hatch)' }} />
      </svg>
    )
  }
  const fill = `var(--rep-${color.family})`
  const stroke = `var(--rep-${color.family}-stroke)`
  return (
    <svg width={size} height={size} aria-hidden="true" style={{ verticalAlign: 'baseline' }}>
      {color.variant === 'solid' ? (
        <circle cx={size / 2} cy={size / 2} r={r} style={{ fill, stroke }} />
      ) : (
        <circle cx={size / 2} cy={size / 2} r={r - 1} style={{ fill: 'none', stroke: fill, strokeWidth: 2.5 }} />
      )}
    </svg>
  )
}
