// Explicitly separate the seven-day usability pilot from motion training and the demo ledger.
const key = 'pawreps.pilot.v1'
export function day(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function randomId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => n.toString(16).padStart(2, '0')).join(
    '',
  )
}
type Fields = Record<string, string | number>
interface Entry extends Fields {
  event: string
  event_id: string
  day: string
}
export type Log = { user: string; accepted: string; entries: Entry[] }
export function readPilot(): Log | null {
  try {
    const log = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (
      log?.user &&
      log?.accepted &&
      Array.isArray(log.entries) &&
      log.entries.every((e: Entry) => e && typeof e.event === 'string')
    )
      return log
  } catch {
    /* Storage unavailable or invalid. Never infer consent. */
  }
  return null
}
export function pilotActive(log: Log) {
  const dayIndex = (Date.parse(day()) - Date.parse(log.accepted)) / 86400000
  return dayIndex >= 0 && dayIndex < 7
}
export function enroll() {
  const log = { user: randomId(), accepted: day(), entries: [] }
  localStorage.setItem(key, JSON.stringify(log))
  track('visit')
}
export function withdraw() {
  localStorage.removeItem(key)
}

const keys: Record<string, string[]> = {
  start: ['id', 'source', 'exercise'],
  finish: ['id', 'source', 'exercise', 'decision', 'reps', 'score'],
  visit: [],
  share: ['id'],
  match: ['id'],
  premium: [],
  survey: ['nps', 'feedback'],
  flag: ['id', 'label'],
}
function record(event: string, data: Fields) {
  if (!Object.hasOwn(keys, event)) return
  const log = readPilot()
  if (!log || !pilotActive(log)) return
  const entry: Entry = { event, day: day(), event_id: randomId() }
  for (const field of keys[event]) {
    const value = data[field]
    if (typeof value === 'string') entry[field] = value.slice(0, field === 'feedback' ? 360 : 100)
    else if (Number.isFinite(value)) entry[field] = value
  }
  log.entries.push(entry)
  localStorage.setItem(key, JSON.stringify(log))
}
export function track(event: string, data: Fields = {}): void {
  try {
    record(event, data)
  } catch {
    /* Quota errors must not interrupt a challenge. */
  }
}
export function saveFeedback(nps: string, feedback: string) {
  record('survey', { nps, feedback: feedback.trim() })
}
export function labelAttempt(id: string, label: string) {
  record('flag', { id, label })
}

function csvValue(value: unknown) {
  const str = String(value ?? '').replace(/[\x00-\x1f\x7f]/g, ' ')
  const safe = /^\s*[=+@-]/.test(str) ? "'" + str : str
  return '"' + safe.replace(/"/g, '""') + '"'
}
export function pilotCsv(log: Log) {
  const columns = [
    'pilot_id',
    'consent_day',
    'export_day',
    'event_id',
    'day',
    'event',
    'id',
    'source',
    'exercise',
    'decision',
    'reps',
    'score',
    'nps',
    'feedback',
    'label',
  ]
  return (
    [
      columns.join(','),
      ...log.entries.map((entry) => {
        const row: Fields = { pilot_id: log.user, consent_day: log.accepted, export_day: day(), ...entry }
        return columns.map((field) => csvValue(row[field])).join(',')
      }),
    ].join('\r\n') + '\r\n'
  )
}
export function exportPilot(log: Log) {
  const url = URL.createObjectURL(new Blob(['\ufeff', pilotCsv(log)], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'pawreps-pilot-' + log.user.slice(0, 8) + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
