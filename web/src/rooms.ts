import type { Hand, Result, Exercise } from './motion'
export const enabled = () => !!document.querySelector('meta[name="pawreps-rooms"]')
export type Ticket = { id: string; hand: Hand; cue: number }
export type Board = {
  budget: number
  left: number
  expires: number
  board: { alias: string; points: number; me: boolean }[]
  totals: Record<string, number>
}
export const validRoom = (s: string | null): s is string => !!s && /^[a-f0-9]{32}$/.test(s)
export async function api<T>(action: string, body: object): Promise<T> {
  const res = await fetch('/room-api/' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(9000),
  })
  const obj = await res.json()
  if (!res.ok) throw Error(obj.error || 'Room unavailable')
  return obj
}
export const startRoom = (room: string, exercise: Exercise) => api<Ticket>('start', { room, exercise })
export function finishRoom(room: string, ticket: Ticket, r: Result) {
  return api<{ left: number; status: string }>('finish', {
    room,
    ...ticket,
    source: 'camera',
    passedCue: r.passedCue,
    reps: r.reps,
    visibility: r.features.visibility,
    score: r.score,
    finished: r.remaining <= 0.05,
  })
}
