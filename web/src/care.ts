import data from '../../models/care.json'
import metrics from '../../models/metrics.json'
import modelUrl from '../../models/care.onnx?url'
import ortMjsUrl from '../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url'
import ortWasmUrl from '../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url'

export type CareInput = {
  species: 'cat' | 'dog'
  ageMonths: number
  photos: number
  special: boolean
  sterilized?: boolean
  vaccinated?: boolean
  description?: string
  fee?: number
  state?: number
  videos?: number
  breed?: number
  gender?: number
  size?: number
  quantity?: number
  secondBreed?: number
  colors?: [number, number, number]
  furLength?: number
  dewormed?: boolean
}

export type CareScore = {
  days: number
  p30: number
  p100: number
  score: number
  reasons: string[]
  synthetic: boolean
}

export const careMetrics = metrics

// Impute omitted form fields at scoring time only. These assumptions are listed in docs/CARE.md.
export function vectorize(p: CareInput) {
  const flag = (v?: boolean) => (v == null ? 3 : v ? 1 : 2)
  const txt = p.description?.trim() || ''
  const colors = p.colors ?? [1, 0, 0]
  const fields: Record<string, number> = {
    Type: p.species === 'dog' ? 1 : 2,
    Age: p.ageMonths,
    Breed1: p.breed ?? (p.species === 'dog' ? 307 : 266),
    Breed2: p.secondBreed ?? 0,
    Gender: p.gender ?? 2,
    Color1: colors[0],
    Color2: colors[1],
    Color3: colors[2],
    MaturitySize: p.size ?? 2,
    FurLength: p.furLength ?? 1,
    Vaccinated: flag(p.vaccinated),
    Dewormed: flag(p.dewormed),
    Sterilized: flag(p.sterilized),
    Health: p.special ? 2 : 1,
    Quantity: p.quantity ?? 1,
    Fee: p.fee ?? 0,
    State: p.state ?? 41326,
    Characters: [...txt].length,
    Words: txt ? txt.split(/\s+/u).length : 0,
    PhotoAmt: p.photos,
    VideoAmt: p.videos ?? 0,
  }
  return data.features.map((name) => {
    const value = fields[name]
    if (!Number.isFinite(value) || value < 0)
      throw new Error('Invalid input for ' + name)
    return Math.round(value)
  })
}

// Same roots, nodes and calibration parameters as care.onnx. Avoid loading Wasm on the homepage.
export function careProbabilities(x: number[]): number[] {
  const logits = [0, 0, 0, 0, 0]
  for (let i = 0; i < data.roots.length; i++) {
    let node = data.nodes[data.roots[i]]
    while (node[2] !== node[3]) {
      node = data.nodes[x[node[0]] <= node[1] ? node[2] : node[3]]
    }
    logits[i % 5] += node[4]
  }
  const first = logits.slice(0, 4).map(Math.exp)
  const sum = first.reduce((a, b) => a + b, 0)
  const [slope, bias] = data.platt
  const p100 = 1 / (1 + Math.exp(-(slope * (logits[4] - Math.log(sum)) + bias)))
  return [...first.map((x) => (x / sum) * (1 - p100)), p100]
}

function describe(p: CareInput, probs: number[]): CareScore {
  const p100 = probs[4]
  const p30 = probs[3] + p100
  const facts: Record<string, string> = {
    Age: p.ageMonths + (p.ageMonths === 1 ? ' month old' : ' months old'),
    Type: p.species === 'cat' ? 'Cat profile' : 'Dog profile',
    PhotoAmt:
      p.photos + (p.photos === 1 ? ' listing photo' : ' listing photos'),
    Health: p.special ? 'Special care flagged' : 'No special care flagged',
  }
  if (p.vaccinated != null)
    facts.Vaccinated = p.vaccinated ? 'Vaccinated' : 'Unvaccinated'
  if (p.sterilized != null)
    facts.Sterilized = p.sterilized ? 'Sterilized' : 'Unsterilized'
  // Display facts sorted by global split gain, never a causal or medical explanation.
  const reasons = data.features
    .map((key, i) => ({ fact: facts[key], gain: data.gain[i] }))
    .filter((x) => x.fact && x.gain > 0)
    .sort((a, b) => b.gain - a.gain)
    .slice(0, 3)
    .map((x) => x.fact)
  return {
    p30,
    p100,
    score: Math.round(100 * (0.7 * p100 + 0.3 * p30)),
    days: Math.round(4 * probs[1] + 19 * probs[2] + 65 * probs[3] + 120 * p100),
    reasons,
    synthetic: metrics.synthetic,
  }
}

export function scoreCare(p: CareInput): CareScore {
  return describe(p, careProbabilities(vectorize(p)))
}

async function startSession() {
  const ort = await import('onnxruntime-web/wasm')
  ort.env.wasm.numThreads = 1
  ort.env.wasm.wasmPaths = {
    mjs: new URL(ortMjsUrl, document.baseURI).href,
    wasm: new URL(ortWasmUrl, document.baseURI).href,
  }
  const session = await ort.InferenceSession.create(modelUrl, {
    executionProviders: ['wasm'],
  })
  return { ort, session }
}
let active: ReturnType<typeof startSession> | undefined

export async function scoreCareOnnx(p: CareInput): Promise<CareScore> {
  const x = vectorize(p)
  active ??= startSession().catch((error) => {
    active = undefined
    throw error
  })
  const { ort, session } = await active
  const result = await session.run({
    X: new ort.Tensor('float32', Float32Array.from(x), [1, x.length]),
  })
  const probs = Array.from(result.probabilities.data as Float32Array)
  const js = careProbabilities(x)
  if (
    probs.length !== 5 ||
    probs.some((v, i) => !(Math.abs(v - js[i]) < metrics.parity.tolerance))
  ) {
    throw new Error('CareNeed portable model mismatch')
  }
  return describe(p, probs)
}
