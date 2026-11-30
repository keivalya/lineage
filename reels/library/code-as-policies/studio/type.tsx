/**
 * Code set in Roboto Flex (never monospace), token by token, coloured by what each token does:
 * perception calls in the field colour, control calls in ember, the written number in the
 * reel's accent. Tokens are measured in the DOM once the font has loaded, so threads and probes
 * can start exactly under the token they come from.
 */
import { FONT } from '@lineage/fonts'
import { palette } from '@lineage/palette'
import React, { useEffect, useState } from 'react'
import { continueRender, delayRender } from 'remotion'
import type { Line, Role, Tok } from './geometry'

export type Style = { size: number; weight: number; stretch: number }
export const CODE: Style = { size: 36, weight: 470, stretch: 84 }
export const ACCENT = palette.regression // the written number and the reel's result (site: continuous-regression)

export const ROLE: Record<Role, string> = {
  comment: palette.muted,
  id: palette.ink,
  punct: palette.muted,
  perception: palette.field,
  control: palette.ember,
  str: '#C9D1DF',
  number: ACCENT,
  plain: palette.ink,
}

/** Holds the render until Roboto Flex has loaded at the weights the code uses. */
export function useFontsReady(): boolean {
  const [ready, setReady] = useState(false)
  const [handle] = useState(() => delayRender('Roboto Flex for code layout'))
  useEffect(() => {
    const done = () => {
      setReady(true)
      continueRender(handle)
    }
    Promise.all([document.fonts.load(`470 36px 'Roboto Flex'`), document.fonts.load(`600 36px 'Roboto Flex'`), document.fonts.load(`420 30px 'Roboto Flex'`)]).then(done, done)
  }, [handle])
  return ready
}

const cache = new Map<string, number>()
export function measure(text: string, s: Style): number {
  const key = `${text}|${s.size}|${s.weight}|${s.stretch}`
  const hit = cache.get(key)
  if (hit !== undefined) return hit
  const el = document.createElement('span')
  Object.assign(el.style, { position: 'absolute', visibility: 'hidden', whiteSpace: 'pre', fontFamily: FONT, fontSize: `${s.size}px`, fontWeight: String(s.weight), fontStretch: `${s.stretch}%` })
  el.textContent = text
  document.body.appendChild(el)
  const w = el.getBoundingClientRect().width
  document.body.removeChild(el)
  cache.set(key, w)
  return w
}

export type Placed = { tok: Tok; line: number; index: number; x: number; y: number; w: number; s: Style }

/** Lay out lines from (x0, y0), one every `lead` px; y is the top of each line box. */
export function place(lines: Line[], x0: number, y0: number, lead: number, s: Style, indent: number[] = []): Placed[] {
  const out: Placed[] = []
  lines.forEach((line, li) => {
    let x = x0 + (indent[li] ?? 0)
    line.forEach((tok, ti) => {
      const w = measure(tok.t, s)
      out.push({ tok, line: li, index: ti, x, y: y0 + li * lead, w, s })
      x += w
    })
  })
  return out
}
export const find = (ps: Placed[], key: string) => ps.find((p) => p.tok.key === key)
/** Where a thread leaves a token: under its centre. */
export const anchor = (p: Placed): [number, number] => [p.x + p.w / 2, p.y + p.s.size * 1.12]

/** Draws placed tokens. `look(p)` gives each token's opacity, glow (0..1) and optional colour. */
export const Code: React.FC<{ placed: Placed[]; look?: (p: Placed) => { o?: number; glow?: number; color?: string; reveal?: number } }> = ({ placed, look }) => (
  <>
    {placed.map((p, i) => {
      const l = look?.(p) ?? {}
      const o = l.o ?? 1
      if (o <= 0.005) return null
      const color = l.color ?? ROLE[p.tok.role]
      const glow = l.glow ?? 0
      const reveal = l.reveal ?? 1 // fraction of characters typed
      const text = reveal >= 1 ? p.tok.t : p.tok.t.slice(0, Math.floor(p.tok.t.length * reveal))
      return (
        <div
          key={i}
          style={{
            position: 'absolute', left: p.x, top: p.y, whiteSpace: 'pre', fontFamily: FONT, fontSize: p.s.size, lineHeight: 1.2, fontWeight: p.s.weight + 120 * glow, fontStretch: `${p.s.stretch}%`, color, opacity: o,
            textShadow: glow > 0.01 ? `0 0 ${10 + 18 * glow}px ${color}${Math.round(150 * glow).toString(16).padStart(2, '0')}, 0 0 3px ${palette.ground}` : `0 0 8px ${palette.ground}`,
          }}
        >
          {text}
        </div>
      )
    })}
  </>
)

/** A small label in condensed Roboto Flex (24 px minimum), for tags on the drawing. */
export const Tag: React.FC<{ text: string; x: number; y: number; color?: string; o?: number; align?: 'left' | 'center' | 'right'; size?: number; weight?: number }> = ({ text, x, y, color = palette.muted, o = 1, align = 'left', size = 25, weight = 480 }) =>
  o <= 0.005 ? null : (
    <div style={{ position: 'absolute', left: align === 'left' ? x : align === 'center' ? x - 300 : x - 600, width: align === 'left' ? undefined : align === 'center' ? 600 : 600, top: y, textAlign: align, whiteSpace: 'pre', fontFamily: FONT, fontSize: size, fontWeight: weight, fontStretch: '82%', color, opacity: o, textShadow: `0 0 10px ${palette.ground}, 0 0 3px ${palette.ground}` }}>
      {text}
    </div>
  )
