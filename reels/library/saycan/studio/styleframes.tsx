/**
 * Three styleframes for SayCan's one idea (useful times possible, multiplied into one choice), each
 * in a different visual language, all at decision 1 of the drawn request:
 *   A  Woven surface   the product as a surface strung from straight warm (say) and cool (can)
 *                      threads; skills ride it at height say x can; the tallest wins
 *   B  Two filters     light from the request passes a pane of say, then a pane of can; what
 *                      survives both is the product; the brightest row wins
 *   C  Area            each skill is a rectangle, width say and height can; its area is the
 *                      product; curves of equal area fill the square like string art
 */
import { Frame } from '@lineage/Frame'
import { FONT, loadFonts } from '@lineage/fonts'
import { hex, palette } from '@lineage/palette'
import { FlatStage, GlowLine } from '@lineage/three'
import React from 'react'
import { AbsoluteFill } from 'remotion'
import { B, CAM_TILT, CAM_TOP, D, F, NAMED, P, STATES, type Rgb, type V2, TRACE, contour, dimSkills, onSurface, poseAt, projector, toPx } from './geometry'
import { Lines, SegBuf } from './gl'
import { C, SayCanWorld, type WorldFrame } from './world'

const header = { title: 'SayCan', credit: 'Ahn et al., 2022' }
const honesty = [{ start: 0, end: 10, label: 'Conceptual illustration', kind: 'illustration' as const }]
const cue = (text: string) => [{ index: 1, scene: 'core', start: 0, end: 10, text }]
const k3 = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]

export const Dialog: React.FC<{ steps: number; alpha?: number }> = ({ steps, alpha = 1 }) => (
  <div style={{ position: 'absolute', left: 120, top: 388, fontFamily: FONT, opacity: alpha, textShadow: `0 0 12px ${palette.ground}` }}>
    <div style={{ fontSize: 44, fontWeight: 560, letterSpacing: '-0.005em', color: palette.ink }}>“Bring me an apple.”</div>
    <div style={{ marginTop: 12, fontSize: 27, fontWeight: 480, fontStretch: '84%', color: palette.muted, display: 'flex', gap: 24, whiteSpace: 'nowrap', width: 840 }}>
      {['1. find an apple', '2. pick up the apple', '3. bring it to you', '4. done'].map((s, i) => (
        <span key={s} style={{ color: i < steps ? palette.ink : 'transparent' }}>{s}</span>
      ))}
    </div>
  </div>
)

export const AxisLabel: React.FC<{ text: string; x: number; y: number; color: string; align?: 'left' | 'right'; alpha?: number }> = ({ text, x, y, color, align = 'left', alpha = 1 }) => (
  <div style={{ position: 'absolute', [align]: align === 'left' ? x : 1080 - x, top: y, fontFamily: FONT, fontSize: 30, fontWeight: 520, fontStretch: '82%', color: palette.ink, opacity: alpha, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 12, textShadow: `0 0 10px ${palette.ground}` }}>
    <span style={{ width: 28, height: 3, background: color, display: 'inline-block' }} />
    {text}
  </div>
)

// ----- A: woven surface ------------------------------------------------------------------------------
export function frameA(): WorldFrame {
  const st = STATES[1]
  const dims = dimSkills()
  const sides: ('r' | 'l' | 'a' | 'b' | 'bl')[] = ['l', 'bl', 'l', 'r']
  return {
    cam: CAM_TILT,
    lift: 1,
    grid: 1,
    reveal: 1,
    line: 0,
    weave: 1,
    contours: 0.75,
    frame: 1,
    sayAxis: 0.6,
    canAxis: 0.6,
    beads: NAMED.map((s, i) => ({ say: st.sc[i][0], can: st.sc[i][1], alpha: 1, color: i === F ? C.ink : k3(C.ink, 0.8), size: i === F ? 24 : 17, label: s.name, labelAlpha: 1, side: sides[i] })),
    dims: dims.map((d) => ({ say: d.say[1], can: d.can[1], alpha: 1 })),
    stems: 1,
    ring: { bead: F, amount: 1, flash: 0.3 },
    trace: { n: 0, alpha: 1 },
    tracePts: TRACE,
    sayRays: { amount: 0.55, phase: 0.6 },
    canRays: { amount: 0.55, phase: 0.45 },
    request: [300, 440],
    pose: poseAt(0),
    eye: 1,
    ghost: 0,
    appleRing: 0,
    kitchen: 1,
    alpha: 1,
  }
}

export const StyleA: React.FC = () => {
  loadFonts()
  return (
    <Frame header={header} honesty={honesty} cues={cue('Multiply. Find an apple wins.')} duration={10}>
      <SayCanWorld f={frameA()} />
      <Dialog steps={1} />
      <AxisLabel text="Height: say times can" x={620} y={600} color={palette.ink} />
    </Frame>
  )
}

// ----- B: two filters ----------------------------------------------------------------------------------
const ROWS = [
  { name: 'find an apple', say: 0.62, can: 0.92 },
  { name: 'pick up the apple', say: 0.86, can: 0.07 },
  { name: 'bring it to you', say: 0.3, can: 0.84 },
  { name: 'go to the table', say: 0.08, can: 0.9 },
  { name: 'done', say: 0.12, can: 0.1 },
]
export const StyleB: React.FC = () => {
  loadFonts()
  const segs = new SegBuf()
  const X0 = -4.5
  const X1 = -1.3 // say pane
  const X2 = 1.3 // can pane
  const X3 = 4.5
  const rowY = (i: number) => 2.5 - i * 0.78
  const best = 0
  ROWS.forEach((r, i) => {
    const y = rowY(i)
    for (let k = 0; k < 9; k++) {
      const dy = (k - 4) * 0.022
      const z = 0
      segs.poly2([[X0, y + dy], [X1, y + dy]], z, (u) => k3(C.ink, 0.06 + 0.12 * u))
      segs.poly2([[X1, y + dy], [X2, y + dy]], z, () => k3(C.say, 0.32 * r.say))
      segs.poly2([[X2, y + dy], [X3, y + dy]], z, (u) => k3(i === best ? C.ink : C.ink, 0.36 * r.say * r.can * (1 - 0.6 * u)))
    }
  })
  const pane = (x: number, color: Rgb, vals: number[]) => {
    for (let i = 0; i < ROWS.length; i++) {
      const y = rowY(i)
      const v = vals[i]
      for (let k = 0; k < 14; k++) {
        const xx = x - 0.12 + (0.24 * k) / 13
        segs.poly2([[xx, y - 0.3], [xx, y + 0.3]], 0, () => k3(color, 0.05 + 0.3 * (1 - v)))
      }
    }
  }
  pane(X1, C.say, ROWS.map((r) => r.say))
  pane(X2, C.can, ROWS.map((r) => r.can))
  return (
    <Frame header={header} honesty={honesty} cues={cue('Multiply. Find an apple wins.')} duration={10}>
      <FlatStage bloom={1.0} threshold={0.15}>
        <Lines buf={segs} cap={2400} />
        <GlowLine points={[[X2 + 0.3, rowY(best) + 0.32, 1], [X3 - 0.1, rowY(best) + 0.32, 1], [X3 - 0.1, rowY(best) - 0.32, 1], [X2 + 0.3, rowY(best) - 0.32, 1], [X2 + 0.3, rowY(best) + 0.32, 1]]} color={palette.ink} width={2} opacity={0.8} />
      </FlatStage>
      <Dialog steps={1} />
      {ROWS.map((r, i) => {
        const [, y] = toPx(0, rowY(i))
        return (
          <div key={r.name} style={{ position: 'absolute', left: 120, top: y - 52, fontFamily: FONT, fontSize: 28, fontWeight: 500, fontStretch: '82%', color: i === best ? palette.ink : palette.muted }}>{r.name}</div>
        )
      })}
      <div style={{ position: 'absolute', left: toPx(X1, 0)[0] - 40, top: toPx(0, rowY(0) + 0.65)[1], fontFamily: FONT, fontSize: 28, fontWeight: 520, fontStretch: '82%', color: palette.ember }}>say</div>
      <div style={{ position: 'absolute', left: toPx(X2, 0)[0] - 40, top: toPx(0, rowY(0) + 0.65)[1], fontFamily: FONT, fontSize: 28, fontWeight: 520, fontStretch: '82%', color: palette.field }}>can</div>
      <AxisLabel text="What survives both panes" x={120} y={1062} color={palette.ink} />
      <MiniKitchen />
    </Frame>
  )
}

// ----- C: area ---------------------------------------------------------------------------------------
export const StyleC: React.FC = () => {
  loadFonts()
  const project = projector(CAM_TOP)
  const Q = (s: number, c: number): [number, number, number] => {
    const p = project(onSurface(s, c, 0))
    return [p[0], p[1], 0]
  }
  const segs = new SegBuf()
  // string-art field of equal-area curves, denser toward the corner
  for (let k = 1; k <= 60; k++) {
    const c = (k / 61) ** 1.25
    segs.poly(contour(c, 60).map(([x, y]) => Q(x, y)), () => k3(C.ink, 0.04 + 0.2 * c))
  }
  segs.poly([Q(0, 0), Q(1, 0)], () => k3(C.say, 0.9))
  segs.poly([Q(0, 0), Q(0, 1)], () => k3(C.can, 0.9))
  segs.poly([Q(1, 0), Q(1, 1), Q(0, 1)], () => k3(C.hair, 2))
  const st = STATES[1]
  const rects = NAMED.map((s, i) => ({ name: s.name, s: st.sc[i][0], c: st.sc[i][1], win: i === F }))
  rects.forEach((r) => {
    const col = r.win ? C.ink : k3(C.ink, 0.45)
    segs.poly([Q(r.s, 0), Q(r.s, r.c), Q(0, r.c)], () => k3(col, r.win ? 1 : 0.6))
    if (r.win) for (let h = 1; h < 26; h++) segs.poly([Q((r.s * h) / 26, 0), Q((r.s * h) / 26, r.c)], () => k3(C.ink, 0.13))
  })
  const label = (i: number, side: 'r' | 'l' | 'a') => {
    const r = rects[i]
    const [x, y] = toPx(...(Q(r.s, r.c).slice(0, 2) as [number, number]))
    const st2: React.CSSProperties = { position: 'absolute', fontFamily: FONT, fontSize: 27, fontWeight: 500, fontStretch: '82%', color: r.win ? palette.ink : palette.muted, whiteSpace: 'nowrap', textShadow: `0 0 10px ${palette.ground}` }
    if (side === 'r') Object.assign(st2, { left: x + 14, top: y - 18 })
    if (side === 'l') Object.assign(st2, { right: 1080 - x + 14, top: y - 18 })
    if (side === 'a') Object.assign(st2, { left: x - 60, top: y - 46 })
    return <div key={r.name} style={st2}>{r.name}</div>
  }
  return (
    <Frame header={header} honesty={honesty} cues={cue('Multiply. Find an apple wins.')} duration={10}>
      <FlatStage bloom={0.9} threshold={0.16}>
        <Lines buf={segs} cap={6000} />
        {rects.map((r) => (
          <mesh key={r.name} position={Q(r.s, r.c).slice(0, 2).concat([0.5]) as [number, number, number]}>
            <circleGeometry args={[r.win ? 0.09 : 0.065, 24]} />
            <meshBasicMaterial color={r.win ? palette.ink : '#9AA4B8'} toneMapped={false} />
          </mesh>
        ))}
      </FlatStage>
      <Dialog steps={1} />
      {label(F, 'r')}
      {label(P, 'a')}
      {label(B, 'l')}
      {label(D, 'r')}
      <AxisLabel text="Area: say times can" x={120} y={1090} color={palette.ink} />
      <MiniKitchen />
    </Frame>
  )
}

/** The kitchen strip alone, for B and C. */
const MiniKitchen: React.FC = () => {
  const f = frameA()
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', inset: 0, clipPath: 'inset(1110px 0 0 0)' }}>
        <SayCanWorld f={{ ...f, grid: 0, contours: 0, frame: 0, beads: [], dims: [], ring: null, sayRays: { amount: 0, phase: 0 }, canRays: { amount: 0, phase: 0 }, stems: 0 }} />
      </div>
    </AbsoluteFill>
  )
}

void hex
