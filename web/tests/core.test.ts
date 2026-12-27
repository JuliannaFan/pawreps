import { it, expect } from 'vitest'
import {
  reserve,
  pets,
  POOL,
  plan,
  rank,
  settle,
  addMatch,
  streak,
  capacity,
  raised,
  spent,
  pct,
} from '../src/core'
import type { Result } from '../src/motion'
import { estimate, base } from '../src/extras/economy'
const pass = {
  decision: 'pass',
  reason: 'OK',
  reps: 7,
  target: 5,
  score: 0.86,
  passedCue: true,
} as Result
const now = Date.now()
const p = pets[0]
const sum = (x: (p: (typeof pets)[number]) => boolean) =>
  pets.filter(x).reduce((n, p) => n + plan.reserved[p.id], 0)
it('reserves a bounded cap, guards both species and spreads funding across shelters', () => {
  expect(sum(() => true) + plan.rollover).toBe(POOL)
  expect(sum((p) => p.special)).toBeGreaterThanOrEqual(25)
  expect(sum((p) => p.species === 'cat')).toBeGreaterThanOrEqual(20)
  expect(sum((p) => p.species === 'dog')).toBeGreaterThanOrEqual(20)
  for (const pet of pets) {
    expect(sum((p) => p.shelter === pet.shelter)).toBeLessThanOrEqual(35)
    expect(plan.reserved[pet.id]).toBeLessThanOrEqual(pet.target - pet.raised)
    expect(plan.reserved[pet.id]).toBeGreaterThan(0)
  }
})
it('rolls the pool forward if constraints conflict', () => {
  expect(reserve([p], 100).rollover).toBe(100)
  expect(
    reserve(
      pets.map((p) => ({ ...p, special: false })),
      100,
    ).rollover,
  ).toBe(100)
})
it('ranks profiles with fewer impressions higher, holding others equal', () => {
  expect(rank(p)).toBeGreaterThan(rank({ ...p, exposure: 50 }))
})
it('credits a trace once, matches once, never treats a trace as a live streak', () => {
  const first = settle([], 'one', p, 'squat', 'trace', pass)
  expect(settle(first, 'one', p, 'squat', 'trace', pass)).toBe(first)
  expect(streak(first)).toBe(0)
  expect(first[0].balance).toBe(99)
  const matched = addMatch(first, 'one', 5)
  expect(addMatch(matched, 'one', 1)).toBe(matched)
  expect(addMatch(first, 'one', 500)).toBe(first)
  expect(raised(p, matched)).toBe(p.raised + 6)
  expect(spent(matched)).toBe(1)
  expect(capacity(p, matched)).toBe(plan.reserved[p.id] - 1)
  expect(pct(69 / 120)).toBe('58%')
})
it('rejects review, clips, insufficient reps and missing cue', () => {
  for (const r of [{ decision: 'reject' }, { decision: 'review' }, { passedCue: false }, { reps: 4 }]) {
    const log = settle([], 'test', p, 'squat', 'camera', { ...pass, ...r } as Result)
    expect(log[0].reward).toBe(0)
    expect(addMatch(log, 'test', 1)).toBe(log)
  }
  expect(settle([], 'bad', p, 'squat', 'upload', pass)[0].reward).toBe(0)
})
it('enforces the five-per-day cap', () => {
  let log = settle([], 'a', p, 'squat', 'camera', pass, now)
  for (let i = 0; i < 6; i++) log = settle(log, '' + i, p, 'squat', 'camera', pass, now)
  expect(spent(log)).toBe(5)
  expect(streak(log)).toBe(1)
  expect(settle(log, 'b', p, 'squat', 'camera', pass, now + 86400000)[0].balance).toBe(94)
})
it('ties the planning example and card stress to the simulator', () => {
  expect(estimate(base)).toMatchObject({
    people: 1000,
    gross: 648,
    care: 588.6,
    margin: 29.92,
    fees: 4.48,
  })
  expect(estimate({ ...base, card: true })).toMatchObject({ fees: 107.49, margin: -73.09 })
})
