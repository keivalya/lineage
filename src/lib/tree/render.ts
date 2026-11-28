/**
 * Canvas renderer for the luminous lineage tree. Additive fibres with a white-hot core,
 * cyan and magenta fringes, frayed tips, glitter and a cheap two-level bloom
 * (downsample the glow layer, then add it back). Deterministic for a given time.
 */
import type { TreeEdge, TreeKind } from './graph'
import { foundationGrowth } from './growth'
import { bezierAt, trunkY, type Pt, type StrandLayout } from './strands'

export interface View {
  /** layout units → CSS px */
  scale: number
  tx: number
  ty: number
}

export interface RenderState {
  time: number
  traced: { nodes: Set<string>; edges: Set<TreeEdge> } | null
  selected: string | null
  hovered: string | null
  /** 0.4 … 1: fewer fibres on slow machines */
  quality: number
}

export interface Surfaces {
  main: HTMLCanvasElement
  glow: HTMLCanvasElement
  near: HTMLCanvasElement
  far: HTMLCanvasElement
}

type RGB = [number, number, number]
const CORE: RGB = [236, 246, 255]
export const KIND_RGB: Record<TreeKind, RGB> = {
  foundation: [178, 214, 255],
  vla: [92, 212, 255],
  wam: [255, 98, 214],
  policy: [172, 142, 255],
  latent: [104, 242, 212],
}
const MAGENTA: RGB = [255, 112, 214]
const CYAN: RGB = [110, 214, 255]

const rgba = ([r, g, b]: RGB, a: number) => `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0) / 4294967295
}
function seeded(seed: number) {
  let s = Math.floor(seed * 4294967295) >>> 0 || 7
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return ((s >>> 0) % 100000) / 100000
  }
}

const wave = (u: number, p: number) => 0.55 * Math.sin(u * 1.3 + p) + 0.3 * Math.sin(u * 2.9 + 2.1 * p) + 0.15 * Math.sin(u * 6.7 + 3.3 * p)

interface Sampled {
  x: number
  y: number
  nx: number
  ny: number
}

function sampleCurve(f: (t: number) => Pt, n: number, view: View): Sampled[] {
  const pts: Sampled[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const p = f(t)
    const q = f(Math.min(1, t + 0.001))
    const r = f(Math.max(0, t - 0.001))
    const dx = (q.x - r.x) * view.scale
    const dy = (q.y - r.y) * view.scale
    const len = Math.hypot(dx, dy) || 1
    pts.push({ x: p.x * view.scale + view.tx, y: p.y * view.scale + view.ty, nx: -dy / len, ny: dx / len })
  }
  return pts
}

interface Bundle {
  pts: Sampled[]
  /** strand displacement in CSS px */
  amp: number
  count: number
  fringe: RGB
  alpha: number
  seed: number
  time: number
  /** taper to a point at both ends (branches) or keep full width (trunk) */
  taper: boolean
  width: number
  /** share of strands drawn as the white core */
  coreRatio?: number
  /** brightness of core strands */
  coreAlpha?: number
  /** fine high-frequency wobble on fringe strands */
  jitter?: number
  /** wave phase travelled over the bundle's length: about one radian per 30 CSS px */
  waveLength: number
  growth?: number[]
}

function drawBundle(ctx: CanvasRenderingContext2D, b: Bundle) {
  const { pts, amp, count, fringe, alpha, seed, time, taper, width, coreRatio = 0.38, coreAlpha = 0.55, jitter = 0.12 } = b
  const n = pts.length - 1
  const coreCount = Math.max(1, Math.round(count * coreRatio))
  for (let s = 0; s < count; s++) {
    const core = s < coreCount
    const p = seed * 40 + s * 2.399
    const strandAmp = amp * (core ? 0.32 : 0.75 + 0.35 * ((s * 7) % 5) / 4)
    const speed = 0.16 + (s % 3) * 0.05
    const color: RGB = core ? CORE : s % 4 === 1 ? MAGENTA : s % 4 === 3 ? CYAN : fringe
    ctx.beginPath()
    for (let i = 0; i <= n; i++) {
      const pt = pts[i]!
      const t = i / n
      const env = (taper ? 0.25 + 0.75 * Math.pow(Math.sin(Math.PI * t), 0.6) : 1) * (b.growth ? 0.2 + 0.8 * Math.sqrt(b.growth[i]!) : 1)
      const u = t * b.waveLength + time * speed
      const off = strandAmp * env * (wave(u, p) + (core ? 0 : jitter * Math.sin(u * 9 + p * 3)))
      const x = pt.x + pt.nx * off
      const y = pt.y + pt.ny * off
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = rgba(color, alpha * (core ? coreAlpha : 0.32))
    ctx.lineWidth = core ? width * 1.25 : width * (0.6 + ((s * 3) % 4) * 0.12)
    ctx.stroke()
  }
}

/** Curling tendrils where a branch ends, like frayed light. */
function drawFray(ctx: CanvasRenderingContext2D, at: { x: number; y: number }, dir: Pt, color: RGB, alpha: number, scale: number, seed: number, time: number, count: number) {
  const rand = seeded(seed)
  const base = Math.atan2(dir.y, dir.x)
  for (let k = 0; k < count; k++) {
    let a = base + (rand() - 0.5) * 2.2
    let x = at.x
    let y = at.y
    const steps = 8 + Math.floor(rand() * 10)
    const len = (3 + rand() * 5) * Math.min(2, Math.max(0.7, scale))
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let i = 0; i < steps; i++) {
      a += (rand() - 0.5) * 1.1 + 0.08 * Math.sin(time * 0.9 + k + i)
      x += Math.cos(a) * len
      y += Math.sin(a) * len
      ctx.lineTo(x, y)
    }
    ctx.strokeStyle = rgba(k % 3 === 0 ? CORE : color, alpha * (0.5 - (k / count) * 0.3))
    ctx.lineWidth = 0.7
    ctx.stroke()
  }
}

function drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number, layout: StrandLayout, view: View) {
  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#060d24')
  bg.addColorStop(0.5, '#0b1838')
  bg.addColorStop(1, '#050a1b')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  ctx.globalCompositeOperation = 'lighter'
  // Faint vertical light streaks, fixed to the timeline so they pan with it.
  const rand = seeded(0.4242)
  for (let i = 0; i < 70; i++) {
    const x = (rand() * layout.width) * view.scale + view.tx
    if (x < -10 || x > w + 10) {
      rand()
      rand()
      continue
    }
    const top = rand() * h * 0.5
    const len = h * (0.35 + rand() * 0.6)
    const col: RGB = i % 5 === 0 ? [255, 90, 190] : i % 3 === 0 ? [70, 220, 210] : [90, 150, 255]
    const g = ctx.createLinearGradient(0, top, 0, top + len)
    g.addColorStop(0, rgba(col, 0))
    g.addColorStop(0.5, rgba(col, 0.035 + rand() * 0.05))
    g.addColorStop(1, rgba(col, 0))
    ctx.fillStyle = g
    ctx.fillRect(x, top, 1 + rand() * 3, len)
  }
  // Year columns: a little brighter, with the year at the foot.
  for (const yr of layout.years) {
    const x = yr.x * view.scale + view.tx
    if (x < -40 || x > w + 40) continue
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, 'rgba(120,170,255,0)')
    g.addColorStop(0.55, 'rgba(120,170,255,0.07)')
    g.addColorStop(1, 'rgba(120,170,255,0.02)')
    ctx.fillStyle = g
    ctx.fillRect(x - 0.75, 0, 1.5, h)
  }
  // Haze along the trunk.
  const ty = layout.height * 0.53 * view.scale + view.ty
  const haze = ctx.createLinearGradient(0, ty - 190 * view.scale, 0, ty + 190 * view.scale)
  haze.addColorStop(0, 'rgba(90,150,255,0)')
  haze.addColorStop(0.5, 'rgba(120,180,255,0.10)')
  haze.addColorStop(1, 'rgba(90,150,255,0)')
  ctx.fillStyle = haze
  ctx.fillRect(0, ty - 190 * view.scale, w, 380 * view.scale)
  ctx.globalCompositeOperation = 'source-over'
}

export function renderTree(surf: Surfaces, layout: StrandLayout, view: View, state: RenderState, size: { w: number; h: number; dpr: number }) {
  const { w, h, dpr } = size
  const main = surf.main.getContext('2d')!
  const glow = surf.glow.getContext('2d')!
  for (const c of [main, glow]) c.setTransform(dpr, 0, 0, dpr, 0, 0)

  drawBackground(main, w, h, layout, view)
  glow.clearRect(0, 0, w, h)
  glow.globalCompositeOperation = 'lighter'
  glow.lineCap = 'round'
  glow.lineJoin = 'round'

  const q = state.quality
  const sc = view.scale
  const traced = state.traced
  const time = state.time
  const visible = (p: Pt) => p.x * sc + view.tx > -200 && p.x * sc + view.tx < w + 200

  // The trunk: the brightest braid, running the length of the timeline.
  {
    const [x0, x1] = layout.trunkX
    const pts = sampleCurve((t) => {
      const x = x0 + t * (x1 - x0)
      return { x, y: trunkY(x, layout.height) }
    }, 480, view)
    const releases = [...layout.nodes.values()].map(n => n.x / 100)
    drawBundle(glow, {
      pts,
      growth: pts.map(p => foundationGrowth((p.x - view.tx) / sc / 100, releases)),
      waveLength: ((x1 - x0) * sc) / 90,
      amp: 24 * Math.max(0.55, Math.min(1.6, sc * 1.4)),
      count: Math.round(26 * q),
      fringe: [150, 200, 255],
      alpha: traced ? 0.4 : 0.8,
      seed: 0.11,
      time,
      taper: false,
      width: Math.max(0.7, Math.min(1.4, sc * 1.2)),
      coreRatio: 0.22,
      coreAlpha: 0.42,
      jitter: 0.03,
    })
  }

  // Relations, far-to-near: cross links faint, lineage fibres bright.
  const sorted = [...layout.edges].sort((a, b) => Number(b.cross) - Number(a.cross))
  for (const e of sorted) {
    if (!visible(e.from) && !visible(e.to)) continue
    const inTrace = traced?.edges.has(e.edge) ?? false
    const dim = traced !== null && !inTrace
    const quiet = !e.primary && !inTrace
    const lenPx = Math.hypot(e.to.x - e.from.x, e.to.y - e.from.y) * sc
    const pts = sampleCurve((t) => bezierAt(e, t), Math.max(10, Math.min(90, Math.round(lenPx / 7))), view)
    const ampScale = Math.max(0.55, Math.min(1.8, sc * 1.4))
    drawBundle(glow, {
      pts,
      waveLength: lenPx / 30,
      amp: e.thickness * 2.1 * ampScale * (inTrace ? 1.25 : 1),
      count: quiet ? 2 : Math.max(3, Math.round((3 + e.thickness * 2.6) * q * (inTrace ? 1.4 : 1))),
      fringe: KIND_RGB[e.kind],
      alpha: quiet ? (traced ? 0.05 : 0.13) : (e.onTrunk ? 0.45 : 0.85) * (dim ? 0.14 : inTrace ? 1.5 : 1),
      coreAlpha: e.onTrunk ? 0.35 : 0.55,
      seed: hash(`${e.edge.from}>${e.edge.to}`),
      time,
      taper: true,
      width: Math.max(0.6, Math.min(1.4, sc * 1.15)),
    })
    // Frizz: short curls of light sprouting along the fibre.
    if (!dim && !quiet) {
      const rand = seeded(hash(`${e.edge.from}~${e.edge.to}`))
      const n = Math.round((lenPx / 70) * q)
      for (let i = 0; i < n; i++) {
        const t = 0.15 + rand() * 0.8
        const p = bezierAt(e, t)
        const side = rand() > 0.5 ? 1 : -1
        drawFray(glow, { x: p.x * sc + view.tx, y: p.y * sc + view.ty }, { x: 0.6, y: side }, KIND_RGB[e.kind], 0.55, sc * 0.7, rand(), time, 3)
      }
    }
    // Glitter along the fibre.
    if (!dim && !quiet) {
      const rand = seeded(hash(`${e.edge.to}*`))
      const n = Math.round((lenPx / 26) * q)
      for (let i = 0; i < n; i++) {
        const t = rand()
        const p = bezierAt(e, t)
        const off = (rand() - 0.5) * e.thickness * 5 * ampScale
        const tw = 0.5 + 0.5 * Math.sin(time * 2.2 + i * 1.7)
        glow.fillStyle = rgba(rand() > 0.6 ? KIND_RGB[e.kind] : CORE, 0.55 * tw)
        glow.beginPath()
        glow.arc(p.x * sc + view.tx, p.y * sc + view.ty + off, 0.6 + rand() * 0.9, 0, Math.PI * 2)
        glow.fill()
      }
    }
  }

  // Frayed tips.
  for (const tip of layout.tips) {
    if (!visible(tip.at)) continue
    const dim = traced !== null && !traced.nodes.has(tip.id)
    drawFray(glow, { x: tip.at.x * sc + view.tx, y: tip.at.y * sc + view.ty }, tip.dir, KIND_RGB[tip.kind], dim ? 0.12 : 0.9, sc, hash(tip.id), time, Math.round(12 * q))
  }

  // Nodes: points of light, brighter with influence.
  for (const n of layout.nodes.values()) {
    if (!visible(n)) continue
    const x = n.x * sc + view.tx
    const y = n.y * sc + view.ty
    const dim = traced !== null && !traced.nodes.has(n.id)
    const hot = state.selected === n.id || state.hovered === n.id
    const r = (n.kind === 'foundation' ? 1.6 : 2.2 + Math.min(3, n.weight * 0.55)) * Math.max(0.8, Math.min(1.5, sc * 1.2))
    const halo = glow.createRadialGradient(x, y, 0, x, y, r * (hot ? 7 : 3.6))
    halo.addColorStop(0, rgba(CORE, dim ? 0.15 : 0.9))
    halo.addColorStop(0.3, rgba(KIND_RGB[n.kind], dim ? 0.04 : hot ? 0.4 : 0.2))
    halo.addColorStop(1, rgba(KIND_RGB[n.kind], 0))
    glow.fillStyle = halo
    glow.beginPath()
    glow.arc(x, y, r * (hot ? 7 : 3.6), 0, Math.PI * 2)
    glow.fill()
  }

  // Bloom: blur by downsampling, then add the layers back onto the scene.
  const near = surf.near.getContext('2d')!
  const far = surf.far.getContext('2d')!
  near.setTransform(1, 0, 0, 1, 0, 0)
  far.setTransform(1, 0, 0, 1, 0, 0)
  near.clearRect(0, 0, surf.near.width, surf.near.height)
  far.clearRect(0, 0, surf.far.width, surf.far.height)
  near.imageSmoothingQuality = 'high'
  far.imageSmoothingQuality = 'high'
  near.drawImage(surf.glow, 0, 0, surf.near.width, surf.near.height)
  far.drawImage(surf.near, 0, 0, surf.far.width, surf.far.height)

  main.setTransform(1, 0, 0, 1, 0, 0)
  main.globalCompositeOperation = 'lighter'
  main.imageSmoothingEnabled = true
  main.imageSmoothingQuality = 'high'
  main.globalAlpha = 0.95
  main.drawImage(surf.far, 0, 0, surf.main.width, surf.main.height)
  main.globalAlpha = 0.75
  main.drawImage(surf.near, 0, 0, surf.main.width, surf.main.height)
  main.globalAlpha = 1
  main.drawImage(surf.glow, 0, 0)

  // White-hot node cores on top, crisp.
  main.setTransform(dpr, 0, 0, dpr, 0, 0)
  for (const n of layout.nodes.values()) {
    if (!visible(n)) continue
    const dim = traced !== null && !traced.nodes.has(n.id)
    const x = n.x * sc + view.tx
    const y = n.y * sc + view.ty
    const r = (n.kind === 'foundation' ? 1.1 : 1.4 + Math.min(2, n.weight * 0.35)) * Math.max(0.8, Math.min(1.4, sc * 1.2))
    main.fillStyle = rgba(CORE, dim ? 0.25 : 1)
    main.beginPath()
    main.arc(x, y, r, 0, Math.PI * 2)
    main.fill()
  }
  main.globalCompositeOperation = 'source-over'
  main.globalAlpha = 1
}

/** Size the four canvases to the element and device pixel ratio. */
export function sizeSurfaces(surf: Surfaces, w: number, h: number, dpr: number) {
  const W = Math.round(w * dpr)
  const H = Math.round(h * dpr)
  for (const c of [surf.main, surf.glow]) {
    if (c.width !== W || c.height !== H) {
      c.width = W
      c.height = H
    }
  }
  const nw = Math.max(1, Math.round(W / 3))
  const nh = Math.max(1, Math.round(H / 3))
  if (surf.near.width !== nw || surf.near.height !== nh) {
    surf.near.width = nw
    surf.near.height = nh
  }
  const fw = Math.max(1, Math.round(W / 9))
  const fh = Math.max(1, Math.round(H / 9))
  if (surf.far.width !== fw || surf.far.height !== fh) {
    surf.far.width = fw
    surf.far.height = fh
  }
}
