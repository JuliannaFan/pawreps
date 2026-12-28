import { useEffect, useState, type ChangeEvent } from 'react'
import {
  ArrowRight,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Heart,
  PawPrint,
  Code2,
  CheckCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { formFor, scoreCare, scoreCareOnnx, type CareScore } from './care'
import { pets, raised, pct, useStore, capacity, download, urlFor, type Pet } from './core'
import {
  breeds,
  states,
  parseBatch,
  toCsv,
  parseDraft,
  toDraft,
  wording,
  purposes,
  listingCopy,
  offlinePage,
  type BatchRow,
  type Listing,
  type Language,
  type Draft,
} from './extras/listing'
import './shelter.css'

const languages: Language[] = ['en', 'ms', 'zh']
const names = { en: 'English', ms: 'Bahasa Melayu', zh: '中文' }
const fresh: Draft = {
  fee: '',
  state: '',
  gender: '',
  breed: '',
  name: '',
  species: 'dog',
  ageMonths: '24',
  photos: '1',
  special: 'no',
  sterilized: 'unknown',
  vaccinated: 'unknown',
  need: 'Food',
  target: '60',
  raised: '0',
}
const link = (p: Pet) => urlFor('challenge?pet=' + p.id)
const pageLink = (p: Pet, lang: Language) => urlFor('shelter?view=page&pet=' + p.id + '&lang=' + lang)
const csvDownload = (rows: Draft[] | BatchRow[], file: string) =>
  download(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }), file)
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success('Copied')
  } catch {
    window.prompt('Copy this text', text)
  }
}
function Widget({ pet }: { pet: Pet }) {
  const src = new URL('widget.js', document.baseURI).href
  const tag =
    '<script defer src="' + src + '"></script>\n<pawreps-widget pet-id="' + pet.id + '"></pawreps-widget>'
  return (
    <section className="panel sh-stack">
      <h2>Embed a challenge</h2>
      <p>Use this snippet on a listing page. It opens {pet.name}’s simulated challenge on this site.</p>
      <pre>{tag}</pre>
      <div className="sh-row">
        <button className="btn light" onClick={() => copy(tag)}>
          <Code2 size={16} aria-hidden />
          Copy widget code
        </button>
        <a className="link" href={'./widget.html?pet=' + pet.id} target="_blank" rel="noopener noreferrer">
          Open example <ExternalLink size={15} aria-hidden />
        </a>
      </div>
      <small>
        Only the six synthetic buddies have a sponsor allocation. Use the deployed site's code when embedding
        on another website.
      </small>
    </section>
  )
}

function LiveScore({ profile: p }: { profile: Listing }) {
  const key = JSON.stringify(p)
  const [prediction, set] = useState<{ key: string; onnx: boolean; s: CareScore }>()
  const current = prediction?.key === key ? prediction : null
  const s = current?.s ?? scoreCare(p)
  useEffect(() => {
    let stale = false
    const timer = setTimeout(() => {
      const input: Listing = JSON.parse(key)
      scoreCareOnnx(input)
        .then((next) => {
          if (!stale) set({ key, onnx: true, s: next })
        })
        .catch(() => {
          if (!stale) set({ key, onnx: false, s: scoreCare(input) })
        })
    }, 250)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [key])
  return (
    <section className="panel sh-stack sh-score">
      <div className="sh-row">
        <h2>CareNeed</h2>
        <span role="status">
          {!current
            ? 'Local score · checking ONNX'
            : current.onnx
              ? 'ONNX · checked'
              : 'Local model · fallback'}
        </span>
      </div>
      <div className="sh-value">
        <strong>{s.score}</strong>
        <span>/ 100</span>
      </div>
      <div className="sh-numbers">
        <div>
          <b>{s.days}</b>
          <small>Est. care days</small>
        </div>
        <div>
          <b>{pct(s.p30)}</b>
          <small>Over 30 days</small>
        </div>
        <div>
          <b>{pct(s.p100)}</b>
          <small>Over 100 days</small>
        </div>
      </div>
      <p>{s.reasons.join(' · ')}</p>
      <small>
        {s.synthetic ? 'Synthetic training data. ' : ''}The model estimates waiting time from listing details.
        Care costs and donations don’t affect this score.{' '}
        <strong>{formFor(p) === 'detail' ? 'Detailed model · 10 fields' : 'Quick model · 6 fields'}</strong>
      </small>
      {current && !current.onnx && (
        <small>Could not verify ONNX. Showing the same decision trees in JavaScript.</small>
      )}
      <a href="#models" className="link">
        See model limits <ArrowRight size={16} aria-hidden />
      </a>
    </section>
  )
}

function Preview({
  profile: p,
  approved,
  lang,
  available,
  standalone = false,
}: {
  profile: Listing
  approved?: Pet
  lang: Language
  available: boolean
  standalone?: boolean
}) {
  const w = wording[lang]
  return (
    <section className="panel sh-stack sh-preview" lang={lang}>
      <div className="sh-row">
        <span className="eyebrow">{w.demo}</span>
        <Heart size={20} aria-hidden />
      </div>
      {approved ? (
        <img src={approved.image} alt={p.name} />
      ) : (
        <div className="sh-empty">
          <PawPrint size={55} aria-hidden />
        </div>
      )}
      {standalone ? <h1>{p.name}</h1> : <h2>{p.name}</h2>}
      <p>{listingCopy(p, lang, !!approved).split('\n')[1]}</p>
      <progress value={p.raised} max={p.target} aria-label={w.goal} />
      <div className="sh-row">
        <b>
          RM{p.raised} / RM{p.target}
        </b>
        <span>
          {w.remaining} · RM{p.target - p.raised}
        </span>
      </div>
      {approved ? (
        available ? (
          <a className="btn" href={link(approved)}>
            {w.join} <ArrowRight size={16} aria-hidden />
          </a>
        ) : (
          <p lang="en">
            No sponsor slots available.{' '}
            <a href="#pets" className="link">
              Browse other buddies
            </a>
          </p>
        )
      ) : (
        <p className="sh-warn">{w.draft}</p>
      )}
    </section>
  )
}
function Batch() {
  const [rows, set] = useState<BatchRow[]>([])
  const [error, warn] = useState('')
  const [busy, loading] = useState(false)
  async function read(ev: ChangeEvent<HTMLInputElement>) {
    const f = ev.target.files?.[0]
    if (!f) return
    ev.target.value = ''
    set([])
    warn('')
    loading(true)
    try {
      if (f.size > 1_000_000) throw Error('Choose a file no larger than 1 MB.')
      set(parseBatch(await f.text()))
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Unable to read this file.')
    } finally {
      loading(false)
    }
  }
  const failures = rows.filter((r) => r.error).length
  return (
    <section className="panel sh-stack">
      <div className="sh-row">
        <h2>Score a batch</h2>
        <FileSpreadsheet aria-hidden />
      </div>
      <p>
        Download the example and replace the two sample rows. Keep the header. Each record is scored in this
        tab using the JavaScript export of CareNeed.
      </p>
      <div className="sh-row">
        <button
          className="btn light"
          onClick={() => csvDownload(pets.slice(0, 2).map(toDraft), 'pawreps-example.csv')}
        >
          <Download size={16} aria-hidden />
          Download template
        </button>
      </div>
      <label>
        CSV file · 1 MB or 1,000 rows maximum
        <input type="file" accept=".csv,text/csv" disabled={busy} onChange={read} />
      </label>
      <small>
        Use nicknames. Leave out personal or contact details. Files stay in memory until you leave this
        screen.
      </small>
      {error && (
        <div className="sh-warn" role="alert">
          {error}
        </div>
      )}
      {rows.length > 0 && (
        <>
          <div className="sh-row">
            <strong role="status">
              {rows.length - failures} scored · {failures} to fix
            </strong>
            <button className="btn" onClick={() => csvDownload(rows, 'pawreps-scores.csv')}>
              <Download size={16} aria-hidden />
              Export results
            </button>
          </div>
          <div className="sh-results" tabIndex={0} role="region" aria-label="Batch results">
            <table>
              <thead>
                <tr>
                  {['Row', 'Buddy', 'Score', 'Days', 'Over 30d', 'Over 100d', 'Validation'].map((h) => (
                    <th scope="col" key={h}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.row}>
                    <th scope="row">{r.row}</th>
                    <td>{r.name}</td>
                    <td>{r.score}</td>
                    <td>{r.careDays}</td>
                    <td>{r.error ? '' : pct(+r.p30)}</td>
                    <td>{r.error ? '' : pct(+r.p100)}</td>
                    <td>{r.error || 'Scored'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}

export default function Shelter({ query }: { query: URLSearchParams }) {
  const { lang: pref, log } = useStore()
  const [lang, language] = useState<Language>(languages.find((l) => l === query.get('lang')) || pref)
  const [mode, setMode] = useState<'one' | 'batch'>('one')
  const requested = query.get('pet')
  const sample = pets.find((p) => p.id === requested) || (requested == null ? pets[0] : undefined)
  const [base, choose] = useState(sample)
  const current = (p: Pet) => ({ ...p, raised: raised(p, log) })
  const [draft, set] = useState<Draft>(() => (base ? toDraft(current(base)) : fresh))
  const [edited, change] = useState(false)
  const approved = edited ? undefined : base
  function select(id: string) {
    const p = pets.find((p) => p.id === id)
    choose(p)
    change(false)
    set(p ? toDraft(current(p)) : fresh)
  }
  function bind(k: keyof Draft) {
    return {
      value: draft[k] ?? '',
      onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        change(true)
        set({ ...draft, ...(k === 'species' ? { breed: '' } : {}), [k]: e.target.value })
      },
    }
  }
  let profile: Listing | undefined
  let error = ''
  try {
    profile = parseDraft(draft)
  } catch (e) {
    error = e instanceof Error ? e.message : 'Check these fields.'
  }
  const available = !!approved && capacity(approved, log) > 0
  const locale = (
    <label className="sh-lang">
      Page language
      <select value={lang} onChange={(e) => language(e.target.value as Language)}>
        {languages.map((l) => (
          <option key={l} value={l}>
            {names[l]}
          </option>
        ))}
      </select>
    </label>
  )
  if (query.get('view') === 'page')
    return (
      <div className="sh-tools sh-page sh-stack">
        {profile && approved && requested ? (
          <>
            <Preview profile={profile} approved={approved} lang={lang} available={available} standalone />
            {locale}
          </>
        ) : (
          <div className="panel">
            <h1>Listing unavailable</h1>
            <p>This link does not match a demo buddy.</p>
          </div>
        )}
        <a className="link" href="#pets">
          Browse all demo buddies <ArrowRight size={16} aria-hidden />
        </a>
      </div>
    )
  const text = profile
    ? listingCopy(profile, lang, available) + (available && approved ? '\n' + link(approved) : '')
    : ''
  return (
    <div className="sh-tools">
      <div className="pagetop">
        <span className="eyebrow">Shelter tools</span>
        <h1>Plan a care campaign</h1>
        <p>
          Estimate a pet’s wait, prepare a fundraiser or score a list. Profiles stay in this tab. All funding
          is simulated.
        </p>
      </div>
      <div className="sh-switch">
        <button
          className={'btn' + (mode === 'one' ? '' : ' light')}
          aria-pressed={mode === 'one'}
          onClick={() => setMode('one')}
        >
          Single pet
        </button>
        <button
          className={'btn' + (mode === 'batch' ? '' : ' light')}
          aria-pressed={mode === 'batch'}
          onClick={() => setMode('batch')}
        >
          Batch CSV
        </button>
      </div>
      {mode === 'batch' ? (
        <Batch />
      ) : (
        <div className="sh-grid">
          <div className="sh-stack">
            <section className="panel sh-stack">
              <div className="sh-row">
                <h2>Pet profile</h2>
                <button className="link" onClick={() => select('')}>
                  New profile
                </button>
              </div>
              <label>
                Starting profile
                <select value={base?.id || ''} onChange={(e) => select(e.target.value)}>
                  <option value="">New profile</option>
                  {pets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · Synthetic buddy
                    </option>
                  ))}
                </select>
              </label>
              <div className="sh-grid sh-fields">
                <label>
                  Pet name
                  <input maxLength={30} placeholder="Pet nickname" {...bind('name')} />
                </label>
                <label>
                  Species
                  <select {...bind('species')}>
                    <option value="dog">Dog</option>
                    <option value="cat">Cat</option>
                  </select>
                </label>
                <label>
                  Age in months
                  <input type="number" min="0" max="360" {...bind('ageMonths')} />
                </label>
                <label>
                  Photo count
                  <input type="number" min="0" max="100" {...bind('photos')} />
                </label>
                {(['sterilized', 'vaccinated', 'special'] as const).map((key, i) => (
                  <label key={key}>
                    {['Sterilized', 'Vaccinated', 'Special care'][i]}
                    <select {...bind(key)}>
                      <option value="yes">Yes</option>
                      <option value="no">No</option>
                      {key !== 'special' && <option value="unknown">Unknown</option>}
                    </select>
                  </label>
                ))}
                <label>
                  Care purpose
                  <select {...bind('need')}>
                    {purposes.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Goal (RM)
                  <input type="number" min="1" max="100000" {...bind('target')} />
                </label>
                <label>
                  Raised (RM)
                  <input type="number" min="0" max={draft.target} {...bind('raised')} />
                </label>
              </div>
              <details className="sh-extra">
                <summary>Improve the estimate · 4 optional fields</summary>
                <p>
                  Complete all four to switch models. If a breed is missing, leave it blank to keep the quick
                  estimate.
                </p>
                <div className="sh-grid sh-fields">
                  <label>
                    Malaysian state
                    <select {...bind('state')}>
                      <option value="">Unknown</option>
                      {Object.entries(states)
                        .sort((a, b) => a[1].localeCompare(b[1]))
                        .map(([v, k]) => (
                          <option key={v} value={v}>
                            {k}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label>
                    Adoption fee (RM)
                    <input type="number" min="0" max="100000" placeholder="0 if free" {...bind('fee')} />
                  </label>
                  <label>
                    Sex
                    <select {...bind('gender')}>
                      <option value="">Unknown</option>
                      <option value="1">Male</option>
                      <option value="2">Female</option>
                      <option value="3">Mixed group</option>
                    </select>
                  </label>
                  <label>
                    Primary breed
                    <select {...bind('breed')}>
                      <option value="">Unknown or other</option>
                      {Object.entries(breeds[draft.species])
                        .sort((a, b) => a[1].localeCompare(b[1]))
                        .map(([v, k]) => (
                          <option key={v} value={v}>
                            {k}
                          </option>
                        ))}
                    </select>
                  </label>
                </div>
                <p role="status">
                  {[draft.state, draft.fee, draft.gender, draft.breed].filter(Boolean).length}/4 complete ·{' '}
                  {profile && formFor(profile) === 'detail'
                    ? 'Detailed model active'
                    : 'Quick model until complete'}
                </p>
              </details>
              {approved ? (
                <small>
                  <CheckCircle size={15} aria-hidden /> Sample buddy. Editing any fact creates a private
                  preview.
                </small>
              ) : (
                <div>
                  <small>
                    Custom drafts have no approved sponsor allocation. No information goes into the URL.
                  </small>
                  {base && (
                    <button className="link" onClick={() => select(base.id)}>
                      Restore {base.name}’s demo profile
                    </button>
                  )}
                </div>
              )}
              {error && (
                <div className="sh-warn" role="status">
                  {error}
                </div>
              )}
            </section>
            {profile && <LiveScore profile={profile} />}
          </div>
          <div className="sh-stack">
            {profile ? (
              <>
                <Preview profile={profile} approved={approved} lang={lang} available={available} />
                <section className="panel sh-stack">
                  <div className="sh-row">
                    <h2>Fundraising page</h2>
                    {locale}
                  </div>
                  <p className="sh-copy" lang={lang}>
                    {text}
                  </p>
                  <div className="sh-actions">
                    <button className="btn light" onClick={() => copy(text)}>
                      <Copy size={16} aria-hidden />
                      Copy text
                    </button>
                    {approved ? (
                      <>
                        <a className="btn" href={pageLink(approved, lang)}>
                          Open page <ArrowRight size={16} aria-hidden />
                        </a>
                        <button className="link" onClick={() => copy(pageLink(approved, lang))}>
                          Copy page link
                        </button>
                        {available && (
                          <button className="link" onClick={() => copy(link(approved))}>
                            Copy challenge link
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        className="btn"
                        onClick={() =>
                          download(
                            new Blob([offlinePage(profile, lang)], { type: 'text/html;charset=utf-8' }),
                            'pawreps-preview.html',
                          )
                        }
                      >
                        <Download size={16} aria-hidden />
                        Save preview
                      </button>
                    )}
                  </div>
                  {!approved && (
                    <small>
                      Saved HTML is a private, offline draft. It contains your entries.{' '}
                      <a href="#pets" className="link">
                        Choose a sponsored demo buddy
                      </a>
                    </small>
                  )}
                </section>
                {approved && available && <Widget pet={approved} />}
              </>
            ) : (
              <section className="panel sh-stack">
                <PawPrint aria-hidden />
                <h2>Waiting for a valid profile</h2>
                <p>Complete the fields to see the care estimate and page preview.</p>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
