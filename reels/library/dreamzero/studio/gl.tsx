/**
 * Screen-space light for the DreamZero reel (adapted from the OpenVLA-OFT reel's Ink, kept with this
 * reel so reels stay independent). The world is projected on the CPU (geometry.ts) and drawn into
 * per-frame buffers on the shared FlatStage: 1 px hairlines, thick mitred strokes (triangles) and
 * soft points, all additive, so dense structure glows where it overlaps and light comes from the
 * subject. One Ink is three draw calls; the reel uses a back Ink, a dark occluding sheet and a front
 * Ink, seven draw calls in all however many lines and beads a frame holds.
 *
 * Keep-out: anything below KEEP_FROM px fades to nothing at KEEP_TO px, so the world never reaches
 * the caption band (CAPTION.top is 1346 px) and leaves clear space above it; anything above TOP_TO px fades out by TOP_FROM px, so
 * it never runs into the header.
 */
import React, { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'

export type Rgb = [number, number, number]
export type P2 = [number, number]

export const KEEP_FROM = 1256
export const KEEP_TO = 1288
export const TOP_FROM = 372
export const TOP_TO = 420
export const keep = (y: number) => {
  const b = y <= KEEP_FROM ? 1 : y >= KEEP_TO ? 0 : 1 - (y - KEEP_FROM) / (KEEP_TO - KEEP_FROM)
  const t = y >= TOP_TO ? 1 : y <= TOP_FROM ? 0 : (y - TOP_FROM) / (TOP_TO - TOP_FROM)
  return b * t
}

const SEG_CAP = 90000
const TRI_CAP = 40000 // vertices / 3
const PT_CAP = 12000

const sx = (x: number) => (x - 540) / 120
const sy = (y: number) => (960 - y) / 120

export function hexRgb(c: string): Rgb {
  const n = parseInt(c.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
export const mixc = (a: Rgb, b: Rgb, u: number): Rgb => {
  const k = Math.min(1, Math.max(0, u))
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}

/** One frame's worth of light. */
export class Ink {
  seg = new Float32Array(SEG_CAP * 6)
  segC = new Float32Array(SEG_CAP * 6)
  ns = 0
  tri = new Float32Array(TRI_CAP * 9)
  triC = new Float32Array(TRI_CAP * 9)
  nt = 0
  pt = new Float32Array(PT_CAP * 3)
  ptC = new Float32Array(PT_CAP * 3)
  ptS = new Float32Array(PT_CAP)
  np = 0
  /** Global multiplier (fades a whole layer). */
  constructor(public gain = 1) {}

  /**
   * A 1 px line from a to b, intensity i0 at a and i1 at b. Lines are cut where they cross the
   * keep-out bands, so the fade is exact and a long line cannot carry light into the captions.
   */
  line(a: P2, b: P2, c: Rgb, i0: number, i1 = i0, c1: Rgb = c) {
    if (i0 <= 0.003 && i1 <= 0.003) return
    const dy = b[1] - a[1]
    const lo = Math.min(a[1], b[1])
    const hi = Math.max(a[1], b[1])
    if (hi <= TOP_FROM || lo >= KEEP_TO) return
    const cuts = [0, 1]
    if (Math.abs(dy) > 1e-6) for (const y of [TOP_FROM, TOP_TO, KEEP_FROM, KEEP_TO]) if (y > lo && y < hi) cuts.push((y - a[1]) / dy)
    if (cuts.length === 2 && lo >= TOP_TO && hi <= KEEP_FROM) return this.raw(a, b, c, i0, i1, c1)
    cuts.sort((x, y) => x - y)
    for (let k = 0; k < cuts.length - 1; k++) {
      const t0 = cuts[k]
      const t1 = cuts[k + 1]
      if (t1 - t0 < 1e-6) continue
      const pa: P2 = [a[0] + (b[0] - a[0]) * t0, a[1] + dy * t0]
      const pb: P2 = [a[0] + (b[0] - a[0]) * t1, a[1] + dy * t1]
      const my = (pa[1] + pb[1]) / 2
      if (my <= TOP_FROM || my >= KEEP_TO) continue
      this.raw(pa, pb, mixc(c, c1, t0), i0 + (i1 - i0) * t0, i0 + (i1 - i0) * t1, mixc(c, c1, t1))
    }
  }
  private raw(a: P2, b: P2, c: Rgb, i0: number, i1: number, c1: Rgb) {
    if (this.ns >= SEG_CAP) return
    i0 *= keep(a[1]) * this.gain
    i1 *= keep(b[1]) * this.gain
    if (i0 <= 0.003 && i1 <= 0.003) return
    const o = this.ns * 6
    const p = this.seg
    const q = this.segC
    p[o] = sx(a[0]); p[o + 1] = sy(a[1]); p[o + 2] = 0; p[o + 3] = sx(b[0]); p[o + 4] = sy(b[1]); p[o + 5] = 0
    q[o] = c[0] * i0; q[o + 1] = c[1] * i0; q[o + 2] = c[2] * i0; q[o + 3] = c1[0] * i1; q[o + 4] = c1[1] * i1; q[o + 5] = c1[2] * i1
    this.ns++
  }
  /** A polyline of 1 px segments at one colour and intensity. */
  poly(pts: P2[], c: Rgb, i: number, closed = false) {
    for (let k = 0; k < pts.length - 1; k++) this.line(pts[k], pts[k + 1], c, i)
    if (closed && pts.length > 2) this.line(pts[pts.length - 1], pts[0], c, i)
  }
  dashed(a: P2, b: P2, c: Rgb, inten: number, dash = 7, gap = 6) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (L < 1) return
    const n = Math.max(1, Math.floor(L / (dash + gap)))
    for (let k = 0; k < n; k++) {
      const u0 = (k * (dash + gap)) / L
      const u1 = Math.min(1, (k * (dash + gap) + dash) / L)
      this.line([a[0] + (b[0] - a[0]) * u0, a[1] + (b[1] - a[1]) * u0], [a[0] + (b[0] - a[0]) * u1, a[1] + (b[1] - a[1]) * u1], c, inten)
    }
  }
  /** A dashed thick stroke (dashes of `dash` px with `gap` px between). */
  dashedStroke(a: P2, b: P2, c: Rgb, inten: number, width = 3, dash = 12, gap = 9) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (L < 1) return
    const n = Math.max(1, Math.floor(L / (dash + gap)))
    for (let k = 0; k < n; k++) {
      const u0 = (k * (dash + gap)) / L
      const u1 = Math.min(1, (k * (dash + gap) + dash) / L)
      this.stroke([[a[0] + (b[0] - a[0]) * u0, a[1] + (b[1] - a[1]) * u0], [a[0] + (b[0] - a[0]) * u1, a[1] + (b[1] - a[1]) * u1]], width, () => inten, () => c)
    }
  }
  private vert(x: number, y: number, c: Rgb, i: number) {
    const o = this.nt * 3
    this.tri[o] = sx(x); this.tri[o + 1] = sy(y); this.tri[o + 2] = 0
    const k = i * keep(y) * this.gain
    this.triC[o] = c[0] * k; this.triC[o + 1] = c[1] * k; this.triC[o + 2] = c[2] * k
    this.nt++
  }
  /** A thick stroke with mitred joins (no overlaps, so additive light stays even). */
  stroke(pts: P2[], width: number, inten: (u: number) => number, color: (u: number) => Rgb) {
    const n = pts.length
    if (n < 2 || this.nt + (n - 1) * 6 >= TRI_CAP * 3) return
    const L: P2[] = []
    const R: P2[] = []
    for (let k = 0; k < n; k++) {
      const a = pts[Math.max(0, k - 1)]
      const b = pts[Math.min(n - 1, k + 1)]
      let dx = b[0] - a[0]
      let dy = b[1] - a[1]
      const d = Math.hypot(dx, dy) || 1
      dx /= d
      dy /= d
      let nx = -dy
      let ny = dx
      if (k > 0 && k < n - 1) {
        const ex = pts[k][0] - pts[k - 1][0]
        const ey = pts[k][1] - pts[k - 1][1]
        const e = Math.hypot(ex, ey) || 1
        const m = Math.abs(nx * (-ey / e) + ny * (ex / e))
        const sc = Math.min(2.5, 1 / Math.max(0.4, m))
        nx *= sc
        ny *= sc
      }
      const w = width / 2
      L.push([pts[k][0] + nx * w, pts[k][1] + ny * w])
      R.push([pts[k][0] - nx * w, pts[k][1] - ny * w])
    }
    for (let k = 0; k < n - 1; k++) {
      const u0 = k / (n - 1)
      const u1 = (k + 1) / (n - 1)
      const i0 = inten(u0)
      const i1 = inten(u1)
      if (i0 <= 0.003 && i1 <= 0.003) continue
      const c0 = color(u0)
      const c1 = color(u1)
      this.vert(L[k][0], L[k][1], c0, i0); this.vert(R[k][0], R[k][1], c0, i0); this.vert(L[k + 1][0], L[k + 1][1], c1, i1)
      this.vert(R[k][0], R[k][1], c0, i0); this.vert(R[k + 1][0], R[k + 1][1], c1, i1); this.vert(L[k + 1][0], L[k + 1][1], c1, i1)
    }
  }
  /** A filled convex polygon (fan from the first corner). */
  fill(pts: P2[], col: Rgb, i: number) {
    if (i <= 0.003 || pts.length < 3 || this.nt + (pts.length - 2) * 3 >= TRI_CAP * 3) return
    for (let k = 1; k < pts.length - 1; k++) {
      this.vert(pts[0][0], pts[0][1], col, i); this.vert(pts[k][0], pts[k][1], col, i); this.vert(pts[k + 1][0], pts[k + 1][1], col, i)
    }
  }
  /** A soft point of light, `size` px across. */
  point(p: P2, size: number, c: Rgb, i: number) {
    if (this.np >= PT_CAP) return
    i *= keep(p[1]) * this.gain
    if (i <= 0.003 || size <= 0.2) return
    const o = this.np * 3
    this.pt[o] = sx(p[0]); this.pt[o + 1] = sy(p[1]); this.pt[o + 2] = 0
    this.ptC[o] = c[0] * i; this.ptC[o + 1] = c[1] * i; this.ptC[o + 2] = c[2] * i
    this.ptS[this.np] = size
    this.np++
  }
}

function useDyn(cap: number, item: number) {
  return useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cap * item * 3), 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cap * item * 3), 3))
    return g
  }, [cap, item])
}
function upload(g: THREE.BufferGeometry, pos: Float32Array, col: Float32Array, n: number) {
  const p = g.getAttribute('position') as THREE.BufferAttribute
  const c = g.getAttribute('color') as THREE.BufferAttribute
  ;(p.array as Float32Array).set(pos.subarray(0, n * 3))
  ;(c.array as Float32Array).set(col.subarray(0, n * 3))
  p.needsUpdate = true
  c.needsUpdate = true
  g.setDrawRange(0, n)
}

const POINT_VS = `
attribute float size;
attribute vec3 color;
varying vec3 vColor;
void main() {
  vColor = color;
  gl_PointSize = size;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`
const POINT_FS = `
varying vec3 vColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d2 = dot(c, c) * 4.0;
  if (d2 > 1.0) discard;
  float a = exp(-d2 * 6.0) + 0.7 * exp(-d2 * 40.0);
  gl_FragColor = vec4(vColor * a, 1.0);
}`

/** Draws one Ink: strokes and fills, hairlines, then points. `base` orders it among other layers. */
export const InkLayer: React.FC<{ ink: Ink; base?: number }> = ({ ink, base = 1 }) => {
  const segs = useDyn(SEG_CAP, 2)
  const tris = useDyn(TRI_CAP, 3)
  const { pts, pmat } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PT_CAP * 3), 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(PT_CAP * 3), 3))
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(PT_CAP), 1))
    const m = new THREE.ShaderMaterial({ vertexShader: POINT_VS, fragmentShader: POINT_FS, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })
    return { pts: g, pmat: m }
  }, [])
  useLayoutEffect(() => {
    upload(segs, ink.seg, ink.segC, ink.ns * 2)
    upload(tris, ink.tri, ink.triC, ink.nt)
    const p = pts.getAttribute('position') as THREE.BufferAttribute
    const c = pts.getAttribute('color') as THREE.BufferAttribute
    const s = pts.getAttribute('size') as THREE.BufferAttribute
    ;(p.array as Float32Array).set(ink.pt.subarray(0, ink.np * 3))
    ;(c.array as Float32Array).set(ink.ptC.subarray(0, ink.np * 3))
    ;(s.array as Float32Array).set(ink.ptS.subarray(0, ink.np))
    p.needsUpdate = true
    c.needsUpdate = true
    s.needsUpdate = true
    pts.setDrawRange(0, ink.np)
  })
  useLayoutEffect(
    () => () => {
      segs.dispose()
      tris.dispose()
      pts.dispose()
      pmat.dispose()
    },
    [segs, tris, pts, pmat],
  )
  return (
    <>
      <mesh geometry={tris} frustumCulled={false} renderOrder={base}>
        <meshBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <lineSegments geometry={segs} frustumCulled={false} renderOrder={base + 1}>
        <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} />
      </lineSegments>
      <points geometry={pts} material={pmat} frustumCulled={false} renderOrder={base + 2} />
    </>
  )
}

/** Dark polygons (normal blending) that hide the light drawn before them: a sheet's dark glass. */
export const Occluder: React.FC<{ polys: P2[][]; color: string; opacity: number; base?: number }> = ({ polys, color, opacity, base = 4 }) => {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 30 * 3), 3))
    return g
  }, [])
  useLayoutEffect(() => {
    const p = geometry.getAttribute('position') as THREE.BufferAttribute
    const a = p.array as Float32Array
    let o = 0
    for (const poly of polys.slice(0, 8)) {
      for (let k = 1; k < Math.min(poly.length - 1, 11); k++) {
        for (const q of [poly[0], poly[k], poly[k + 1]]) {
          a[o++] = sx(q[0])
          a[o++] = sy(q[1])
          a[o++] = 0
        }
      }
    }
    p.needsUpdate = true
    geometry.setDrawRange(0, o / 3)
  })
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} frustumCulled={false} renderOrder={base}>
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} depthTest={false} side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
  )
}
