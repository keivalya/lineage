/**
 * Three styleframes for Code as Policies, one moment each: the model's two lines have been
 * written and every part of them is shown acting on the table.
 *   A  threads     string-art bundles tie each token to what it means on the table (perspective)
 *   B  blueprint   a plan view with dimension lines; the code annotates the drawing like callouts
 *   C  tree        the program's expression tree hangs above the table; leaves drop to the world
 * Rendered through the reel's composition with --props '{"styleframe":"A"}' (see Reel.tsx).
 */
import { Frame } from '@lineage/Frame'
import { Label } from '@lineage/overlays'
import { palette } from '@lineage/palette'
import { FlatStage } from '@lineage/three'
import React from 'react'
import { ANSWER, BLOCK, COMMENT, EXAMPLE, FAN, OBJECTS, PROMPT, START, TARGET, type V2, type V3, carryPath, orbit, projector } from './geometry'
import { COL, type Layers, arrow, at, block, bowl, crosshair, dashedSquare, grid, k3, layers, threads } from './draw'
import { Lines, Sprites } from './gl'
import { ACCENT, CODE, Code, Tag, anchor, find, place, useFontsReady } from './type'

const header = { title: 'Code as Policies', credit: 'Liang et al., ICRA 2023' }
const honesty = [{ start: 0, end: 30, label: 'Conceptual illustration', kind: 'illustration' as const }]
const cue = (text: string) => [{ index: 1, scene: 'core', start: 0, end: 20, text }]

const Shell: React.FC<{ caption: string; children: React.ReactNode }> = ({ caption, children }) => (
  <Frame header={header} honesty={honesty} cues={cue(caption)} duration={30}>
    {children}
  </Frame>
)

const Stage: React.FC<{ L: Layers; bloom?: number }> = ({ L, bloom = 1.0 }) => {
  L.segs.clipBelow(1300, 1330)
  L.pts.clipBelow(1300, 1330)
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <FlatStage bloom={bloom} threshold={0.2}>
        {L.fills}
        <Lines buf={L.segs} cap={60000} />
        <Sprites buf={L.pts} cap={4000} />
      </FlatStage>
    </div>
  )
}

/** The scene objects other than the red block. */
function others(L: Layers, P: (p: V3) => V3, k = 1) {
  for (const o of OBJECTS.slice(1)) {
    const c = o.hue === 'red' ? COL.red : COL.blue
    if (o.kind === 'bowl') bowl(L, P, o.at, c, 0.75 * k, 2, o.name)
    else block(L, P, o.at, c, 0.7 * k, 0, 2, o.name)
  }
}
const sub2 = (c: V2, dx: number, dy: number): V2 => [c[0] + dx, c[1] + dy]

// ----- A: threads ---------------------------------------------------------------------------------
export const StyleA: React.FC = () => {
  const ready = useFontsReady()
  if (!ready) return <Shell caption="a bit becomes plus 0.1,">{null}</Shell>
  const P = projector(orbit(50, 0, 1.45, [0, 0.03, 0], 1290, [540, 1075]))
  const L = layers()
  grid(L, P, 1)
  others(L, P)
  dashedSquare(L, P, START, COL.ink, 0.45)
  FAN.forEach((d, i) => dashedSquare(L, P, [START[0] + d, START[1]], COL.noise, Math.abs(d - 0.1) < 1e-6 ? 0 : 0.1 * (1 - i / FAN.length), 0.006, BLOCK, 0.9))
  const arc = carryPath(START, TARGET, 0.11)
  L.segs.poly(arc.map((p) => at(P, p, 8)), (u) => k3(COL.ember, 0.85 * Math.sin(Math.PI * u) ** 0.4))
  block(L, P, TARGET, COL.red, 1, 0, 3, 'red')
  crosshair(L, P, START, COL.field, 1)
  const dimY = START[1] - 0.06
  arrow(L, P, [START[0], dimY], [TARGET[0], dimY], COL.accent, 1)
  arrow(L, P, [TARGET[0], dimY], [START[0], dimY], COL.accent, 1)
  for (const x of [START[0], TARGET[0]]) L.segs.poly([[x, dimY - 0.012, 0.002], [x, START[1] - BLOCK / 2 - 0.004, 0.002]].map((p) => at(P, p as V3, 6)), () => k3(COL.accent, 0.6))
  // suction tool hovering over the placed block
  const top = BLOCK + 0.004
  L.segs.poly(Array.from({ length: 41 }, (_, i) => [TARGET[0] + 0.014 * Math.cos((i / 40) * 2 * Math.PI), TARGET[1] + 0.014 * Math.sin((i / 40) * 2 * Math.PI), top + 0.03] as V3).map((p) => at(P, p, 9)), () => k3(COL.ink, 0.7))
  L.segs.poly([[TARGET[0], TARGET[1], top + 0.03], [TARGET[0], TARGET[1], 0.42]].map((p) => at(P, p as V3, 9)), (u) => k3(COL.ink, 0.6 * (1 - u)))

  const prompt = place(PROMPT.slice(0, 2), 120, 432, 42, { size: 28, weight: 430, stretch: 84 })
  const answer = place([COMMENT, ...ANSWER], 120, 560, 54, CODE)
  const tok = (k: string) => find(answer, k)!
  const span = (k: string) => ({ x0: tok(k).x + 4, x1: tok(k).x + tok(k).w - 4, y: anchor(tok(k))[1] })
  const pS = P([START[0], START[1], 0])
  const pD = P([(START[0] + TARGET[0]) / 2, dimY, 0])
  const pA = P(arc[30])
  threads(L, span('getpos'), [pS[0], pS[1]], COL.field, 1, 1, 56, 16, 1)
  threads(L, span('num'), [pD[0], pD[1]], COL.accent, 1.1, 1, 40, 12, 2)
  threads(L, span('put'), [pA[0], pA[1]], COL.ember, 1, 1, 64, 20, 3)
  return (
    <Shell caption="a bit becomes plus 0.1,">
      <Stage L={L} />
      <Code placed={prompt} look={() => ({ o: 0.42 })} />
      <Code placed={answer} look={(p) => ({ glow: p.tok.key === 'num' ? 1 : p.tok.key === 'getpos' || p.tok.key === 'put' ? 0.5 : 0, o: p.tok.role === 'comment' ? 0.9 : 1, color: p.tok.role === 'comment' ? palette.ink : undefined })} />
      <Label text="Written by the model" span={{ start: -1, end: 99 }} t={1} accent={ACCENT} />
      <Tag text="red block" x={P([TARGET[0], TARGET[1], 0])[0] + 34} y={P([TARGET[0], TARGET[1], 0])[1] - 14} color={palette.object} o={0.9} />
    </Shell>
  )
}

// ----- B: blueprint ------------------------------------------------------------------------------
export const StyleB: React.FC = () => {
  const ready = useFontsReady()
  if (!ready) return <Shell caption="a bit becomes plus 0.1,">{null}</Shell>
  const P = projector(orbit(89, 0, 1.6, [0, 0.02, 0], 1550, [540, 1030]))
  const L = layers()
  grid(L, P, 1.6)
  // fine ruler along the block row: ticks every 0.02, longer every 0.1
  const ry = START[1] - 0.085
  for (let x = -0.44; x <= 0.401; x += 0.02) {
    const major = Math.abs(Math.round(x * 10) - x * 10) < 1e-6
    L.segs.seg(at(P, [x, ry, 0], 1), at(P, [x, ry + (major ? 0.018 : 0.008), 0], 1), k3(COL.field, major ? 0.55 : 0.3))
  }
  L.segs.seg(at(P, [-0.44, ry, 0], 1), at(P, [0.4, ry, 0], 1), k3(COL.field, 0.35))
  others(L, P)
  FAN.forEach((d, i) => dashedSquare(L, P, [START[0] + d, START[1]], COL.noise, Math.abs(d - 0.1) < 1e-6 ? 0 : 0.22 * (1 - i / FAN.length), 0.006, BLOCK, 0.9))
  dashedSquare(L, P, START, COL.ink, 0.5)
  block(L, P, TARGET, COL.red, 1, 0, 3, 'red')
  // hatch on the block's top face
  for (let i = -3; i <= 3; i++) {
    const h = BLOCK / 2
    const o = (i / 3.5) * h
    const a: V3 = [TARGET[0] + Math.max(-h, o - h), TARGET[1] + Math.max(-h, -o - h), BLOCK]
    const b: V3 = [TARGET[0] + Math.min(h, o + h), TARGET[1] + Math.min(h, h - o), BLOCK]
    L.segs.seg(at(P, a, 4), at(P, b, 4), k3(COL.red, 0.28))
  }
  crosshair(L, P, START, COL.field, 1)
  // dimension lines: the written 0.1 (accent) and the example's 0.3 (muted), on one scale
  const dy1 = START[1] + 0.065
  arrow(L, P, [START[0], dy1], [TARGET[0], dy1], COL.accent, 1)
  arrow(L, P, [TARGET[0], dy1], [START[0], dy1], COL.accent, 1)
  const dy2 = START[1] - 0.05
  arrow(L, P, [START[0], dy2], [START[0] + EXAMPLE[0], dy2], COL.muted, 0.7)
  arrow(L, P, [START[0] + EXAMPLE[0], dy2], [START[0], dy2], COL.muted, 0.7)
  for (const [x, y0, y1, c] of [[START[0], START[1] + BLOCK / 2, dy1 + 0.012, COL.accent], [TARGET[0], START[1] + BLOCK / 2, dy1 + 0.012, COL.accent], [START[0] + EXAMPLE[0], dy2 + 0.012, dy2 - 0.012, COL.muted]] as [number, number, number, number[]][])
    L.segs.seg(at(P, [x, y0, 0], 5), at(P, [x, y1, 0], 5), k3(c as [number, number, number], 0.6))
  const prompt = place(PROMPT.slice(0, 2), 120, 430, 40, { size: 27, weight: 430, stretch: 84 })
  const answer = place([COMMENT, ...ANSWER], 120, 545, 52, { size: 34, weight: 470, stretch: 84 })
  const tok = (k: string) => find(answer, k)!
  // orthogonal leaders from tokens down to the drawing
  const leader = (k: string, to: V3, color: [number, number, number], elbow: number) => {
    const [ax, ay] = anchor(tok(k))
    const q = P(to)
    const pts: V3[] = [[ax, ay + 4, 10], [ax, elbow, 10], [q[0], elbow, 10], [q[0], q[1] - 10, 10]]
    L.segs.poly(pts, () => k3(color, 0.75))
    L.pts.add([ax, ay + 4, 11], k3(color, 1), 8)
  }
  leader('getpos', [START[0], START[1] + 0.05, 0], COL.field, 790)
  leader('num', [(START[0] + TARGET[0]) / 2, dy1 + 0.02, 0], COL.accent, 760)
  const ex = find(prompt, 'ex')!
  const pE = P([START[0] + EXAMPLE[0] / 2, dy2, 0])
  return (
    <Shell caption="a bit becomes plus 0.1,">
      <Stage L={L} bloom={0.8} />
      <Code placed={prompt} look={(p) => ({ o: p.tok.key === 'ex' ? 0.75 : 0.4 })} />
      <Code placed={answer} look={(p) => ({ glow: p.tok.key === 'num' ? 1 : p.tok.key === 'getpos' ? 0.4 : 0, color: p.tok.role === 'comment' ? palette.ink : undefined, o: p.tok.role === 'comment' ? 0.9 : 1 })} />
      <Tag text="0.1" x={P([(START[0] + TARGET[0]) / 2, dy1, 0])[0]} y={P([0, dy1, 0])[1] - 44} color={ACCENT} align="center" size={34} weight={600} />
      <Tag text="0.3, the example's “toward”" x={pE[0]} y={pE[1] + 10} color={palette.muted} align="center" size={25} />
      <Tag text="get_pos" x={P([START[0], START[1], 0])[0] - 60} y={P([START[0], START[1], 0])[1] + 34} color={palette.field} o={0} />
      <Label text="One example, one new instruction" span={{ start: -1, end: 99 }} t={1} accent={ACCENT} />
      {ex && null}
    </Shell>
  )
}

// ----- C: expression tree -------------------------------------------------------------------------
type Node = { text: string; x: number; y: number; color: string; size: number; to?: V3 }
export const StyleC: React.FC = () => {
  const ready = useFontsReady()
  if (!ready) return <Shell caption="and a control call moves it.">{null}</Shell>
  const P = projector(orbit(36, 0, 1.5, [0, 0.03, 0], 1180, [540, 1140]))
  const L = layers()
  grid(L, P, 1.1)
  others(L, P)
  dashedSquare(L, P, START, COL.ink, 0.45)
  dashedSquare(L, P, TARGET, COL.accent, 0.7)
  crosshair(L, P, START, COL.field, 0.9)
  arrow(L, P, [START[0], START[1] - 0.05], [TARGET[0], START[1] - 0.05], COL.accent, 0.9)
  const arc = carryPath(START, TARGET, 0.13)
  L.segs.poly(arc.slice(0, 34).map((p) => at(P, p, 8)), (u) => k3(COL.ember, 0.4 + 0.6 * u))
  L.segs.poly(arc.slice(33).map((p) => at(P, p, 8)), () => k3(COL.ember, 0.18))
  const mid = arc[33]
  block(L, P, [mid[0], mid[1]], COL.red, 1, mid[2] - BLOCK, 7, 'red')
  // suction rod down to the lifted block
  L.segs.poly([[mid[0], mid[1], mid[2] + 0.01], [mid[0], mid[1], 0.45]].map((p) => at(P, p as V3, 9)), (u) => k3(COL.ink, 0.65 * (1 - u)))
  const nodes: Record<string, Node> = {
    put: { text: 'put_first_on_second', x: 540, y: 440, color: palette.ember, size: 40, to: arc[16] },
    obj: { text: "'red block'", x: 300, y: 560, color: '#C9D1DF', size: 32, to: [mid[0], mid[1], mid[2] + 0.02] },
    tgt: { text: 'target_pos', x: 770, y: 560, color: palette.ink, size: 34, to: [TARGET[0], TARGET[1], 0] },
    plus: { text: '+', x: 770, y: 650, color: palette.muted, size: 40 },
    get: { text: "get_pos('red block')", x: 560, y: 745, color: palette.field, size: 34, to: [START[0], START[1], 0] },
    num: { text: '[0.1, 0]', x: 905, y: 745, color: ACCENT, size: 38, to: [START[0] + 0.05, START[1] - 0.05, 0] },
  }
  const edge = (a: Node, b: Node, color: [number, number, number]) => {
    for (let s = 0; s < 7; s++) {
      const off = (s - 3) * 2.2
      const y0 = a.y + a.size * 1.15
      const y1 = b.y - 6
      const pts: V3[] = Array.from({ length: 33 }, (_, i) => {
        const t = i / 32
        const e = t * t * (3 - 2 * t)
        return [a.x + (b.x - a.x) * e + off * Math.sin(Math.PI * t), y0 + (y1 - y0) * t, 20]
      })
      L.segs.poly(pts, () => k3(color, 0.16))
    }
  }
  edge(nodes.put, nodes.obj, COL.ink)
  edge(nodes.put, nodes.tgt, COL.ink)
  edge(nodes.tgt, nodes.plus, COL.ink)
  edge(nodes.plus, nodes.get, COL.field)
  edge(nodes.plus, nodes.num, COL.accent)
  const drop = (n: Node, color: [number, number, number]) => {
    if (!n.to) return
    const q = P(n.to)
    const x0 = n.x
    const y0 = n.y + n.size * 1.15
    threads(L, { x0: x0 - 6, x1: x0 + 6, y: y0 }, [q[0], q[1]], color, 0.9, 1, 22, 8, n.y)
  }
  drop(nodes.get, COL.field)
  drop(nodes.num, COL.accent)
  drop(nodes.put, COL.ember)
  drop(nodes.obj, COL.red)
  return (
    <Shell caption="and a control call moves it.">
      <Stage L={L} />
      {Object.values(nodes).map((n, i) => (
        <div key={i} style={{ position: 'absolute', left: n.x - 300, width: 600, top: n.y, textAlign: 'center', fontFamily: "'Roboto Flex'", fontSize: n.size, fontWeight: 520, fontStretch: '84%', color: n.color, textShadow: `0 0 16px ${n.color}55, 0 0 3px ${palette.ground}` }}>
          {n.text}
        </div>
      ))}
      <Label text="The program, as a tree" span={{ start: -1, end: 99 }} t={1} accent={ACCENT} />
    </Shell>
  )
}

export const STYLEFRAMES: Record<string, React.FC> = { A: StyleA, B: StyleB, C: StyleC }
