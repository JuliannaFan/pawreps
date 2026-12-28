import { describe, expect, it, vi, afterEach } from 'vitest'
import { scoreCare } from '../src/care'
import { listingCopy, offlinePage, parseBatch, parseDraft, toCsv, toDraft } from '../src/extras/listing'
import { base, estimate, sensitivity } from '../src/extras/economy'
import { enroll, readPilot, pilotCsv, withdraw, track, saveFeedback, pilotActive } from '../src/extras/pilot'

const p = {
  name: 'A & B',
  species: 'dog' as const,
  ageMonths: 48,
  photos: 1,
  special: true,
  vaccinated: true,
  sterilized: true,
  need: 'Vet care',
  raised: 68,
  target: 120,
}
const draft = toDraft(p)

describe('Shelter tools', () => {
  it('keeps the form and batch scoring consistent', () => {
    expect(parseDraft(draft)).toEqual(p)
    const rows = parseBatch(toCsv([draft, { ...draft, ageMonths: '-2' }]))
    expect(rows[0].score).toEqual(scoreCare(p).score)
    expect(rows[0].careDays).toEqual(scoreCare(p).days)
    expect(rows[1].error).toContain('ageMonths')
    expect(rows[1].score).toBe('')
  })
  it('refuses missing headers and invalid budgets and flags', () => {
    expect(() => parseBatch('name,species\nPet,dog')).toThrow(/column/)
    expect(() => parseDraft({ ...draft, raised: '121' })).toThrow(/raised/)
    expect(() => parseDraft({ ...draft, vaccinated: 'often' })).toThrow(/vaccinated/)
    expect(() => parseDraft({ ...draft, name: '=SUM(A1)' })).toThrow(/name/)
  })
  it('keeps all translations fact-locked and offline pages private', () => {
    for (const lang of ['en', 'ms', 'zh'] as const) {
      const copy = listingCopy(p, lang, true)
      for (const fact of ['48', 'RM68', 'RM120', p.name]) expect(copy).toContain(fact)
      const html = offlinePage(p, lang)
      expect(html).toContain('A &amp; B')
      expect(html).not.toMatch(/href=|src=|<script|<form/)
      expect(html).not.toContain('#challenge')
    }
  })
})

describe('Scenario budget', () => {
  it('uses a protected care allocation in both fee scenarios', () => {
    expect(estimate(base)).toMatchObject({ gross: 648, care: 588.6, fees: 4.48, margin: 29.92 })
    expect(estimate({ ...base, card: true })).toMatchObject({
      gross: 648,
      care: 588.6,
      fees: 107.49,
      margin: -73.09,
    })
    for (const [key, values] of Object.entries(sensitivity))
      for (const v of values) {
        const s = estimate({ ...base, [key]: v })
        expect(s.gross).toBeCloseTo(s.expenses + s.care + s.margin, 8)
      }
  })
})

describe('Local pilot', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })
  it('requires consent and stops on day eight, with typed data only', () => {
    const rows = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => rows.get(key),
      setItem: (k: string, v: string) => rows.set(k, v),
      removeItem: (k: string) => rows.delete(k),
    })
    vi.useFakeTimers().setSystemTime(new Date('2026-12-31T16:00:00Z'))
    track('visit')
    expect(rows.size).toBe(0)
    enroll()
    track('start', { source: 'camera', id: 'demo', exercise: 'squat', private: 'EXCLUDE_ME' })
    saveFeedback('9', '=1+2')
    const log = readPilot()!
    expect(log.entries).toHaveLength(3)
    expect(pilotCsv(log)).not.toContain('EXCLUDE_ME')
    expect(pilotCsv(log)).toContain("'=1+2")
    vi.setSystemTime(new Date('2027-01-07T16:00:00Z'))
    expect(pilotActive(log)).toBe(false)
    track('visit')
    expect(readPilot()?.entries).toHaveLength(3)
    withdraw()
    expect(rows.size).toBe(0)
  })
})

import { formFor, vectorize } from '../src/care'
it('uses detailed scoring only with all four fields, including a zero fee', () => {
  const detail = { ...draft, state: '41326', fee: '0', gender: '1', breed: '307' }
  const pet = parseDraft(detail)
  expect(formFor(pet)).toBe('detail')
  expect(formFor(parseDraft({ ...detail, fee: '' }))).toBe('quick')
  expect(toDraft(pet)).toEqual(detail)
  expect(parseBatch(toCsv([detail]))[0].model).toBe('detail')
  expect(parseBatch(toCsv([detail]))[0].score).toBe(scoreCare(pet).score)
  expect(() => parseDraft({ ...detail, breed: '266' })).toThrow(/Breed/)
  expect(() => parseDraft({ ...detail, state: '41329' })).toThrow(/state/)
})
it('keeps the sponsor administration fee separate from care', () => {
  const s = { ...base, service: 10, premium: 0.5 }
  const b = estimate(s)
  expect(b.breakEvenFee).toBe(23.15)
  expect(estimate({ ...s, administration: b.breakEvenFee })).toMatchObject({ margin: 0, care: b.care })
})

it('holds back all optional values until the four-field extension is complete',()=>{
 expect(vectorize({...p,breed:109,gender:1,fee:90})).toEqual(vectorize(p))
})
