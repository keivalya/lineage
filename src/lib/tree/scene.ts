/**
 * Cinematic WebGL scene for the lineage tree (client only, loaded on demand).
 * Fibres twist helically around each relation with light pulses travelling from past to present;
 * the trunk is a braid of foundation models; restrained lighting keeps the model labels legible.
 */
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import type { TreeKind } from './graph'
import { foundationGrowth, smoothstep } from './growth'
import { bezier3, trunkAt, type SpaceEdge, type SpaceLayout, type V3 } from './space'

export interface Projected {
  x: number
  y: number
  depth: number
  visible: boolean
}

export interface SceneOptions {
  reducedMotion: boolean
  intro: boolean
  onFrame: (projected: Map<string, Projected>, years: { year: number; x: number; y: number; visible: boolean }[], w: number, h: number) => void
}

interface CamState {
  target: V3
  radius: number
  yaw: number
  pitch: number
}

type RGB = [number, number, number]
const CORE: RGB = [236, 246, 255]
const CYAN: RGB = [110, 214, 255]
const MAGENTA: RGB = [255, 112, 214]
export const KIND_RGB: Record<TreeKind, RGB> = {
  foundation: [178, 214, 255],
  vla: [92, 212, 255],
  wam: [255, 98, 214],
  policy: [172, 142, 255],
  latent: [104, 242, 212],
}

const lin = (c: RGB): [number, number, number] => {
  const col = new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace)
  return [col.r, col.g, col.b]
}
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const easeIntro = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
/** Responsive lift-off with a long, feathery deceleration (approx. cubic-bezier(0.22, 1, 0.36, 1)). */
const easeGlide = (t: number) => {
  const u = clamp(t, 0, 1)
  return 1 - Math.pow(1 - u, 4) * (1 - 0.18 * u)
}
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

// ── shaders ─────────────────────────────────────────────────────────
const FIBRE_VERT = /* glsl */ `
uniform float uTime;
uniform float uMotion;
uniform float uTaper;
attribute vec3 aTangent;
attribute vec4 aParams;
attribute vec4 aColor;
varying vec4 vColor;
varying float vPulse;
varying float vFog;
float wave(float u, float p) {
  return 0.55 * sin(u * 1.3 + p) + 0.3 * sin(u * 2.9 + 2.1 * p) + 0.15 * sin(u * 6.7 + 3.3 * p);
}
void main() {
  float t = aParams.x;
  float ph = aParams.y;
  float amp = aParams.z;
  float len = aParams.w;
  vec3 T = normalize(aTangent);
  vec3 up = abs(T.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 N1 = normalize(cross(T, up));
  vec3 N2 = cross(T, N1);
  float env = mix(1.0, 0.22 + 0.78 * pow(sin(3.14159 * t), 0.6), uTaper);
  float u = t * len * 2.6 + uTime * uMotion * 0.22;
  float a = ph + t * len * 0.9 + uTime * uMotion * 0.12;
  float r = amp * env * (0.65 + 0.35 * wave(u, ph));
  vec3 p = position + (N1 * cos(a) + N2 * sin(a)) * r;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vPulse = pow(0.5 + 0.5 * sin(t * len * 1.6 - uTime * uMotion * 1.4 + ph * 2.0), 14.0);
  // Near: gentle depth fade. Far: all the way to nothing, so the trunk never shows an end.
  vFog = clamp(1.15 - (-mv.z - 5.0) / 24.0, 0.12, 1.0) * smoothstep(64.0, 34.0, -mv.z);
  vColor = aColor;
}
`
const FIBRE_FRAG = /* glsl */ `
uniform float uDim;
uniform float uPulse;
varying vec4 vColor;
varying float vPulse;
varying float vFog;
void main() {
  float a = vColor.a * (0.68 + uPulse * vPulse * 0.72) * vFog * uDim;
  gl_FragColor = vec4(vColor.rgb, a);
}
`

const POINT_VERT = /* glsl */ `
uniform float uTime;
uniform float uMotion;
uniform float uPixelRatio;
attribute float aSize;
attribute vec4 aColor;
attribute float aState;
attribute vec4 aDrift;
varying vec4 vColor;
varying float vState;
varying float vFog;
void main() {
  vec3 p = position + aDrift.xyz * sin(uTime * uMotion * aDrift.w + position.x * 3.1);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float sDim = mix(0.76, 1.0, smoothstep(-1.0, 0.0, aState));
  float sHov = mix(1.0, 1.65, smoothstep(0.0, 1.0, aState));
  float sSel = mix(1.0, 1.42, smoothstep(1.0, 2.0, aState));
  float breathe = 1.0 + 0.055 * smoothstep(1.3, 2.0, aState) * sin(uTime * uMotion * 2.4);
  float s = aSize * sDim * sHov * sSel * breathe;
  gl_PointSize = s * uPixelRatio * (240.0 / max(0.5, -mv.z));
  vColor = aColor;
  vState = aState;
  vFog = clamp(1.15 - (-mv.z - 5.0) / 24.0, 0.15, 1.0) * smoothstep(64.0, 34.0, -mv.z);
}
`
const NODE_FRAG = /* glsl */ `
uniform float uTime;
uniform float uMotion;
varying vec4 vColor;
varying float vState;
varying float vFog;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c) * 2.0;
  if (d > 1.0) discard;
  float core = smoothstep(0.2, 0.0, d);
  float glow = exp(-d * d * 6.0) * 0.6;
  float selAmt = smoothstep(1.0, 2.0, vState);
  float flare = (exp(-abs(c.x) * 64.0) + exp(-abs(c.y) * 64.0)) * (1.0 - d) * 0.88 * selAmt;
  float dim = mix(0.22, 1.0, smoothstep(-1.0, 0.0, vState));
  vec3 col = mix(vColor.rgb, vec3(1.0), clamp(core + flare, 0.0, 1.0));
  gl_FragColor = vec4(col, (core + glow + flare) * vColor.a * dim * vFog);
}
`
const SPARK_FRAG = /* glsl */ `
uniform float uTime;
uniform float uMotion;
varying vec4 vColor;
varying float vState;
varying float vFog;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c) * 2.0;
  if (d > 1.0) discard;
  float tw = uMotion > 0.5 ? pow(0.5 + 0.5 * sin(uTime * (1.5 + vState) + vColor.a * 40.0), 4.0) : 0.6;
  gl_FragColor = vec4(vColor.rgb, exp(-d * d * 7.0) * tw * 0.5 * vFog);
}
`

// ── geometry ────────────────────────────────────────────────────────
type Mode = 'base' | 'highlight'

function fibreGeometry(edges: SpaceEdge[], mode: Mode): THREE.BufferGeometry {
  const pos: number[] = []
  const tan: number[] = []
  const par: number[] = []
  const col: number[] = []
  for (const e of edges) {
    const chord = Math.hypot(e.p3[0] - e.p0[0], e.p3[1] - e.p0[1], e.p3[2] - e.p0[2])
    const len = chord * 1.12
    const segs = clamp(Math.round(len * 11), 14, 90)
    const quiet = !e.primary
    if (mode === 'base' && quiet && e.cross && chord > 9) continue
    const n = mode === 'highlight' ? Math.round(6 + e.thickness * 1.6) : quiet ? 1 : Math.round(2 + e.thickness * 0.9)
    const amp = (e.cross ? 0.03 : 0.04 + e.thickness * 0.022) * (mode === 'highlight' ? 1.15 : 1)
    const pts: V3[] = []
    for (let i = 0; i <= segs; i++) pts.push(bezier3(e, i / segs))
    const tans: V3[] = pts.map((_, i) => {
      const a = pts[Math.max(0, i - 1)]!
      const b = pts[Math.min(segs, i + 1)]!
      return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    })
    const seed = hash(e.key)
    for (let s = 0; s < n; s++) {
      const core = s < Math.max(1, Math.round(n * 0.35))
      const rgb = lin(core ? CORE : s % 4 === 1 ? MAGENTA : s % 4 === 3 ? CYAN : KIND_RGB[e.kind])
      const alpha =
        mode === 'highlight'
          ? core ? 0.95 : 0.6
          : quiet ? (e.cross ? 0.035 : 0.055) : e.onTrunk ? (core ? 0.035 : 0.02) : core ? 0.27 : 0.14
      const phase = seed * 40 + s * 2.399
      const a = amp * (core ? 0.32 : 0.8 + (0.3 * ((s * 7) % 5)) / 4)
      for (let i = 0; i < segs; i++) {
        for (const j of [i, i + 1]) {
          const p = pts[j]!
          const t = tans[j]!
          pos.push(p[0], p[1], p[2])
          tan.push(t[0], t[1], t[2])
          par.push(j / segs, phase, a, len)
          col.push(rgb[0], rgb[1], rgb[2], alpha * (mode === 'base' ? smoothstep(0, 0.16, j / segs) * smoothstep(0, 0.16, 1 - j / segs) : 1))
        }
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aTangent', new THREE.Float32BufferAttribute(tan, 3))
  g.setAttribute('aParams', new THREE.Float32BufferAttribute(par, 4))
  g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 4))
  return g
}

function trunkGeometry(x0: number, x1: number, releases: number[]): THREE.BufferGeometry {
  const pos: number[] = []
  const tan: number[] = []
  const par: number[] = []
  const col: number[] = []
  const segs = 1600
  const len = x1 - x0
  const pts: V3[] = []
  for (let i = 0; i <= segs; i++) pts.push(trunkAt(x0 + (i / segs) * len))
  const growth = pts.map(p => foundationGrowth(p[0], releases))
  const strands = 26
  for (let s = 0; s < strands; s++) {
    const core = s < 6
    const rgb = lin(core ? CORE : s % 4 === 1 ? MAGENTA : s % 4 === 3 ? CYAN : KIND_RGB.foundation)
    const phase = s * 2.399
    const amp = core ? 0.05 : 0.11 + 0.08 * ((s * 5) % 7) / 6
    for (let i = 0; i < segs; i++) {
      for (const j of [i, i + 1]) {
        const p = pts[j]!
        const fade = Math.min(1, (j / segs) * 30, ((segs - j) / segs) * 30)
        const a = pts[Math.max(0, j - 1)]!
        const b = pts[Math.min(segs, j + 1)]!
        pos.push(p[0], p[1], p[2])
        tan.push(b[0] - a[0], b[1] - a[1], b[2] - a[2])
        const density = growth[j]!
        const activation = core ? 1 : smoothstep((s - 6) / 24, (s - 6) / 24 + 0.22, density)
        const width = 0.2 + 0.8 * Math.sqrt(density)
        par.push(j / segs, phase, amp * width, len * 0.35)
        col.push(rgb[0], rgb[1], rgb[2], (core ? 0.36 : 0.19) * fade * activation)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aTangent', new THREE.Float32BufferAttribute(tan, 3))
  g.setAttribute('aParams', new THREE.Float32BufferAttribute(par, 4))
  g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 4))
  return g
}

function pointsGeometry(items: { p: V3; size: number; rgb: RGB; alpha: number; drift: [number, number, number, number]; state?: number }[]) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(items.flatMap((x) => x.p), 3))
  g.setAttribute('aSize', new THREE.Float32BufferAttribute(items.map((x) => x.size), 1))
  g.setAttribute('aColor', new THREE.Float32BufferAttribute(items.flatMap((x) => [...lin(x.rgb), x.alpha]), 4))
  g.setAttribute('aState', new THREE.Float32BufferAttribute(items.map((x) => x.state ?? 0), 1))
  g.setAttribute('aDrift', new THREE.Float32BufferAttribute(items.flatMap((x) => x.drift), 4))
  return g
}

function backgroundTexture(): THREE.Texture {
  const c = document.createElement('canvas')
  c.width = 4
  c.height = 512
  const ctx = c.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 0, 512)
  g.addColorStop(0, '#02050e')
  g.addColorStop(0.48, '#0a1636')
  g.addColorStop(0.62, '#081230')
  g.addColorStop(1, '#02040b')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 4, 512)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// ── scene ───────────────────────────────────────────────────────────
export class LineageScene {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(36, 1, 0.1, 160)
  private composer: EffectComposer
  private bloom: UnrealBloomPass
  private fibreMat: THREE.ShaderMaterial
  private trunkMat: THREE.ShaderMaterial
  private highlightMat: THREE.ShaderMaterial
  private nodeMat: THREE.ShaderMaterial
  private sparkMat: THREE.ShaderMaterial
  private nodeGeo: THREE.BufferGeometry
  private highlight: THREE.LineSegments | null = null
  private highlightSignature = ''
  private targetFibreDim = 1
  private targetTrunkDim = 1
  private targetHighlightDim = 0
  private targetNodeState: Float32Array
  private currentNodeState: Float32Array
  private nodeIndex = new Map<string, number>()
  private projected = new Map<string, Projected>()
  private years: { year: number; x: number; y: number; visible: boolean }[]
  private cam: CamState
  private tween: { from: CamState; to: CamState; start: number; dur: number; arc: number; kind: 'intro' | 'glide'; awaitingFirstFrame?: boolean } | null = null
  private pointer = { x: 0, y: 0, sx: 0, sy: 0 }
  /** true while a model is hovered: the camera holds still so the target doesn't slide away */
  private hold = false
  private idleUntil = 0
  private drift = 0
  private w = 1
  private h = 1
  private start = performance.now()
  private lastNow = performance.now()
  private maxRadial = 2.5
  private dirty = true
  private v = new THREE.Vector3()
  private disposed = false

  constructor(
    canvas: HTMLCanvasElement,
    private layout: SpaceLayout,
    private opts: SceneOptions,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' })
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 0.92
    this.scene.background = backgroundTexture()
    // Built-in materials (the floor line) fade into the distance like the fibres do.
    this.scene.fog = new THREE.Fog(new THREE.Color('#050b1c'), 12, 34)

    const motion = opts.reducedMotion ? 0 : 1
    const common = { uTime: { value: 0 }, uMotion: { value: motion } }
    const fibreMaterial = (taper: number, dim: number, pulse: number) =>
      new THREE.ShaderMaterial({
        uniforms: { ...THREE.UniformsUtils.clone(common), uTaper: { value: taper }, uDim: { value: dim }, uPulse: { value: pulse } },
        vertexShader: FIBRE_VERT,
        fragmentShader: FIBRE_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    this.fibreMat = fibreMaterial(1, 1, 1.6)
    this.trunkMat = fibreMaterial(0, 1, 1.1)
    this.highlightMat = fibreMaterial(1, 1, 2.2)
    this.scene.add(new THREE.LineSegments(trunkGeometry(layout.trunk.x0, layout.trunk.x1, [...layout.nodes.values()].map(n => n.pos[0])), this.trunkMat))
    this.scene.add(new THREE.LineSegments(fibreGeometry(layout.edges, 'base'), this.fibreMat))

    const pointMat = (frag: string) =>
      new THREE.ShaderMaterial({
        uniforms: { ...THREE.UniformsUtils.clone(common), uPixelRatio: { value: 1 } },
        vertexShader: POINT_VERT,
        fragmentShader: frag,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })

    // Nodes.
    const nodes = [...layout.nodes.values()]
    nodes.forEach((n, i) => this.nodeIndex.set(n.id, i))
    this.maxRadial = Math.max(
      1.8,
      ...nodes.map((n) => {
        const [, cy, cz] = trunkAt(n.pos[0])
        return Math.hypot(n.pos[1] - cy, n.pos[2] - cz)
      }),
    )
    this.targetNodeState = new Float32Array(nodes.length)
    this.currentNodeState = new Float32Array(nodes.length)
    this.nodeGeo = pointsGeometry(
      nodes.map((n) => ({
        p: n.pos,
        size: n.onTrunk ? 0.9 : 1.3 + Math.min(1.4, n.weight * 0.3),
        rgb: KIND_RGB[n.kind],
        alpha: n.onTrunk ? 0.55 : 1,
        drift: [0, 0, 0, 0],
      })),
    )
    this.nodeMat = pointMat(NODE_FRAG)
    this.scene.add(new THREE.Points(this.nodeGeo, this.nodeMat))

    // Sparks around the bright fibres, and dust through the whole volume.
    const rand = seeded(0.31)
    const sparks: Parameters<typeof pointsGeometry>[0] = []
    for (const e of layout.edges) {
      if (!e.primary || e.onTrunk) continue
      const count = Math.round(Math.hypot(e.p3[0] - e.p0[0], e.p3[1] - e.p0[1]) * 7)
      for (let i = 0; i < count; i++) {
        const p = bezier3(e, rand())
        const r = 0.05 + rand() * 0.18
        const a = rand() * Math.PI * 2
        sparks.push({
          p: [p[0], p[1] + Math.cos(a) * r, p[2] + Math.sin(a) * r],
          size: 0.18 + rand() * 0.22,
          rgb: rand() > 0.55 ? KIND_RGB[e.kind] : CORE,
          alpha: rand(),
          drift: [0.03 * rand(), 0.05 * rand(), 0.03 * rand(), 0.3 + rand() * 0.6],
          state: rand() * 2,
        })
      }
    }
    for (let i = 0; i < 220; i++) {
      sparks.push({
        p: [(rand() - 0.5) * 30, (rand() - 0.5) * 12, -12 + rand() * 18],
        size: 0.08 + rand() * 0.12,
        rgb: rand() > 0.85 ? MAGENTA : [150, 190, 255],
        alpha: rand(),
        drift: [0.05, 0.12, 0.05, 0.05 + rand() * 0.1],
        state: rand() * 0.6,
      })
    }
    this.sparkMat = pointMat(SPARK_FRAG)
    this.scene.add(new THREE.Points(pointsGeometry(sparks), this.sparkMat))

    // A faint floor line with year ticks under the timeline.
    const floor: number[] = [layout.trunk.x0, -3.3, 0, layout.trunk.x1, -3.3, 0]
    for (const y of layout.years) floor.push(y.x, -3.3, 0, y.x, -3.08, 0)
    const floorGeo = new THREE.BufferGeometry()
    floorGeo.setAttribute('position', new THREE.Float32BufferAttribute(floor, 3))
    this.scene.add(new THREE.LineSegments(floorGeo, new THREE.LineBasicMaterial({ color: new THREE.Color(...lin([120, 160, 230])), transparent: true, opacity: 0.18 })))
    this.years = layout.years.map((y) => ({ year: y.year, x: 0, y: 0, visible: false }))

    // Post-processing.
    this.composer = new EffectComposer(this.renderer)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.24, 0.3, 0.3)
    this.composer.addPass(this.bloom)
    this.composer.addPass(new OutputPass())

    this.cam = this.overview(16 / 9)
    for (const n of nodes) this.projected.set(n.id, { x: 0, y: 0, depth: 0, visible: false })
    this.renderer.setAnimationLoop(() => this.frame())
  }

  // ── camera ──
  private modernFocus = true
  private introAwaitingFirstFrame = false

  private overview(aspect: number): CamState {
    if (aspect < 1.1) {
      const [a, b] = this.layout.focusSpan
      return { target: [(a + b) / 2 + 1, 0, 0], radius: Math.max(24, 14 / aspect), yaw: 0.15, pitch: 0.08 }
    }
    const [a, b] = this.layout.focusSpan
    return { target: [(a + b) / 2 + 2.5, 0.25, 0], radius: 12.8, yaw: 0.5, pitch: 0.13 }
  }

  private introStart(): CamState {
    const x = this.layout.focusSpan[0] + 0.8
    return { target: trunkAt(x), radius: this.w / this.h < 1.1 ? 5 : 3.4, yaw: 1.15, pitch: 0.05 }
  }

  get introPlaying(): boolean {
    return !!this.tween && this.tween.dur > 3000
  }

  private get isPortrait(): boolean {
    return this.w / this.h < 1.1
  }

  private camPosition(c: CamState, t: number): THREE.Vector3 {
    const d = this.opts.reducedMotion ? 0 : this.drift
    const yaw = c.yaw + d * 0.06 * Math.sin(t * 0.11) + this.pointer.sx * 0.035
    const pitch = c.pitch + d * 0.03 * Math.sin(t * 0.13 + 1) + this.pointer.sy * 0.022
    if (this.isPortrait) {
      return new THREE.Vector3(
        c.target[0] + c.radius * Math.sin(yaw),
        c.target[1] + c.radius * Math.cos(yaw) * Math.sin(pitch),
        c.target[2] + c.radius * Math.cos(yaw) * Math.cos(pitch),
      )
    }
    return new THREE.Vector3(
      c.target[0] + c.radius * Math.sin(yaw) * Math.cos(pitch),
      c.target[1] + c.radius * Math.sin(pitch),
      c.target[2] + c.radius * Math.cos(yaw) * Math.cos(pitch),
    )
  }

  private go(to: CamState, dur: number, arc = 0, kind: 'intro' | 'glide' = 'glide') {
    if (this.opts.reducedMotion || dur <= 0) {
      this.cam = to
      this.tween = null
    } else {
      this.tween = {
        from: { ...this.cam, target: [...this.cam.target] as V3 },
        to,
        start: performance.now(),
        dur: dur * 1000,
        arc,
        kind,
        awaitingFirstFrame: true,
      }
    }
    this.dirty = true
  }

  /** The user took over: hold the drift, and finish any intro quickly. */
  interact() {
    this.idleUntil = performance.now() + 6000
    if (this.tween && this.tween.dur > 3000) this.go(this.tween.to, 0.7)
    this.dirty = true
  }

  orbit(dx: number, dy: number) {
    this.modernFocus = false
    this.interact()
    this.tween = null
    if (this.isPortrait) {
      this.cam.pitch -= dx * 0.006
      this.cam.yaw = clamp(this.cam.yaw - dy * 0.0045, -0.95, 0.95)
    } else {
      this.cam.yaw -= dx * 0.005
      this.cam.pitch = clamp(this.cam.pitch + dy * 0.004, -0.95, 0.95)
    }
  }

  pan(dx: number, dy: number) {
    this.modernFocus = false
    this.interact()
    this.tween = null
    const k = this.cam.radius * 0.0011
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0)
    const up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1)
    const [lo, hi] = this.layout.span
    const nx = clamp(this.cam.target[0] - right.x * dx * k + up.x * dy * k, lo - 1.6, hi + 1.6)
    let ny = this.cam.target[1] - right.y * dx * k + up.y * dy * k
    let nz = this.cam.target[2] - right.z * dx * k + up.z * dy * k
    const [, cy, cz] = trunkAt(nx)
    const dyTrunk = ny - cy
    const dzTrunk = nz - cz
    const radial = Math.hypot(dyTrunk, dzTrunk)
    const limit = this.maxRadial + 0.6
    if (radial > limit) {
      const s = limit / radial
      ny = cy + dyTrunk * s
      nz = cz + dzTrunk * s
    }
    this.cam.target = [nx, ny, nz]
  }

  dolly(factor: number) {
    this.modernFocus = false
    this.interact()
    this.tween = null
    const maxRadius = this.overview(this.w / this.h).radius
    this.cam.radius = clamp(this.cam.radius * factor, 2.4, maxRadius)
  }

  setPointer(nx: number, ny: number) {
    if (this.hold || this.opts.reducedMotion) return
    this.pointer.x = clamp(nx, -1, 1)
    this.pointer.y = clamp(ny, -1, 1)
  }

  flyTo(id: string) {
    this.modernFocus = false
    const n = this.layout.nodes.get(id)
    if (!n) return
    this.interact()
    const dist = Math.hypot(n.pos[0] - this.cam.target[0], n.pos[1] - this.cam.target[1], n.pos[2] - this.cam.target[2])
    const targetRadius = Math.min(this.cam.radius, 5.4)
    const maxRadius = this.overview(this.w / this.h).radius
    const arc = Math.min(maxRadius - Math.max(this.cam.radius, targetRadius), Math.max(0, (dist - 2.2) * 0.16))
    const dur = clamp(0.85 + dist * 0.045, 0.85, 1.45)
    this.go({ target: [...n.pos] as V3, radius: targetRadius, yaw: this.cam.yaw, pitch: this.cam.pitch }, dur, arc, 'glide')
  }

  reset() {
    this.modernFocus = true
    this.interact()
    this.go(this.overview(this.w / this.h), 1.25, 0, 'glide')
  }

  // ── state ──
  setHighlight(edgeKeys: Set<string> | null, nodeIds: Set<string> | null, hovered: string | null, selected: string | null) {
    const nextSig = edgeKeys && edgeKeys.size ? [...edgeKeys].sort().join('\0') : ''
    if (nextSig !== this.highlightSignature) {
      this.highlightSignature = nextSig
      if (edgeKeys && edgeKeys.size) {
        if (this.highlight) {
          this.scene.remove(this.highlight)
          this.highlight.geometry.dispose()
          this.highlight = null
        }
        this.highlight = new THREE.LineSegments(fibreGeometry(this.layout.edges.filter((e) => edgeKeys.has(e.key)), 'highlight'), this.highlightMat)
        this.scene.add(this.highlight)
        this.highlightMat.uniforms.uDim!.value = this.opts.reducedMotion ? 1 : 0
        this.targetHighlightDim = 1
      } else {
        this.targetHighlightDim = 0
        if (this.opts.reducedMotion && this.highlight) {
          this.scene.remove(this.highlight)
          this.highlight.geometry.dispose()
          this.highlight = null
        }
      }
    }
    const dimmed = nodeIds !== null
    this.targetFibreDim = dimmed ? 0.18 : 1
    this.targetTrunkDim = dimmed ? 0.42 : 1
    if (this.opts.reducedMotion) {
      this.fibreMat.uniforms.uDim!.value = this.targetFibreDim
      this.trunkMat.uniforms.uDim!.value = this.targetTrunkDim
    }
    const state = this.nodeGeo.getAttribute('aState') as THREE.BufferAttribute
    for (const [id, i] of this.nodeIndex) {
      const target = id === selected ? 2 : id === hovered ? 1 : dimmed && !nodeIds!.has(id) ? -1 : 0
      this.targetNodeState[i] = target
      if (this.opts.reducedMotion) {
        this.currentNodeState[i] = target
        state.setX(i, target)
      }
    }
    if (this.opts.reducedMotion) state.needsUpdate = true
    this.hold = hovered !== null
    if (this.hold) {
      this.pointer.x = this.pointer.sx
      this.pointer.y = this.pointer.sy
      this.interact()
    }
    this.dirty = true
  }

  resize(w: number, h: number, dpr: number) {
    const first = this.w === 1
    const orientationChanged = (this.w / this.h < 1.1) !== (w / h < 1.1)
    this.w = Math.max(1, w)
    this.h = Math.max(1, h)
    const pr = Math.min(dpr, 1.75)
    this.renderer.setPixelRatio(pr)
    this.renderer.setSize(this.w, this.h, false)
    this.composer.setPixelRatio(pr)
    this.composer.setSize(this.w, this.h)
    this.bloom.resolution.set(this.w / 2, this.h / 2)
    // Portrait places time from top to bottom; SVG names remain upright.
    this.camera.up.set(this.w / this.h < 1.1 ? -1 : 0, this.w / this.h < 1.1 ? 0 : 1, 0)
    this.camera.aspect = this.w / this.h
    this.camera.updateProjectionMatrix()
    for (const m of [this.nodeMat, this.sparkMat]) m.uniforms.uPixelRatio!.value = pr
    if (first || orientationChanged) {
      this.modernFocus = true
      const home = this.overview(this.w / this.h)
      if (first && this.opts.intro && !this.opts.reducedMotion) {
        this.cam = this.introStart()
        this.tween = { from: this.introStart(), to: home, start: performance.now(), dur: 4400, arc: 0, kind: 'intro', awaitingFirstFrame: true }
        this.introAwaitingFirstFrame = true
      } else { this.cam = home; this.tween = null }
    }
    this.dirty = true
  }

  private frame() {
    if (this.disposed) return
    if (typeof document !== 'undefined' && (document.hidden || document.querySelector('dialog[open]'))) return
    const now = performance.now()
    const dt = clamp((now - this.lastNow) / 1000, 0.001, 0.05)
    this.lastNow = now
    const t = (now - this.start) / 1000
    const animating = !this.opts.reducedMotion
    if (!animating && !this.dirty && !this.tween) return

    const startingIntro = this.introAwaitingFirstFrame && this.introPlaying
    if (this.tween?.awaitingFirstFrame) {
      this.tween.start = now
      this.tween.awaitingFirstFrame = false
    }
    if (this.tween) {
      const raw = clamp((now - this.tween.start) / this.tween.dur, 0, 1)
      const k = this.tween.kind === 'intro' ? easeIntro(raw) : easeGlide(raw)
      const { from, to, arc } = this.tween
      const maxRadius = this.overview(this.w / this.h).radius
      const arcBoost = arc > 0 ? Math.sin(Math.PI * raw) * arc : 0
      this.cam = {
        target: [0, 1, 2].map((i) => from.target[i]! + (to.target[i]! - from.target[i]!) * k) as V3,
        radius: Math.min(maxRadius, from.radius + (to.radius - from.radius) * k + arcBoost),
        yaw: from.yaw + (to.yaw - from.yaw) * k,
        pitch: from.pitch + (to.pitch - from.pitch) * k,
      }
      if (raw >= 1) this.tween = null
    }

    if (animating) {
      const fadeAlpha = 1 - Math.exp(-7.5 * dt)
      const hiAlpha = 1 - Math.exp(-6.5 * dt)
      const nodeAlpha = 1 - Math.exp(-9.5 * dt)
      const fDim = this.fibreMat.uniforms.uDim!.value as number
      if (Math.abs(fDim - this.targetFibreDim) > 0.001) {
        this.fibreMat.uniforms.uDim!.value = fDim + (this.targetFibreDim - fDim) * fadeAlpha
      } else {
        this.fibreMat.uniforms.uDim!.value = this.targetFibreDim
      }
      const tDim = this.trunkMat.uniforms.uDim!.value as number
      if (Math.abs(tDim - this.targetTrunkDim) > 0.001) {
        this.trunkMat.uniforms.uDim!.value = tDim + (this.targetTrunkDim - tDim) * fadeAlpha
      } else {
        this.trunkMat.uniforms.uDim!.value = this.targetTrunkDim
      }
      if (this.highlight) {
        const hDim = this.highlightMat.uniforms.uDim!.value as number
        if (Math.abs(hDim - this.targetHighlightDim) > 0.004) {
          this.highlightMat.uniforms.uDim!.value = hDim + (this.targetHighlightDim - hDim) * hiAlpha
        } else {
          this.highlightMat.uniforms.uDim!.value = this.targetHighlightDim
          if (this.targetHighlightDim === 0) {
            this.scene.remove(this.highlight)
            this.highlight.geometry.dispose()
            this.highlight = null
          }
        }
      }
      const state = this.nodeGeo.getAttribute('aState') as THREE.BufferAttribute
      let changed = false
      for (let i = 0; i < this.targetNodeState.length; i++) {
        const cur = this.currentNodeState[i]!
        const tgt = this.targetNodeState[i]!
        const diff = tgt - cur
        if (Math.abs(diff) > 0.002) {
          const next = cur + diff * nodeAlpha
          this.currentNodeState[i] = next
          state.setX(i, next)
          changed = true
        } else if (cur !== tgt) {
          this.currentNodeState[i] = tgt
          state.setX(i, tgt)
          changed = true
        }
      }
      if (changed) state.needsUpdate = true
    }

    const driftGoal = now > this.idleUntil && !this.tween && !this.hold ? 1 : 0
    this.drift += (driftGoal - this.drift) * (1 - Math.exp(-(driftGoal ? 0.65 : 7.5) * dt))
    const ptrAlpha = 1 - Math.exp(-3.2 * dt)
    this.pointer.sx += (this.pointer.x - this.pointer.sx) * ptrAlpha
    this.pointer.sy += (this.pointer.y - this.pointer.sy) * ptrAlpha

    this.camera.position.copy(this.camPosition(this.cam, t))
    this.camera.lookAt(this.cam.target[0], this.cam.target[1], this.cam.target[2])
    this.camera.updateMatrixWorld()

    for (const m of [this.fibreMat, this.trunkMat, this.highlightMat, this.nodeMat, this.sparkMat]) m.uniforms.uTime!.value = t
    this.composer.render()
    if (startingIntro) {
      if (this.tween) this.tween.start = performance.now()
      this.introAwaitingFirstFrame = false
    }
    this.dirty = false

    // Project nodes and year ticks for the HTML overlay.
    for (const n of this.layout.nodes.values()) {
      const p = this.projected.get(n.id)!
      this.v.set(n.pos[0], n.pos[1], n.pos[2]).project(this.camera)
      p.x = (this.v.x + 1) * 0.5 * this.w
      p.y = (1 - this.v.y) * 0.5 * this.h
      const c = this.camera.position
      p.depth = Math.hypot(c.x - n.pos[0], c.y - n.pos[1], c.z - n.pos[2])
      p.visible = (!this.modernFocus || n.pos[0] >= this.layout.focusSpan[0]) && this.v.z < 1 && p.x > -40 && p.x < this.w + 40 && p.y > -40 && p.y < this.h + 40
    }
    this.layout.years.forEach((y, i) => {
      this.v.set(y.x, -3.55, 0).project(this.camera)
      const out = this.years[i]!
      out.x = (this.v.x + 1) * 0.5 * this.w
      out.y = (1 - this.v.y) * 0.5 * this.h
      out.visible = (!this.modernFocus || y.year >= 2019) && this.v.z < 1 && out.x > 0 && out.x < this.w && out.y > 0 && out.y < this.h
    })
    this.opts.onFrame(this.projected, this.years, this.w, this.h)
  }

  dispose() {
    this.disposed = true
    this.renderer.setAnimationLoop(null)
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh
      m.geometry?.dispose()
      const mat = m.material as THREE.Material | THREE.Material[] | undefined
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose())
      else mat?.dispose()
    })
    this.composer.dispose()
    this.renderer.dispose()
  }
}

/** True when the browser can create a WebGL2 context. */
export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!c.getContext('webgl2')
  } catch {
    return false
  }
}
