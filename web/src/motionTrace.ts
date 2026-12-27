import { measure, Session, type Point, type Exercise, type Frame } from './motionCore'

// Procedural skeletons are synthetic keypoints, never recordings of people.
// Progress is computed from these joints by exactly the same camera pipeline.
export function syntheticPose(ex: Exercise, t: number, miss = false): Point[] {
  const joints: Point[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }))
  const put = (id: number, x: number, y: number) => {
    joints[id] = { x, y, visibility: 0.965 }
  }
  const durations =
    ex === 'jack'
      ? [3.8, 4.5, 4.2, 3.9, 4.4, 4.1, 3.5, 4.3, 4, 4.5, 3.8]
      : ex === 'squat'
        ? [6.5, 7.4, 6.9, 6.3, 7.2, 6.7, 6.2]
        : [4.9, 5.4, 5.6, 5.4, 5.1, 5.9, 5, 5.5]
  const split = Math.floor(durations.length / 2)
  const segment = t < 24 ? durations.slice(0, split) : durations.slice(split)
  let tick = t - (t < 24 ? 0.8 : 29)
  let amount = 0
  for (const duration of segment) {
    if (tick >= 0 && tick < duration) {
      amount = Math.sin((Math.PI * tick) / duration) ** 2
      break
    }
    tick -= duration
  }
  const squat = ex === 'squat' ? amount : 0,
    jack = ex === 'jack' ? amount : 0,
    seated = ex === 'raise'
  const cue = miss ? 0 : Math.max(0, Math.min(1, (t - 24.45) * 1.6, (28.4 - t) * 2.2))
  const center = 0.5 + 0.004 * Math.sin(t * 2),
    hips = seated ? 0.643 : 0.533 + 0.149 * squat - 0.018 * jack
  const shoulders = hips - 0.224 + 0.038 * squat
  put(0, center + 0.005, shoulders - 0.091)
  for (const i of [0, 1]) {
    const side = i === 0 ? 1 : -1
    const wobble = 0.003 * Math.sin(t * 3.1 + i)
    const sx = center + side * 0.088,
      sy = shoulders + wobble
    const hipX = center + side * 0.058
    put(11 + i, sx, sy)
    put(23 + i, hipX, hips)
    put(
      25 + i,
      center + side * (seated ? 0.139 : 0.064 + 0.068 * jack + 0.163 * squat),
      seated ? 0.704 : 0.724 + 0.085 * squat - 0.008 * jack,
    )
    put(
      27 + i,
      center + side * (seated ? 0.139 : 0.062 + 0.148 * jack + 0.065 * squat),
      seated ? 0.903 : 0.925 - 0.017 * jack,
    )
    put(
      31 + i,
      center + side * (seated ? 0.177 : 0.1 + 0.148 * jack + 0.065 * squat),
      seated ? 0.909 : 0.931 - 0.017 * jack,
    )
    const lift = Math.max(ex === 'squat' ? 0.22 * squat : amount, i === 0 ? cue : 0)
    const tilt = 0.11 + 2.74 * lift + 0.025 * Math.sin(i + t * 3)
    const elbowX = sx + side * 0.123 * Math.sin(tilt),
      elbowY = sy + 0.123 * Math.cos(tilt)
    put(13 + i, elbowX, elbowY)
    put(15 + i, elbowX + side * 0.126 * Math.sin(tilt + 0.16), elbowY + 0.126 * Math.cos(tilt + 0.16))
  }
  return joints
}

export function traceStep(session: Session, index: number): { frame: Frame; points: Point[] } {
  const t = index / 20
  const points = syntheticPose(session.exercise, t, session.source === 'replay')
  return { frame: session.step(t, measure(session.exercise, points, 1)), points }
}
