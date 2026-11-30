/**
 * A run read as a sentence: one token per return-to-go (a gold 1, or 0), state (a lavender cell)
 * and action (a white arrow), in the order the model reads them. Drawn in SVG, laid out left to
 * right; when the sentence outgrows the band it scrolls so the newest token stays in view.
 */
import { FONT } from '@lineage/fonts'
import { palette } from '@lineage/palette'
import React from 'react'
import { type Cell, PATH_ACTIONS, type Run } from './geometry'

export type Tok = { k: 'R' | 's' | 'a'; v?: string; d?: string }

const dirOf = (a: Cell, b: Cell) => (b[0] > a[0] ? 'r' : b[0] < a[0] ? 'l' : b[1] > a[1] ? 'd' : 'u')

/** The tokens of a dataset run: every move is (return-to-go, state, action). */
export function runTokens(run: Run): Tok[] {
  const R = run.success ? '1' : '0'
  const out: Tok[] = []
  for (const cells of run.rooms) for (let i = 0; i < cells.length - 1; i++) out.push({ k: 'R', v: R }, { k: 's' }, { k: 'a', d: dirOf(cells[i], cells[i + 1]) })
  return out
}

/** The generated sentence: the prompt 1, then (state, action, return-to-go) per step; 0 after the door. */
export function pathTokens(): Tok[] {
  const out: Tok[] = []
  PATH_ACTIONS.forEach((s, i) => {
    out.push({ k: 'R', v: '1' }, { k: 's' }, { k: 'a', d: s.a })
    if (i === PATH_ACTIONS.length - 1) out.push({ k: 'R', v: '0' })
  })
  return out
}

const TW = 30 // token cell width
const IN = 3 // gap inside a step
const STEP_GAP = 13 // gap between steps
const ROT: Record<string, number> = { r: 0, d: 90, l: 180, u: 270 }

function layout(toks: Tok[]): number[] {
  const xs: number[] = []
  let x = 0
  toks.forEach((t, i) => {
    if (i > 0) x += t.k === 'R' ? STEP_GAP : IN
    xs.push(x)
    x += TW
  })
  return xs
}

const Glyph: React.FC<{ t: Tok; x: number; o: number; big: boolean }> = ({ t, x, o, big }) => {
  if (t.k === 'R')
    return (
      <text x={x + TW / 2} y={26} textAnchor="middle" fontFamily={FONT} fontSize={big ? 36 : 30} fontWeight={620} fill={t.v === '1' ? palette.diffusion : palette.muted} opacity={o}>
        {t.v}
      </text>
    )
  if (t.k === 's') return <rect x={x + 7} y={8} width={16} height={16} rx={3} fill="none" stroke="#B4A4F0" strokeWidth={2} opacity={o * 0.9} />
  return (
    <g transform={`translate(${x + TW / 2} 16) rotate(${ROT[t.d ?? 'r']})`} opacity={o}>
      <path d="M -10 0 L 9 0 M 3 -6 L 9 0 L 3 6" fill="none" stroke={palette.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  )
}

/**
 * `toks` are all tokens written so far; `shown` is how many are visible (fractional: the last one
 * fades in). `arcs` draws the causal context: faint curves from the newest token back to every
 * earlier visible one (structure only, no attention weights).
 */
export const Sentence: React.FC<{ toks: Tok[]; shown: number; left: number; top: number; width: number; alpha: number; arcs?: number; bigFirst?: boolean }> = ({ toks, shown, left, top, width, alpha, arcs = 0, bigFirst = false }) => {
  if (alpha <= 0.01 || shown <= 0) return null
  const n = Math.min(toks.length, Math.ceil(shown))
  const vis = toks.slice(0, n)
  const xs = layout(vis)
  const total = xs.length ? xs[xs.length - 1] + TW : 0
  const shift = Math.max(0, total - width)
  const lastX = xs.length ? xs[xs.length - 1] - shift + TW / 2 : 0
  return (
    <svg width={width + 40} height={150} style={{ position: 'absolute', left: left - 20, top: top - 100, opacity: alpha, overflow: 'visible' }}>
      <g transform="translate(20 100)">
        {arcs > 0.01 &&
          vis.slice(0, -1).map((_, i) => {
            const x = xs[i] - shift + TW / 2
            if (x < -10) return null
            const lift = Math.min(58, 14 + 0.12 * (lastX - x))
            return <path key={`a${i}`} d={`M ${lastX} -2 Q ${(x + lastX) / 2} ${-lift} ${x} -2`} fill="none" stroke={palette.ink} strokeWidth={1} opacity={arcs * 0.22} />
          })}
        {vis.map((t, i) => {
          const x = xs[i] - shift
          const edge = shift > 0 ? Math.min(1, Math.max(0, (x + 10) / 70)) : 1
          const fresh = i === n - 1 ? Math.min(1, Math.max(0, shown - (n - 1))) : 1
          const o = edge * fresh
          if (o <= 0.01) return null
          return <Glyph key={i} t={t} x={x} o={o} big={bigFirst && i === 0} />
        })}
      </g>
    </svg>
  )
}
