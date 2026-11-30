/**
 * The RT-2 reel's camera: keyframes and the eased path between them, shared by the composition and
 * by the layout check (scratch scripts project the world at every frame to keep it clear of the
 * caption band).
 */
import { type Cam, type V3, lerp, lerpCam } from './geometry'

type Span = { start: number; end: number }
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)

export const orbit = (elev: number, az: number, D: number, target: V3, fov: number, sy: number): Cam => {
  const e = (elev * Math.PI) / 180
  const a = (az * Math.PI) / 180
  return { eye: [target[0] + D * Math.cos(e) * Math.sin(a), target[1] + D * Math.sin(e), target[2] + D * Math.cos(e) * Math.cos(a)], target, fov, shift: [0, sy] }
}

export const CAM = {
  A: orbit(19, 3, 17.2, [0.2, 0.58, -0.3], 34, -0.8), // the opening and closing frame
  B: orbit(10, -3, 19, [0.1, 1.6, -3.2], 38, 1.35), // up into the cloud
  C: orbit(14, 6, 13.5, [0.35, 0.7, -0.35], 34, -0.25), // close on the gripper for the rulers
  D: orbit(23, -4, 18, [0.25, 0.58, -0.4], 34, -0.75), // cloud, line and table together
  A2: orbit(16, 13, 17.2, [0.2, 0.58, -0.3], 34, -0.8), // implication starts here and settles on A
}

/** Piecewise interpolation through keyframes, eased between each pair. */
export function keyed<T>(t: number, keys: [number, T][], mixf: (a: T, b: T, u: number) => T): T {
  if (t <= keys[0][0]) return keys[0][1]
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i]
    const [t1, v1] = keys[i + 1]
    if (t <= t1) return t1 <= t0 ? v1 : mixf(v0, v1, easeInOut((t - t0) / (t1 - t0)))
  }
  return keys[keys.length - 1][1]
}
export const num = (a: number, b: number, u: number) => lerp(a, b, u)

/** The camera at time t; T is the rendered length, so the periodic sway closes the loop exactly. */
export function camAt(t: number, ev: Record<string, Span>, T: number): Cam {
  const c = keyed(
    t,
    [
      [0, CAM.A], [ev.rise.start, CAM.A], [ev.rise.end + 0.35, CAM.B], [ev.bounce.end - 0.15, CAM.B], [ev.s1.start, CAM.C], [ev.snap.end - 0.05, CAM.C],
      [ev.vocab.start + 0.25, CAM.D], [ev.chart.start + 0.5, CAM.D], [ev.chart.start + 0.51, CAM.A2], [ev.back.start, CAM.A2], [ev.s9.end, CAM.A],
    ],
    lerpCam,
  )
  const w = (2 * Math.PI * t) / T
  return { ...c, eye: [c.eye[0] + 0.3 * Math.sin(w), c.eye[1] + 0.1 * Math.sin(2 * w), c.eye[2]] }
}
