/** Display formatting. The only place numbers become strings. */
import type { Fact } from '@/schema'
import { formatCount } from './diff'

export { formatCount }

const QUALIFIER: Record<string, string> = { about: '≈', 'at-least': '≥', 'at-most': '≤', exact: '' }

/** "≈3.3B", "300M ◦" (derived). Undefined when the fact has no value. */
export function formatParams(f: Fact<number> | undefined): string | undefined {
  if (!f || f.value === undefined) return undefined
  const q = f.qualifier ? QUALIFIER[f.qualifier] : ''
  return `${q}${formatCount(f.value)}${f.status === 'derived' ? ' ◦' : ''}`
}

export function formatNumber(f: Fact<number> | undefined, unit = ''): string | undefined {
  if (!f || f.value === undefined) return undefined
  const q = f.qualifier ? QUALIFIER[f.qualifier] : ''
  const v = Number.isInteger(f.value) ? f.value.toLocaleString('en-US') : Number(f.value.toPrecision(3)).toString()
  return `${q}${v}${unit ? ` ${unit}` : ''}${f.status === 'derived' ? ' ◦' : ''}`
}

export function formatSeconds(s: number): string {
  return s < 1 ? `${Math.round(s * 1000)} ms` : `${Number(s.toPrecision(3))} s`
}

/** "2025-04-22" → "22 Apr 2025"; month precision → "Apr 2025". */
export function formatDate(iso: string | undefined): string | undefined {
  if (!iso) return undefined
  const [y, m, d] = iso.split('-')
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m) - 1]
  return d ? `${Number(d)} ${month} ${y}` : `${month} ${y}`
}
