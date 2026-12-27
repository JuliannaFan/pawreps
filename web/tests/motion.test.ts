import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import {
  Counter,
  measure,
  Session,
  scoreFeatures,
  descriptors,
  verdict,
  type Point,
  type Exercise,
  type Frame,
} from '../src/motionCore'
import { traceStep, syntheticPose } from '../src/motionTrace'
import model from '../../models/verification.json'

const exercises: Exercise[] = ['squat', 'jack', 'raise']
function run(ex: Exercise, miss = false) {
  const session = new Session(ex, miss ? 'replay' : 'trace', 24, 'left')
  let last: Frame | undefined
  for (let i = 0; i <= 1200; i++) last = traceStep(session, i).frame
  return session.finish(last!)
}

describe('Local motion verification', () => {
  for (const ex of exercises) {
    it(ex + ' counts complete cycles on 60 s of synthetic landmarks', () => {
      const result = run(ex)
      expect(result.reps).toBe({ squat: 7, jack: 11, raise: 8 }[ex])
      expect(result.passedCue).toBe(true)
      expect(result.decision).toBe('pass')
      expect(result.score).toBeGreaterThanOrEqual(model.pass)
      expect(result.remaining).toBe(0)
    })
    it(ex + ' rejects a missed prompt despite enough reps', () => {
      const result = run(ex, true)
      expect(result.reps).toBeGreaterThanOrEqual(result.target)
      expect(result.passedCue).toBe(false)
      expect(result.decision).toBe('reject')
    })
  }
  it('resets on a visibility gap and ignores half or too-fast cycles', () => {
    for (const values of [
      [0, 0.1, 0.3, 0.6, 0.5, 0.4, 0.1, 0],
      [0, 1, 1, 0],
      [0, 0.5, 1, 1, 1, -1, -1, -1, -1, -1, 0, 0],
    ]) {
      const counter = new Counter()
      values.forEach((p, i) => counter.step(i * 0.1, p, p !== -1, 'squat'))
      expect(counter.completions).toHaveLength(0)
    }
  })
  it('rejects pre-raised, incorrect, short or interrupted hand checks', () => {
    for (const mode of ['already', 'wrong', 'short', 'missing']) {
      const session = new Session('raise', 'camera', 1, 'left')
      for (let k = 0; k <= 60; k++) {
        const m = measure('raise', syntheticPose('raise', 0), 1)
        m.left = mode === 'already' || (k >= 20 && mode !== 'wrong' && (mode !== 'short' || k < 36))
        m.right = mode === 'wrong'
        m.handsSeen = !(mode === 'missing' && k % 8 === 0)
        expect(session.step(k / 10, m).passedCue).toBe(false)
      }
    }
  })
  it('requires both feet to move for a jumping jack', () => {
    const session = new Session('jack', 'camera', 56, 'left')
    for (let i = 0; i < 100; i++) {
      const p = syntheticPose('jack', i / 10)
      p[27].x = 0.56
      p[28].x = 0.44
      session.step(i / 10, measure('jack', p, 1))
    }
    expect(session.counter.completions.length).toBe(0)
  })
  it('allows seated raises even if knees and hips are outside the frame', () => {
    const session = new Session('raise', 'camera', 56, 'right')
    for (let i = 0; i < 100; i++) {
      const p = syntheticPose('raise', i / 10)
      for (const j of [23, 24, 25, 26, 27, 28]) p[j].visibility = 0
      session.step(i / 10, measure('raise', p, 1))
    }
    expect(session.counter.completions.length).toBe(1)
  })
  it('matches the exported Python probability and the 10 Hz spectral peak', () => {
    const input = Object.fromEntries(model.names.map((name, i) => [name, model.testX[i]]))
    expect(scoreFeatures(input)).toBeCloseTo(model.testProb, 10)
    const signal = Array.from({ length: 300 }, (_, i) => Math.sin((Math.PI * i) / 10))
    const f = descriptors(signal, [], [], 1, [])
    expect(f.peakHz).toBeCloseTo(0.5, 9)
    expect(f.peakShare).toBeCloseTo(1, 8)
  })
  it('applies thresholds and blocks automatic awards for recorded clips', () => {
    const frame = run('raise')
    for (const [score, decision] of [
      [model.pass, 'pass'],
      [model.rejectBelow, 'review'],
      [0.1, 'reject'],
    ] as const)
      expect(verdict({ ...frame, score }, 'camera', frame.features).decision).toBe(decision)
    expect(verdict(frame, 'upload', frame.features).decision).toBe('review')
    expect(verdict({ ...frame, reps: 0 }, 'camera', frame.features).decision).toBe('reject')
    expect(verdict(frame, 'camera', { ...frame.features, visibility: 0.1 }).decision).toBe('reject')
  })
})

// Optional upstream recording regression. Fixtures are not redistributed.
// Reader adapted from CountOut test.mjs (MIT, see public/pose/NOTICE.txt).
if (process.env.COUNTOUT_FIXTURES) {
  for (const id of [49038, 52106]) {
    it('replays CountOut squat fixture ' + id, () => {
      const file = process.env.COUNTOUT_FIXTURES + '/squat_real_' + id + '.json'
      const { frames, aspect, truth_total } = JSON.parse(readFileSync(file, 'utf8'))
      const session = new Session('squat', 'upload', 100, 'left')
      for (const f of frames) {
        const p: Point[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }))
        const w = p.map((q) => ({ ...q }))
        const ids = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]
        ids.forEach((idx, i) => {
          p[idx] = { x: f[1 + i * 3], y: f[2 + i * 3], visibility: f[3 + i * 3] }
          w[idx] = { x: f[37 + i * 3], y: f[38 + i * 3], z: f[39 + i * 3] }
        })
        session.step((f[0] - frames[0][0]) / 1000, measure('squat', p, aspect, w))
      }
      expect(session.counter.completions.length).toBe(truth_total)
    })
  }
}
