import quick from '../../models/quick/care.json'
import detail from '../../models/detail/care.json'
import detailURL from '../../models/detail/care.onnx?url'
import metrics from '../../models/metrics.json'
import modelUrl from '../../models/quick/care.onnx?url'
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

export const formFor = (p: CareInput) =>
  [p.state, p.gender, p.fee, p.breed].every((v) => v != null) ? 'detail' : 'quick'
const modelFor = (p: CareInput) => (formFor(p) === 'detail' ? detail : quick)
// Unused inputs have no independent splits. Use precisely the notebook schema.
export function vectorize(p: CareInput) {
  const flag = (v?: boolean) => (v == null ? 3 : v ? 1 : 2)
  const extended = formFor(p) === 'detail'
  const fields: Record<string, number> = {
    Type: p.species === 'dog' ? 1 : 2,
    Age: p.ageMonths,
    Breed1: extended ? p.breed! : p.species === 'dog' ? 307 : 266,
    Breed2: 0,
    Gender: extended ? p.gender! : 2,
    Color1: 1,
    Color2: 0,
    Color3: 0,
    MaturitySize: 2,
    FurLength: 1,
    Vaccinated: flag(p.vaccinated),
    Dewormed: 3,
    Sterilized: flag(p.sterilized),
    Health: p.special ? 2 : 1,
    Quantity: 1,
    Fee: extended ? p.fee! : 0,
    State: extended ? p.state! : 41326,
    Characters: 0,
    Words: 0,
    PhotoAmt: p.photos,
    VideoAmt: 0,
  }
  return modelFor(p).features.map((name) => {
    const value = fields[name]
    if (!Number.isFinite(value) || value < 0) throw new Error('Invalid input for ' + name)
    return Math.round(value)
  })
}

// Same roots, nodes and calibration parameters as care.onnx. Avoid loading Wasm on the homepage.
export function careProbabilities(x: number[], data = quick): number[] {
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
    PhotoAmt: p.photos + (p.photos === 1 ? ' listing photo' : ' listing photos'),
    Health: p.special ? 'Special care flagged' : 'No special care flagged',
  }
  if (p.vaccinated != null) facts.Vaccinated = p.vaccinated ? 'Vaccinated' : 'Unvaccinated'
  if (p.sterilized != null) facts.Sterilized = p.sterilized ? 'Sterilized' : 'Unsterilized'
  // Display facts sorted by global split gain, never a causal or medical explanation.
  const data = modelFor(p)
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
  return describe(p, careProbabilities(vectorize(p), modelFor(p)))
}

async function startSession(url: string) {
  const ort = await import('onnxruntime-web/wasm')
  ort.env.wasm.numThreads = 1
  ort.env.wasm.wasmPaths = {
    mjs: new URL(ortMjsUrl, document.baseURI).href,
    wasm: new URL(ortWasmUrl, document.baseURI).href,
  }
  const session = await ort.InferenceSession.create(url, {
    executionProviders: ['wasm'],
  })
  return { ort, session }
}
const sessions = new Map<string, ReturnType<typeof startSession>>()

export async function scoreCareOnnx(p: CareInput): Promise<CareScore> {
  const x = vectorize(p)
  const url = formFor(p) === 'detail' ? detailURL : modelUrl
  const active =
    sessions.get(url) ??
    startSession(url).catch((error) => {
      sessions.delete(url)
      throw error
    })
  sessions.set(url, active)
  const { ort, session } = await active
  const result = await session.run({
    X: new ort.Tensor('float32', Float32Array.from(x), [1, x.length]),
  })
  const probs = Array.from(result.probabilities.data as Float32Array)
  const js = careProbabilities(x, modelFor(p))
  if (probs.length !== 5 || probs.some((v, i) => !(Math.abs(v - js[i]) < metrics.parity.tolerance))) {
    throw new Error('CareNeed portable model mismatch')
  }
  return describe(p, probs)
}
