/**
 * Three.js building blocks for Lineage reels (rendered through @remotion/three, so every frame is
 * deterministic). Fine lines add up with additive blending, and bloom lets light come from the
 * subject itself rather than from decoration.
 */
import { useFrame, useThree } from '@react-three/fiber'
import { BloomEffect, EffectComposer, EffectPass, RenderPass, VignetteEffect } from 'postprocessing'
import { ThreeCanvas } from '@remotion/three'
import React, { useLayoutEffect, useMemo } from 'react'
import { continueRender, delayRender, useCurrentFrame } from 'remotion'
import * as THREE from 'three'
import { Line2 } from 'three/examples/jsm/lines/Line2.js'
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { H, UNIT, W } from './layout'
import { palette } from './palette'

type Rgb = [number, number, number]

/**
 * Bloom and vignette. Built synchronously and re-rendered once it exists: @remotion/three renders
 * a frame as soon as the canvas is created, which can be before a composer has registered its passes.
 */
const PostFX: React.FC<{ bloom: number; threshold: number; radius?: number; vignette?: number }> = ({ bloom, threshold, radius = 0.72, vignette = 0.55 }) => {
  const { gl, scene, camera, size, advance } = useThree()
  const frame = useCurrentFrame()
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 4 })
    c.addPass(new RenderPass(scene, camera))
    c.addPass(new EffectPass(camera, new BloomEffect({ intensity: bloom, luminanceThreshold: threshold, luminanceSmoothing: 0.35, mipmapBlur: true, radius }), new VignetteEffect({ offset: 0.38, darkness: vignette * 0.6 })))
    c.setSize(size.width, size.height)
    return c
  }, [gl, scene, camera, size.width, size.height, bloom, threshold, radius, vignette])
  useFrame(() => {
    composer.render()
    gl.getContext().finish() // the frame is complete on the GPU before anything is captured
  }, 1)
  useLayoutEffect(() => {
    // Hold the frame until the browser has composited the canvas twice. Releasing it synchronously
    // let headless GPU Chrome capture before presentation: tiled-mosaic frames (DECISIONS.md).
    const handle = delayRender('Post-processing frame')
    advance(performance.now())
    let second = 0
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => continueRender(handle))
    })
    return () => {
      cancelAnimationFrame(first)
      cancelAnimationFrame(second)
      continueRender(handle)
    }
  }, [composer, frame, advance])
  return null
}

/** An orthographic stage at 120 px per world unit (origin at the frame centre), with bloom. */
export const FlatStage: React.FC<{ children: React.ReactNode; bloom?: number; threshold?: number }> = ({ children, bloom = 0.9, threshold = 0.18 }) => (
  <ThreeCanvas width={W} height={H} orthographic camera={{ zoom: UNIT, position: [0, 0, 50], near: 0.1, far: 200 }} gl={{ antialias: true, preserveDrawingBuffer: true }} style={{ position: 'absolute', inset: 0 }}>
    {/* An opaque ground: a transparent canvas would let unlit lines punch black holes in the frame. */}
    <color attach="background" args={[palette.ground]} />
    {children}
    {bloom > 0 && <PostFX bloom={bloom} threshold={threshold} />}
  </ThreeCanvas>
)

/** A perspective stage for scenes with real depth. */
export const DeepStage: React.FC<{ children: React.ReactNode; position: [number, number, number]; target: [number, number, number]; fov?: number; bloom?: number }> = ({ children, position, target, fov = 32, bloom = 1.0 }) => (
  <ThreeCanvas width={W} height={H} camera={{ fov, position, near: 0.1, far: 400 }} gl={{ antialias: true, preserveDrawingBuffer: true }} style={{ position: 'absolute', inset: 0 }} onCreated={({ camera }) => camera.lookAt(...target)}>
    <color attach="background" args={[palette.ground]} />
    {children}
    <PostFX bloom={bloom} threshold={0.15} radius={0.75} vignette={0.6} />
  </ThreeCanvas>
)

/**
 * Many 1-px segments in one draw call. `colors` are premultiplied by intensity, so dim segments
 * vanish and dense ones glow where they overlap (additive blending).
 */
export const Segments: React.FC<{ positions: Float32Array; colors: Float32Array; opacity?: number }> = ({ positions, colors, opacity = 1 }) => {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return g
  }, [positions, colors])
  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial vertexColors transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </lineSegments>
  )
}

/** A thick, smooth luminous line (screen-space width in px). */
export const GlowLine: React.FC<{ points: [number, number, number][]; color: string; width?: number; opacity?: number; dashed?: boolean; dash?: number; gap?: number }> = ({ points, color, width = 3, opacity = 1, dashed = false, dash = 0.18, gap = 0.12 }) => {
  const line = useMemo(() => {
    const geom = new LineGeometry()
    geom.setPositions(points.flat())
    const mat = new LineMaterial({ color: new THREE.Color(color), linewidth: width, transparent: true, opacity, dashed, dashSize: dash, gapSize: gap, worldUnits: false, toneMapped: false })
    mat.resolution.set(W, H)
    const l = new Line2(geom, mat)
    if (dashed) l.computeLineDistances()
    return l
  }, [points, color, width, opacity, dashed, dash, gap])
  return <primitive object={line} />
}

/** Filled polygon (e.g. an object silhouette that occludes lines behind it). */
export const Silhouette: React.FC<{ outline: [number, number][]; color: string; z?: number; transform: (p: [number, number]) => [number, number, number] }> = ({ outline, color, z = 0.5, transform }) => {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape(outline.map((p) => new THREE.Vector2(...transform(p).slice(0, 2) as [number, number])))
    return new THREE.ShapeGeometry(shape)
  }, [outline, transform])
  return (
    <mesh geometry={geometry} position={[0, 0, z]}>
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  )
}

export function rgbScale([r, g, b]: Rgb, k: number): Rgb {
  return [r * k, g * k, b * k]
}

/** Pack polylines into segment buffers with a per-vertex colour function of (line, u in 0..1). */
export function packPolylines(lines: [number, number, number][][], color: (line: number, u: number) => Rgb): { positions: Float32Array; colors: Float32Array } {
  let n = 0
  for (const l of lines) n += Math.max(0, l.length - 1)
  const positions = new Float32Array(n * 6)
  const colors = new Float32Array(n * 6)
  let o = 0
  lines.forEach((l, li) => {
    for (let i = 0; i < l.length - 1; i++) {
      const u0 = i / Math.max(1, l.length - 1)
      const u1 = (i + 1) / Math.max(1, l.length - 1)
      positions.set(l[i], o)
      positions.set(l[i + 1], o + 3)
      colors.set(color(li, u0), o)
      colors.set(color(li, u1), o + 3)
      o += 6
    }
  })
  return { positions, colors }
}
