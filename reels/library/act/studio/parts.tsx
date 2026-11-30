/**
 * Three.js parts for the ACT reel: line fields whose colours change per frame, thick lines revealed
 * by segment count, camera-facing dots, the block with its hole, the peg in its gripper, the floor
 * grid and the camera rig. Geometry is built once; each frame only rewrites colours, counts and poses.
 */
import { useThree } from '@react-three/fiber'
import { H, W } from '@lineage/layout'
import React, { useEffect, useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import { Line2 } from 'three/examples/jsm/lines/Line2.js'
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { BLOCK, HOLE, PEG, type V3 } from './geometry'

export type Rgb = [number, number, number]

/** Many 1-px polylines in one draw call; `color(line, point)` is called every frame (additive, so black hides). */
export const LineField: React.FC<{ lines: V3[][]; color: (li: number, i: number) => Rgb }> = ({ lines, color }) => {
  const { geometry, index } = useMemo(() => {
    let n = 0
    for (const l of lines) n += Math.max(0, l.length - 1)
    const pos = new Float32Array(n * 6)
    const index = new Int32Array(n * 2) // (line, point) per segment
    let o = 0
    lines.forEach((l, li) => {
      for (let i = 0; i < l.length - 1; i++) {
        pos.set(l[i], o * 6)
        pos.set(l[i + 1], o * 6 + 3)
        index[o * 2] = li
        index[o * 2 + 1] = i
        o++
      }
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 6), 3))
    return { geometry: g, index }
  }, [lines])
  useEffect(() => () => geometry.dispose(), [geometry])
  useLayoutEffect(() => {
    const attr = geometry.getAttribute('color') as THREE.BufferAttribute
    const arr = attr.array as Float32Array
    const segs = index.length / 2
    for (let s = 0; s < segs; s++) {
      const li = index[s * 2]
      const i = index[s * 2 + 1]
      const c0 = color(li, i)
      const c1 = color(li, i + 1)
      arr[s * 6] = c0[0]; arr[s * 6 + 1] = c0[1]; arr[s * 6 + 2] = c0[2]
      arr[s * 6 + 3] = c1[0]; arr[s * 6 + 4] = c1[1]; arr[s * 6 + 5] = c1[2]
    }
    attr.needsUpdate = true
  })
  return (
    <lineSegments geometry={geometry} frustumCulled={false}>
      <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </lineSegments>
  )
}

/**
 * A thick polyline (screen-space width) drawn up to `upto` points. `colors` (memoised by the
 * caller, one rgb per point) gives a gradient; otherwise `color` is used.
 */
export const Ribbon: React.FC<{ points: V3[]; upto?: number; color?: string; colors?: Float32Array; width?: number; opacity?: number; additive?: boolean }> = ({ points, upto, color = '#ffffff', colors, width = 3, opacity = 1, additive = false }) => {
  const line = useMemo(() => {
    const geom = new LineGeometry()
    geom.setPositions(points.flat())
    const mat = new LineMaterial({ color: colors ? 0xffffff : new THREE.Color(color).getHex(), linewidth: width, transparent: true, worldUnits: false, toneMapped: false, depthWrite: false })
    if (colors) {
      geom.setColors(colors)
      mat.vertexColors = true
    }
    if (additive) mat.blending = THREE.AdditiveBlending
    mat.resolution.set(W, H)
    const l = new Line2(geom, mat)
    l.frustumCulled = false
    return l
  }, [points, colors, color, width, additive])
  useEffect(
    () => () => {
      line.geometry.dispose()
      ;(line.material as THREE.Material).dispose()
    },
    [line],
  )
  useLayoutEffect(() => {
    const n = points.length - 1
    const k = upto === undefined ? n : Math.max(0, Math.min(n, Math.floor(upto)))
    ;(line.geometry as LineGeometry).instanceCount = k
    line.visible = k > 0 && opacity > 0.002
    ;(line.material as LineMaterial).opacity = Math.min(1, opacity)
  })
  return <primitive object={line} />
}

/** Thick separate segments (pairs of points), e.g. edges. */
export const Edges: React.FC<{ segments: V3[]; color: string; width?: number; opacity?: number }> = ({ segments, color, width = 2, opacity = 1 }) => {
  const obj = useMemo(() => {
    const geom = new LineSegmentsGeometry()
    geom.setPositions(segments.flat())
    const mat = new LineMaterial({ color: new THREE.Color(color).getHex(), linewidth: width, transparent: true, worldUnits: false, toneMapped: false })
    mat.resolution.set(W, H)
    const l = new LineSegments2(geom, mat)
    l.frustumCulled = false
    return l
  }, [segments, color, width])
  useEffect(
    () => () => {
      obj.geometry.dispose()
      ;(obj.material as THREE.Material).dispose()
    },
    [obj],
  )
  useLayoutEffect(() => {
    ;(obj.material as LineMaterial).opacity = opacity
    obj.visible = opacity > 0.002
  })
  return <primitive object={obj} />
}

/** Camera-facing discs; `get(i)` gives position, radius (world units) and premultiplied colour, or null to hide. */
export const Dots: React.FC<{ count: number; get: (i: number) => { p: V3; r: number; c: Rgb } | null; additive?: boolean }> = ({ count, get, additive = true }) => {
  const camera = useThree((s) => s.camera)
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }), count)
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3)
    m.frustumCulled = false
    return m
  }, [count, additive])
  useEffect(
    () => () => {
      mesh.geometry.dispose()
      ;(mesh.material as THREE.Material).dispose()
      mesh.dispose()
    },
    [mesh],
  )
  useLayoutEffect(() => {
    const q = camera.quaternion
    const mat = new THREE.Matrix4()
    const pos = new THREE.Vector3()
    const scl = new THREE.Vector3()
    const col = new THREE.Color()
    for (let i = 0; i < count; i++) {
      const d = get(i)
      if (!d || d.r <= 0) {
        scl.set(0, 0, 0)
        mat.compose(pos.set(0, -50, 0), q, scl)
        mesh.setMatrixAt(i, mat)
        mesh.setColorAt(i, col.setRGB(0, 0, 0))
        continue
      }
      mat.compose(pos.set(d.p[0], d.p[1], d.p[2]), q, scl.set(d.r, d.r, d.r))
      mesh.setMatrixAt(i, mat)
      mesh.setColorAt(i, col.setRGB(d.c[0], d.c[1], d.c[2]))
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  })
  return <primitive object={mesh} />
}

/** A camera-facing ring (decision flash or a mark), radius in world units. */
export const Ring: React.FC<{ at: V3; r: number; color: string; width?: number; opacity?: number }> = ({ at, r, color, width = 2.5, opacity = 1 }) => {
  const camera = useThree((s) => s.camera)
  const pts = useMemo(() => Array.from({ length: 65 }, (_, i) => [Math.cos((2 * Math.PI * i) / 64), Math.sin((2 * Math.PI * i) / 64), 0] as V3), [])
  const group = useMemo(() => new THREE.Group(), [])
  useLayoutEffect(() => {
    group.position.set(at[0], at[1], at[2])
    group.quaternion.copy(camera.quaternion)
    group.scale.setScalar(Math.max(1e-4, r))
    group.visible = opacity > 0.002 && r > 0
  })
  return (
    <primitive object={group}>
      <Ribbon points={pts} color={color} width={width} opacity={opacity} />
    </primitive>
  )
}

// ----- the block with its hole -----------------------------------------------------------------------
const FACE = { top: '#151B2B', front: '#0C111D', side: '#090D17', inner: '#05070C' }

function shadedBox(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0)
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z (4 vertices each)
  const order = [FACE.side, FACE.side, FACE.top, FACE.inner, FACE.front, FACE.front]
  const cols = new Float32Array(24 * 3)
  order.forEach((hex, f) => {
    const c = new THREE.Color(hex)
    for (let v = 0; v < 4; v++) cols.set([c.r, c.g, c.b], (f * 4 + v) * 3)
  })
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3))
  return g
}

export const Block: React.FC<{ edge: string; glow?: number; opacity?: number }> = ({ edge, glow = 0, opacity = 1 }) => {
  const { x0, x1, z0, z1, top } = BLOCK
  const r = HOLE.r
  const geoms = useMemo(
    () => [
      shadedBox(x0, HOLE.x - r, 0, top, z0, z1),
      shadedBox(HOLE.x + r, x1, 0, top, z0, z1),
      shadedBox(HOLE.x - r, HOLE.x + r, 0, top, z0, HOLE.z - r),
      shadedBox(HOLE.x - r, HOLE.x + r, 0, top, HOLE.z + r, z1),
      shadedBox(HOLE.x - r, HOLE.x + r, 0, HOLE.bottom, HOLE.z - r, HOLE.z + r),
    ],
    [x0, x1, z0, z1, top, r],
  )
  const edges = useMemo(() => {
    const s: V3[] = []
    const box = (a: V3, b: V3) => {
      const [ax, ay, az] = a
      const [bx, by, bz] = b
      const c: V3[] = [[ax, ay, az], [bx, ay, az], [bx, ay, bz], [ax, ay, bz], [ax, by, az], [bx, by, az], [bx, by, bz], [ax, by, bz]]
      for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) s.push(c[i], c[j])
    }
    box([x0, 0, z0], [x1, top, z1])
    // the hole: rim and the two inner corners at the back, visible from the front
    const y = top + 0.002
    const rim: V3[] = [[HOLE.x - r, y, HOLE.z - r], [HOLE.x + r, y, HOLE.z - r], [HOLE.x + r, y, HOLE.z + r], [HOLE.x - r, y, HOLE.z + r]]
    for (let i = 0; i < 4; i++) s.push(rim[i], rim[(i + 1) % 4])
    s.push([HOLE.x - r, top, HOLE.z - r], [HOLE.x - r, top - 0.22, HOLE.z - r], [HOLE.x + r, top, HOLE.z - r], [HOLE.x + r, top - 0.22, HOLE.z - r])
    return s
  }, [x0, x1, z0, z1, top, r])
  return (
    <group>
      {geoms.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshBasicMaterial vertexColors toneMapped={false} polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} transparent={opacity < 1} opacity={opacity} />
        </mesh>
      ))}
      <Edges segments={edges} color={edge} width={1.6 + 2.5 * glow} opacity={(0.75 + 0.25 * glow) * opacity} />
    </group>
  )
}

/** The peg (tip at the group origin) held by a two-finger gripper. */
export const Peg: React.FC<{ at: V3; color: string; grip: string; opacity?: number }> = ({ at, color, grip, opacity = 1 }) => {
  const group = useMemo(() => new THREE.Group(), [])
  const gripper = useMemo(() => {
    const top = PEG.len + 0.02
    const w = PEG.r + 0.015
    const f = 0.055
    const palm = 0.15
    const rect = (x0: number, y0: number, x1: number, y1: number): V3[] => [[x0, y0, 0], [x1, y0, 0], [x1, y0, 0], [x1, y1, 0], [x1, y1, 0], [x0, y1, 0], [x0, y1, 0], [x0, y0, 0]]
    return [
      ...rect(-w - f, PEG.len * 0.5, -w, top), // fingers
      ...rect(w, PEG.len * 0.5, w + f, top),
      ...rect(-w - f - 0.05, top, w + f + 0.05, top + palm), // palm
      [0, top + palm, 0], [0, top + palm + 0.32, 0], // wrist
    ] as V3[]
  }, [])
  useLayoutEffect(() => {
    group.position.set(at[0], at[1], at[2])
    group.visible = opacity > 0.002
  })
  return (
    <primitive object={group}>
      <mesh position={[0, PEG.len / 2, 0]}>
        <cylinderGeometry args={[PEG.r, PEG.r, PEG.len, 24]} />
        <meshBasicMaterial color={color} toneMapped={false} transparent={opacity < 1} opacity={opacity} />
      </mesh>
      <Edges segments={gripper} color={grip} width={2.2} opacity={opacity} />
    </primitive>
  )
}

/** A faint floor grid on the table plane that fades with distance. */
export const Grid: React.FC<{ intensity: number; color: Rgb }> = ({ intensity, color }) => {
  const lines = useMemo(() => {
    const out: V3[][] = []
    for (let x = -4.5; x <= 5.01; x += 0.5) out.push(Array.from({ length: 25 }, (_, i) => [x, 0, -3.5 + (6 * i) / 24] as V3))
    for (let z = -3.5; z <= 2.51; z += 0.5) out.push(Array.from({ length: 41 }, (_, i) => [-4.5 + (9.5 * i) / 40, 0, z] as V3))
    return out
  }, [])
  const fall = (p: V3) => Math.exp(-((p[0] - 0.6) ** 2 / 14 + (p[2] - 0.2) ** 2 / 4))
  return <LineField lines={lines} color={(li, i) => {
    const k = intensity * fall(lines[li][i])
    return [color[0] * k, color[1] * k, color[2] * k]
  }} />
}

/** Sets the camera every frame; the view offset lifts the target onto the stage band's centre. */
export const Rig: React.FC<{ pos: V3; target: V3; lift: number }> = ({ pos, target, lift }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  useLayoutEffect(() => {
    camera.position.set(pos[0], pos[1], pos[2])
    camera.up.set(0, 1, 0)
    camera.lookAt(target[0], target[1], target[2])
    camera.setViewOffset(W, H, 0, lift, W, H)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  })
  return null
}
