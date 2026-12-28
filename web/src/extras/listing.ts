import Papa from 'papaparse'
import { formFor, scoreCare, type CareInput } from '../care'

export const purposes = ['Food', 'Vaccines', 'Spay care', 'Vet care'] as const
export type Language = 'en' | 'ms' | 'zh'
export type Listing = CareInput & { name: string; need: string; target: number; raised: number }
// Hand-curated common choices. No listing records or label files are distributed.
export const states: Record<string, string> = {
  '41336': 'Johor',
  '41325': 'Kedah',
  '41367': 'Kelantan',
  '41401': 'Kuala Lumpur',
  '41415': 'Labuan',
  '41324': 'Melaka',
  '41332': 'Negeri Sembilan',
  '41335': 'Pahang',
  '41330': 'Perak',
  '41380': 'Perlis',
  '41327': 'Penang',
  '41345': 'Sabah',
  '41342': 'Sarawak',
  '41326': 'Selangor',
  '41361': 'Terengganu',
}
export const breeds: Record<string, Record<string, string>> = {
  dog: {
    307: 'Mixed breed',
    109: 'Golden retriever',
    141: 'Labrador retriever',
    103: 'German shepherd',
    20: 'Beagle',
    60: 'Chihuahua',
    119: 'Husky',
    179: 'Poodle',
    178: 'Pomeranian',
    205: 'Shih tzu',
  },
  cat: {
    266: 'Domestic shorthair',
    265: 'Domestic medium hair',
    264: 'Domestic longhair',
    285: 'Persian',
    292: 'Siamese',
    251: 'British shorthair',
    243: 'American shorthair',
    276: 'Maine coon',
    288: 'Ragdoll',
    299: 'Tabby',
    247: 'Bengal',
  },
}
export type Draft = Partial<Record<'fee' | 'state' | 'gender' | 'breed', string>> &
  Record<
    | 'name'
    | 'species'
    | 'ageMonths'
    | 'photos'
    | 'special'
    | 'sterilized'
    | 'vaccinated'
    | 'need'
    | 'target'
    | 'raised',
    string
  >
export const columns: (keyof Draft)[] = [
  'name',
  'species',
  'ageMonths',
  'photos',
  'special',
  'sterilized',
  'vaccinated',
  'need',
  'target',
  'raised',
]

export function toDraft(p: Listing): Draft {
  const yesNo = (v?: boolean) => (v == null ? 'unknown' : v ? 'yes' : 'no')
  return {
    state: p.state?.toString() ?? '',
    gender: p.gender?.toString() ?? '',
    breed: p.breed?.toString() ?? '',
    fee: p.fee?.toString() ?? '',
    name: p.name,
    species: p.species,
    ageMonths: String(p.ageMonths),
    photos: String(p.photos),
    special: yesNo(p.special),
    sterilized: yesNo(p.sterilized),
    vaccinated: yesNo(p.vaccinated),
    need: p.need,
    target: String(p.target),
    raised: String(p.raised),
  }
}
export function parseDraft(row: Partial<Draft>): Listing {
  const name = row.name?.trim() ?? ''
  if (!name || name.length > 30 || /[<>\r\n]|^[=+@-]/.test(name))
    throw Error('Enter a short pet name without special markup.')
  const species = row.species?.toLowerCase()
  if (species !== 'cat' && species !== 'dog') throw Error('Species must be dog or cat.')
  function whole(key: keyof Draft, min: number, max: number) {
    const s = row[key] ?? ''
    if (!/^\d+$/.test(s) || +s < min || +s > max)
      throw Error(key + ' must be a whole number from ' + min + ' to ' + max + '.')
    return +s
  }
  function flag(key: keyof Draft) {
    const v = row[key]?.toLowerCase()
    if (key !== 'special' && v === 'unknown') return undefined
    if (v !== 'yes' && v !== 'no')
      throw Error(key + ' must be yes or no' + (key === 'special' ? '.' : ', or unknown.'))
    return v === 'yes'
  }
  const need = purposes.find((n) => n.toLowerCase() === row.need?.toLowerCase())
  if (!need) throw Error('Use Food, Vaccines, Spay care or Vet care.')
  const target = whole('target', 1, 100000)
  const raised = whole('raised', 0, target)
  const detail = {
    state: row.state ? whole('state', 41324, 41415) : undefined,
    gender: row.gender ? whole('gender', 1, 3) : undefined,
    fee: row.fee ? whole('fee', 0, 100000) : undefined,
    breed: row.breed ? whole('breed', 1, 307) : undefined,
  }
  if (detail.state && !states[detail.state]) throw Error('Select a listed Malaysian state.')
  if (
    detail.breed &&
    !(species === 'dog'
      ? detail.breed <= 240 || detail.breed === 307
      : detail.breed >= 241 && detail.breed <= 306)
  )
    throw Error('Breed code does not match species.')
  return {
    name,
    species,
    ...detail,
    ageMonths: whole('ageMonths', 0, 360),
    photos: whole('photos', 0, 100),
    special: !!flag('special'),
    vaccinated: flag('vaccinated'),
    sterilized: flag('sterilized'),
    need,
    target,
    raised,
  }
}

export const wording = {
  en: {
    food: ['food', 'vaccinations', 'spay care', 'veterinary care'],
    dog: 'dog',
    cat: 'cat',
    demo: 'Simulated fundraiser',
    draft: 'Preview only. No approved sponsor or real payments.',
    join: 'Try the 60-second demo',
    goal: 'Care goal',
    remaining: 'Remaining',
  },
  ms: {
    food: ['makanan', 'vaksinasi', 'pemandulan', 'rawatan veterinar'],
    dog: 'Anjing',
    cat: 'Kucing',
    demo: 'Simulasi kutipan dana',
    draft: 'Pratonton sahaja. Tiada penaja yang diluluskan atau bayaran sebenar.',
    join: 'Cuba demo 60 saat',
    goal: 'Sasaran penjagaan',
    remaining: 'Baki',
  },
  zh: {
    food: ['食物', '疫苗', '绝育护理', '兽医护理'],
    dog: '狗',
    cat: '猫',
    demo: '模拟筹款',
    draft: '仅供预览，尚未获批赞助，不会收取真实款项。',
    join: '体验 60 秒挑战',
    goal: '护理目标',
    remaining: '待筹',
  },
}
export function listingCopy(p: Listing, lang: Language, approved: boolean) {
  const w = wording[lang],
    need = w.food[purposes.findIndex((n) => n === p.need)]
  const { name, ageMonths: age, target, raised } = p
  const facts = {
    en:
      name +
      ' is a ' +
      age +
      '-month-old ' +
      w[p.species] +
      '. The care goal is RM' +
      target +
      ' for ' +
      need +
      '. RM' +
      raised +
      ' raised so far.',
    ms:
      name +
      ' · ' +
      w[p.species] +
      ' berumur ' +
      age +
      ' bulan. Sasaran RM' +
      target +
      ' untuk ' +
      need +
      '. RM' +
      raised +
      ' telah dikumpulkan.',
    zh:
      name +
      ' 是一只 ' +
      age +
      ' 个月大的' +
      w[p.species] +
      '。' +
      need +
      '目标为 RM' +
      target +
      '，目前已筹 RM' +
      raised +
      '。',
  }
  return [w.demo, facts[lang], approved ? w.join : w.draft].join('\n')
}

// This offline draft has no scripts, requests, forms, live links or tracking.
export function offlinePage(p: Listing, lang: Language) {
  const escape = (s: string) =>
    s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
  return (
    '<!doctype html><html lang="' +
    lang +
    '"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'">' +
    '<title>PawReps · ' +
    escape(p.name) +
    '</title><style>body{margin:0;padding:8vw;background:#f8f8f3;color:#20251f;font:1.2rem/1.55 system-ui}main{max-width:560px;margin:auto;padding:6%;border-radius:30px;background:white;overflow-wrap:anywhere}b{color:#246447}h1{letter-spacing:-.05em}p{white-space:pre-line}progress{width:100%;accent-color:#246447}</style>' +
    '<main><b>PawReps</b><h1>' +
    escape(p.name) +
    '</h1><p>' +
    escape(listingCopy(p, lang, false)) +
    '</p><progress aria-label="' +
    wording[lang].goal +
    '" value="' +
    p.raised +
    '" max="' +
    p.target +
    '"></progress><p>' +
    wording[lang].remaining +
    ' · RM' +
    (p.target - p.raised) +
    '</p></main></html>'
  )
}
export type BatchRow = {
  model: string
  row: number
  name: string
  score: number | string
  careDays: number | string
  p30: number | string
  p100: number | string
  error: string
}
export function parseBatch(csv: string): BatchRow[] {
  if (csv.length > 1_000_000) throw Error('Use a CSV smaller than 1 MB.')
  const result = Papa.parse<Partial<Draft>>(csv, {
    header: true,
    skipEmptyLines: 'greedy',
    delimiter: ',',
    transformHeader: (x) => x.trim(),
    transform: (x) => x.trim(),
  })
  if (result.errors.length) throw Error('Check the CSV format. ' + result.errors[0].message)
  if (columns.some((c) => !result.meta.fields?.includes(c)))
    throw Error('Missing required column. Use the template headers.')
  if (!result.data.length || result.data.length > 1000) throw Error('Use 1 to 1,000 data rows.')
  return result.data.map((r, i) => {
    const row = i + 2
    try {
      const p = parseDraft(r)
      const s = scoreCare(p)
      return {
        row,
        name: p.name,
        model: formFor(p),
        score: s.score,
        careDays: s.days,
        p30: +s.p30.toFixed(5),
        p100: +s.p100.toFixed(5),
        error: '',
      }
    } catch (e) {
      return {
        row,
        name: '',
        model: '',
        score: '',
        careDays: '',
        p30: '',
        p100: '',
        error: e instanceof Error ? e.message : 'Invalid row',
      }
    }
  })
}
export function toCsv(data: Draft[] | BatchRow[]) {
  return '\ufeff' + Papa.unparse<Draft | BatchRow>(data, { escapeFormulae: true })
}
