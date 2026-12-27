import { create } from 'zustand'
import { scoreCare, type CareInput } from './care'
import type { Exercise, Source, Result } from './motion'
export type Pet = CareInput & {
  id: string
  name: string
  shelter: string
  waited: number
  exposure: number
  target: number
  raised: number
  need: string
  image: string
}
function buddy(
  name: string,
  species: Pet['species'],
  ageMonths: number,
  photos: number,
  special: boolean,
  waited: number,
  exposure: number,
  raised: number,
  target: number,
  need: string,
  shelter: string,
): Pet {
  const id = name.toLowerCase()
  return {
    id,
    name,
    species,
    ageMonths,
    photos,
    special,
    waited,
    exposure,
    raised,
    target,
    need,
    shelter,
    image: './' + id + '.webp',
    sterilized: ageMonths > 12,
    vaccinated: true,
  }
}
export const pets = [
  buddy('Milo', 'dog', 48, 1, true, 93, 0, 68, 120, 'Vet care', 'Fern House'),
  buddy('Nori', 'cat', 24, 3, true, 62, 4, 36, 90, 'Vaccines', 'Sunrise Paws'),
  buddy('Pip', 'dog', 18, 4, false, 48, 7, 28, 80, 'Food', 'Little Grove'),
  buddy('Peach', 'cat', 8, 2, false, 37, 3, 71, 120, 'Spay care', 'Fern House'),
  buddy('Bean', 'dog', 12, 5, false, 23, 8, 24, 85, 'Vaccines', 'Sunrise Paws'),
  buddy('Chai', 'cat', 6, 4, false, 18, 9, 42, 100, 'Food', 'Little Grove'),
]
export const POOL = 100
export function rank(p: Pet, raised = p.raised) {
  return (
    (0.65 * scoreCare(p).score) / 100 +
    0.35 * (0.4 / (1 + p.exposure) + 0.35 * Math.min(1, p.waited / 100) + 0.25 * (1 - raised / p.target))
  )
}
// Reserve whole RM slots first. No partial budget is released if a floor cannot be met.
export function reserve(roster: Pet[], budget: number) {
  const totals: Record<string, number> = {},
    byShelter: Record<string, number> = {}
  let left = budget
  const ranked = roster.map((p) => ({ p, priority: rank(p) }))
  for (const p of roster) {
    totals[p.id] = 0
    byShelter[p.shelter] = 0
  }
  const value = ({ p, priority }: (typeof ranked)[number]) =>
    priority * (totals[p.id] === 0 ? 1 : totals[p.id] < 5 ? 0.5 : 0.15)
  function fill(where: (p: Pet) => boolean, n: number, soft = false) {
    let count = roster.reduce((a, p) => a + (where(p) ? totals[p.id] : 0), 0)
    while (count < n && left > 0) {
      const item = ranked
        .filter(
          ({ p }) =>
            where(p) &&
            byShelter[p.shelter] + 1 <= Math.floor(0.35 * budget) &&
            p.target - p.raised >= totals[p.id] + 1,
        )
        .sort((a, b) => value(b) - value(a))[0]
      if (!item) break
      totals[item.p.id]++
      byShelter[item.p.shelter]++
      left--
      count++
    }
    return soft || count >= n
  }
  const valid =
    fill((p) => p.special, Math.ceil(budget * 0.25)) &&
    fill((p) => p.species === 'cat', Math.ceil(budget * 0.2)) &&
    fill((p) => p.species === 'dog', Math.ceil(budget * 0.2)) &&
    fill(() => true, budget, true)
  const usable = valid && Object.values(byShelter).every((v) => v <= 0.35 * (budget - left))
  return {
    reserved: usable ? totals : Object.fromEntries(roster.map((p) => [p.id, 0])),
    rollover: usable ? left : budget,
  }
}
export const plan = reserve(pets, POOL)
export type Entry = {
  id: string
  time: number
  pet: string
  exercise: Exercise
  source: Source
  score: number
  reps: number
  reason: string
  decision: Result['decision']
  reward: number
  match: number
  balance: number
  matchedAt?: number
}
export const date = (t: number) => new Date(t).toDateString()
export const raised = (p: Pet, log: Entry[]) =>
  p.raised + log.filter((e) => e.pet === p.id).reduce((s, e) => s + e.reward + e.match, 0)
export const spent = (log: Entry[]) => log.reduce((s, e) => s + e.reward, 0)
export const capacity = (p: Pet, log: Entry[]) =>
  Math.max(
    0,
    Math.min(
      p.target - raised(p, log),
      (plan.reserved[p.id] || 0) - spent(log.filter((e) => e.pet === p.id)),
      POOL - spent(log),
    ),
  )
export function settle(
  log: Entry[],
  id: string,
  p: Pet,
  exercise: Exercise,
  source: Source,
  r: Result,
  time = Date.now(),
): Entry[] {
  if (log.some((e) => e.id === id)) return log
  const daily = spent(log.filter((e) => date(e.time) === date(time)))
  const passed =
    r.decision === 'pass' &&
    r.reps >= r.target &&
    r.passedCue &&
    source !== 'upload' &&
    source !== 'replay'
  const reason = !passed
    ? r.reason
    : daily >= 5
      ? 'Daily demo limit reached. Come back tomorrow.'
      : capacity(p, log) < 1
        ? 'This buddy has no unclaimed slots left. Choose another buddy.'
        : r.reason
  const reward = Number(passed && daily < 5 && capacity(p, log) >= 1)
  const entry: Entry = {
    id,
    time,
    pet: p.id,
    exercise,
    source,
    score: r.score,
    reps: r.reps,
    reason,
    decision: r.decision,
    reward,
    match: 0,
    balance: POOL - spent(log) - reward,
  }
  return [entry, ...log]
}
export function addMatch(log: Entry[], id: string, amount: number) {
  const e = log.find((e) => e.id === id),
    p = pets.find((x) => x.id === e?.pet)
  if (
    !e ||
    !p ||
    !e.reward ||
    e.match ||
    ![1, 3, 5].includes(amount) ||
    p.target - raised(p, log) < amount
  )
    return log
  return log.map((x) => (x.id === id ? { ...x, match: amount, matchedAt: Date.now() } : x))
}
export function streak(log: Entry[]) {
  const liveDays = new Set(log.filter((e) => e.reward && e.source === 'camera').map((e) => date(e.time)))
  const day = new Date()
  if (!liveDays.has(day.toDateString())) day.setDate(day.getDate() - 1)
  let n = 0
  while (liveDays.has(day.toDateString())) {
    n++
    day.setDate(day.getDate() - 1)
  }
  return n
}
export type State = {
  log: Entry[]
  selected: string
  lang: 'en' | 'ms' | 'zh'
  calm: boolean
  contrast: boolean
  large: boolean
}
const initial: State = { log: [], selected: '', lang: 'en', calm: false, contrast: false, large: false }
const KEY = 'pawreps.main.v1'
function read() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (
      !s ||
      !Array.isArray(s.log) ||
      !['en', 'ms', 'zh'].includes(s.lang) ||
      !s.log.every(
        (e: Entry) =>
          e &&
          typeof e.id === 'string' &&
          Number.isFinite(e.time) &&
          Number.isFinite(e.score) &&
          [0, 1].includes(e.reward) &&
          [0, 1, 3, 5].includes(e.match) &&
          pets.some((p) => p.id === e.pet),
      )
    )
      return initial
    return { ...initial, ...s } as State
  } catch {
    return initial
  }
}
export const useStore = create<State>(() => read())
export const update = useStore.setState
useStore.subscribe((s) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* memory-only guest */
  }
})
export const chosen = (s: State) =>
  pets.find((p) => p.id === s.selected) ??
  [...pets]
    .filter((p) => capacity(p, s.log) > 0)
    .sort((a, b) => rank(b, raised(b, s.log)) - rank(a, raised(a, s.log)))[0] ??
  pets[0]
export const go = (where: string) => {
  location.hash = where
}
export const money = (n: number) => 'RM' + n.toFixed(2)
export const pct = (p: number) => Math.round(100 * p + 1e-10) + '%'
export const exs: Exercise[] = ['squat', 'jack', 'raise']
export const exName = { squat: 'Squats', jack: 'Jumping jacks', raise: 'Seated raises' }
export const sourceName = {
  camera: 'Live camera',
  upload: 'Local video',
  trace: 'Judge Demo Trace',
  replay: 'Replay test',
}
export const urlFor = (path: string) => location.href.split('#')[0] + '#' + path
export const download = (blob: Blob, name: string) => {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 3000)
}
