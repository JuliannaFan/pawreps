// Exercise cycle logic adapted from CountOut (MIT), scalar smoothing adapted
// from OneEuroFilter.js (BSD-3-Clause). See public/pose/NOTICE.txt.
import model from '../../models/verification.json'

export type Exercise = 'squat' | 'jack' | 'raise'
export type Source = 'camera' | 'upload' | 'trace' | 'replay'
export type Hand = 'left' | 'right' | 'both'
export type Point = { x: number; y: number; z?: number; visibility?: number }
export type Frame = {
  elapsed: number
  remaining: number
  reps: number
  target: number
  score: number
  visible: boolean
  prompt: Hand | null
  held: number
  cued: boolean
  passedCue: boolean
  phase: string
}
export type Result = Frame & {
  decision: 'pass' | 'review' | 'reject'
  reason: string
  features: Record<string, number>
}
export const TARGET: Record<Exercise, number> = { squat: 5, jack: 8, raise: 6 }
export const THRESHOLDS = { pass: model.pass, rejectBelow: model.rejectBelow }

const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x))
const mean = (a: number[]) => a.reduce((s, n) => s + n, 0) / Math.max(a.length, 1)
const std = (a: number[]) => {
  const m = mean(a)
  return Math.sqrt(mean(a.map((x) => (x - m) ** 2)))
}
const diff = (a: number[]) => a.slice(1).map((x, i) => x - a[i])
const norm = (v: number[]) => Math.hypot(...v)
const sub = (a: Point, b: Point) => [a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0)]
function angle(a: Point, b: Point, c: Point) {
  const u = sub(a, b),
    v = sub(c, b)
  return (
    (180 / Math.PI) *
    Math.acos(clamp(u.reduce((s, x, i) => s + x * v[i], 0) / Math.max(1e-8, norm(u) * norm(v)), -1, 1))
  )
}
function conf(p?: Point) {
  return p && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1 ? (p.visibility ?? 1) : 0
}
type Signal = {
  progress: number
  asymmetry: number
  visibility: number
  left: boolean
  right: boolean
  handsSeen: boolean
}
const blank: Signal = {
  progress: 0,
  asymmetry: 0,
  visibility: 0,
  left: false,
  right: false,
  handsSeen: false,
}

// For squats prefer the more visible leg. Shoulders, elbows and wrists are
// sufficient for seated raises even if the hips are outside the camera.
export function measure(ex: Exercise, points: Point[], aspect: number, world?: Point[]): Signal {
  if (points.length < 29) return blank
  const p = points.map((q) => ({ x: q.x * aspect, y: q.y, z: 0 }))
  const body = world?.length === points.length ? world : p
  const vis = (...ids: number[]) => Math.min(...ids.map((i) => conf(points[i])))
  const width = Math.max(0.035, norm(sub(p[11], p[12])))
  const handsSeen = vis(11, 12, 15, 16) >= 0.5
  const left = handsSeen && p[15].y < p[11].y - width * 0.45
  const right = handsSeen && p[16].y < p[12].y - width * 0.45
  const arm = (i: number) => {
    const shoulder = p[11 + i]
    const base = vis(23 + i) > 0.5 ? p[23 + i] : { ...shoulder, y: shoulder.y + width }
    const elevation = angle(base, shoulder, p[13 + i])
    const reach = (shoulder.y - p[15 + i].y) / width
    return clamp(Math.min((elevation - 15) / 135, (reach + 0.9) / 1.55))
  }
  const scores = [0, 1].map((i) => {
    if (ex !== 'squat') return arm(i)
    const hip = angle(body[11 + i], body[23 + i], body[25 + i])
    const knee = angle(body[23 + i], body[25 + i], body[27 + i])
    // Progress 0.8 requires a knee at or below 100 degrees plus hip flexion.
    return clamp(Math.min((172 - knee) / 90, (177 - hip) / 64))
  })
  const quality = [0, 1].map((i) =>
    ex === 'squat' ? vis(11 + i, 23 + i, 25 + i, 27 + i) : vis(11 + i, 13 + i, 15 + i),
  )
  let visibility, progress
  if (ex === 'squat') {
    visibility = Math.max(...quality)
    progress = scores[quality[0] >= quality[1] ? 0 : 1]
  } else {
    visibility = Math.min(...quality)
    progress = Math.min(...scores)
    if (ex === 'jack') {
      visibility = Math.min(visibility, vis(23, 24, 27, 28))
      const torso = (norm(sub(p[11], p[23])) + norm(sub(p[12], p[24]))) / 2
      const spread = Math.abs(p[27].x - p[28].x) / Math.max(0.03, torso)
      const feet = clamp((spread - 0.61) / 0.81)
      // The narrower of arms/legs limits opening; both must close to reset.
      progress = Math.max(Math.min(progress, feet), 0.35 * Math.max(...scores, feet))
    } else progress = Math.max(progress, 0.35 * Math.max(...scores))
  }
  if (!Number.isFinite(progress)) return blank
  return { visibility, progress, asymmetry: Math.abs(scores[0] - scores[1]), handsSeen, left, right }
}

export class Counter {
  completions: number[] = []
  private last = -1
  private open = false
  private ready = false
  private start: number | null = null
  private smooth = 0
  private derivative = 0
  get phase() {
    return this.open ? 'Return' : this.ready ? 'Ready' : 'Reset'
  }
  reset() {
    this.last = -1
  }
  step(t: number, raw: number, visible: boolean, exercise: Exercise) {
    if (!visible || t <= this.last) return
    const dt = t - this.last
    if (dt > 0.45) {
      this.open = false
      this.ready = false
      this.start = null
      this.smooth = raw
      this.derivative = 0
    } else {
      const alpha = (cutoff: number) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt))
      this.derivative += alpha(1) * ((raw - this.smooth) / dt - this.derivative)
      this.smooth += alpha(1.7 + 0.65 * Math.abs(this.derivative)) * (raw - this.smooth)
    }
    this.last = t
    if (this.smooth <= 0.2) {
      if (this.open && this.start !== null) {
        const duration = t - this.start
        if (duration >= (exercise === 'jack' ? 0.32 : 0.5) && duration <= 8) this.completions.push(t)
      }
      this.ready = true
      this.open = false
      this.start = null
    } else if (this.ready) {
      this.start ??= t
      if (this.smooth >= 0.8) this.open = true
    }
  }
}

// DFT over the movement band only. Called at most twice per second on ≤601 samples.
export function descriptors(
  progress: number[],
  asymmetry: number[],
  visibility: number[],
  latency: number,
  hits: number[],
) {
  const n = progress.length,
    avg = mean(progress)
  let power = 0,
    peak = 0,
    peakHz = 0
  for (let k = Math.ceil(0.012 * n); n > 0 && k <= Math.floor(0.2 * n); k++) {
    const omega = (2 * Math.PI * k) / n,
      co = Math.cos(omega),
      si = Math.sin(omega)
    let re = 0,
      im = 0,
      x = 1,
      y = 0
    for (const p of progress) {
      re += (p - avg) * x
      im += (p - avg) * y
      const next = x * co - y * si
      y = x * si + y * co
      x = next
    }
    const bin = re * re + im * im
    power += bin
    if (bin > peak) {
      peak = bin
      peakHz = (k * 10) / n
    }
  }
  const d1 = diff(progress),
    d2 = diff(d1),
    d3 = diff(d2),
    dt = diff(hits)
  return {
    spread: std(progress),
    speed: mean(d1.map(Math.abs)) * 10,
    acceleration: mean(d2.map(Math.abs)) * 100,
    peakHz,
    peakShare: peak / (power + 1e-9),
    asymmetry: mean(asymmetry),
    visibility: mean(visibility),
    jitter: mean(d3.map(Math.abs)),
    latency,
    intervalCV: dt.length < 2 ? 1 : clamp(std(dt) / Math.max(0.001, mean(dt))),
  }
}

export function scoreFeatures(features: Record<string, number>) {
  const logit = model.names.reduce(
    (v, name, i) => v + (model.coef[i] * (features[name] - model.mean[i])) / model.scale[i],
    model.intercept,
  )
  return Number.isFinite(logit) ? 1 / (1 + Math.exp(-logit)) : 0
}

export function verdict(frame: Frame, source: Source, features: Record<string, number>): Result {
  let decision: Result['decision'] = 'reject'
  let reason = 'Movement score was low. Keep your joints in view and try again.'
  if (frame.reps < frame.target)
    reason = 'Rep goal missed. Return to the starting position after each full movement.'
  else if (source === 'upload') {
    decision = 'review'
    reason = 'Recorded clips can be counted but cannot answer a live prompt. No funds unlocked.'
  } else if (!frame.passedCue)
    reason =
      'The hand check was missed. Lower both hands, then hold the requested pose for two seconds.'
  else if (frame.remaining > 0.05) reason = 'The session ended before 60 seconds.'
  else if (features.visibility < 0.5) reason = 'Tracking was interrupted. Move into view and try again.'
  else if (frame.score >= model.pass) {
    decision = 'pass'
    reason = 'Rep goal met and hand check completed.'
  } else if (frame.score >= model.rejectBelow) {
    decision = 'review'
    reason = 'Borderline movement score. This round is held for review with no unlock.'
  }
  return { ...frame, decision, reason, features }
}

export class Session {
  readonly counter = new Counter()
  private last = -1
  private holdStart: number | null = null
  private held = 0
  private passed = false
  private armed = false
  private latency = 10
  private previousScore = -1
  private score = 0
  private ticks = 0
  private angles: number[] = []
  private symmetry: number[] = []
  private visibility: number[] = []
  readonly source: Source
  readonly exercise: Exercise
  readonly cueAt: number
  readonly hand: Hand
  constructor(exercise: Exercise, source: Source, cueAt: number, hand: Hand) {
    this.exercise = exercise
    this.source = source
    this.cueAt = cueAt
    this.hand = hand
  }
  features() {
    return descriptors(
      this.angles,
      this.symmetry,
      this.visibility,
      this.latency,
      this.counter.completions,
    )
  }
  step(t: number, m: Signal): Frame {
    const visible = m.visibility >= 0.5
    const cued = t >= this.cueAt && this.source !== 'upload'
    const checking = cued && !this.passed && t < this.cueAt + 10
    const wasPassed = this.passed
    // A missing frame cannot count as a held hand or a fresh response.
    const dt = t - this.last
    if (checking) {
      if (dt > 0.45) {
        this.holdStart = null
        this.armed = false
      }
      if (m.handsSeen && !m.left && !m.right) this.armed = true
      const match =
        m.handsSeen && m.left === (this.hand !== 'right') && m.right === (this.hand !== 'left')
      if (match && this.armed && t >= this.cueAt + 0.2 && dt <= 0.45) this.holdStart ??= t
      else this.holdStart = null
      this.held = this.holdStart === null ? 0 : clamp(t - this.holdStart, 0, 2)
      if (this.held >= 1.9999) {
        this.passed = true
        this.latency = (this.holdStart ?? t) - this.cueAt
      }
      this.counter.reset()
    } else {
      if (!this.passed) this.held = 0
      // Resample the signal to a fixed rate and remove time spent on the cue.
      // A stalled tab contributes zero visibility instead of repeated evidence.
      const steps = this.last < 0 ? 1 : Math.max(0, Math.round(t * 10) - Math.round(this.last * 10))
      for (let i = 0; i < steps; i++) {
        const usable = visible && (dt <= 0.45 || i === steps - 1)
        const raw = usable ? m.progress : (this.angles.at(-1) ?? 0)
        this.counter.step(this.ticks++ / 10, raw, usable, this.exercise)
        this.angles.push(raw)
        this.symmetry.push(usable ? m.asymmetry : 0)
        this.visibility.push(usable ? m.visibility : 0)
      }
    }
    this.last = t
    if (t - this.previousScore >= 0.5 || t >= 60 || wasPassed !== this.passed) {
      this.score = scoreFeatures(this.features())
      this.previousScore = t
    }
    return {
      elapsed: t,
      remaining: Math.max(0, 60 - t),
      reps: this.counter.completions.length,
      target: TARGET[this.exercise],
      score: this.score,
      visible,
      prompt: checking && !this.passed ? this.hand : null,
      held: this.held,
      cued,
      passedCue: this.passed,
      phase: checking ? 'Hand check' : this.counter.phase,
    }
  }
  finish(frame: Frame): Result {
    const features = this.features()
    return verdict({ ...frame, score: scoreFeatures(features) }, this.source, features)
  }
}
