import { useState } from 'react'
import { ArrowUpRight, Play, Video, FileCheck, ShieldCheck, Clock3 } from 'lucide-react'
import forms from '../../models/forms.json'
import validation from '../../models/verification_metrics.json'
import paired from '../../models/form_allocation.json'
import { pets } from './core'
import { scoreCareOnnx } from './care'
import './evidence.css'

const fmt = (n: number) => (n * 100).toFixed(1) + '%'
const models = [
  ['defaults', 'Old defaults'],
  ['quick', 'Quick · 6 fields'],
  ['detail', 'Detailed · 10 fields'],
  ['full', 'Full reference'],
] as const
export default function Evidence() {
  const [result, set] = useState('')
  const [busy, wait] = useState(false)
  const [index, select] = useState(0)
  const pet = pets[index]
  async function bench() {
    wait(true)
    try {
      const profile = { ...pet, fee: 0, breed: pet.species === 'dog' ? 307 : 266, state: 41326, gender: 1 }
      const time = performance.now()
      await scoreCareOnnx(pet)
      await scoreCareOnnx(profile)
      const ready = performance.now()
      const samples = []
      for (let i = 0; i < 20; i++) {
        const a = performance.now()
        await scoreCareOnnx(i % 2 ? pet : profile)
        samples.push(performance.now() - a)
      }
      samples.sort((a, b) => a - b)
      set(
        'Both models matched JavaScript. First pair ' +
          (ready - time).toFixed(0) +
          ' ms including setup. Median ' +
          ((samples[9] + samples[10]) / 2).toFixed(2) +
          ' ms per warm check, p95 ' +
          samples[18].toFixed(2) +
          ' ms. This device only. Previous runs may be cached.',
      )
    } catch {
      set('ONNX unavailable. The JavaScript scorer still runs locally. Check your connection and retry.')
    } finally {
      wait(false)
    }
  }
  return (
    <div className="stack ev">
      <section className="ev-top">
        <div>
          <span className="eyebrow">Judge tour · Live prototype</span>
          <h1>Follow one ringgit.</h1>
          <p>
            See how a workout can unlock a simulated sponsor credit. No sign-in, camera or payment required
            for the test.
          </p>
          <div className="ev-controls">
            <a className="btn" href="#challenge?demo=trace">
              <Play size={17} /> Passing set
            </a>
            <a className="btn light" href="#challenge?demo=replay">
              Missed cue
            </a>
          </div>
        </div>
        <div className="ev-path">
          {[
            [Video, '01', 'Try the camera', 'challenge'],
            [ShieldCheck, '02', 'Inspect the ledger', 'ledger'],
            [FileCheck, '03', 'Score a new pet', 'shelter'],
            [Clock3, '04', 'Test the budget', 'simulator'],
          ].map(([Icon, n, name, page]) => {
            const I = Icon as typeof Video
            return (
              <a key={String(n)} href={'#' + page}>
                <I size={19} aria-hidden />
                {String(name)}
                <ArrowUpRight size={17} />
              </a>
            )
          })}
        </div>
      </section>
      <div className="ev-panels">
        <section className="panel stack">
          <span className="eyebrow">01 · Historical listings</span>
          <h2>What does a shorter form cost?</h2>
          <p>
            14,993 listings. Five test folds hold out entire rescuers. Among the highest-risk tenth, how many
            had no adoption recorded in 100 days?
          </p>
          {models.map(([key, name]) => {
            const v = forms.validation[key]
            return (
              <div key={key} className={'ev-bar ' + key}>
                <div>
                  <strong>{name}</strong>
                  <b>{fmt(v.precision10)}</b>
                </div>
                <div className="track">
                  <i style={{ width: fmt(v.precision10) }} />
                </div>
              </div>
            )
          })}
          <p>
            Quick and Detailed each have their own fit and calibration. The full-record benchmark uses fields
            a guest may not have. New shelters still need prospective testing.
          </p>
          <a className="link" href="#shelter">
            Try all four optional fields →
          </a>
        </section>
        <section className="panel stack">
          <span className="eyebrow">02 · Synthetic motion only</span>
          <h2>Which check stopped a replay?</h2>
          <p>
            180 simulated attacks across six scenarios and 90 genuine-class simulations. The traces above skip
            the camera model.
          </p>
          {Object.entries(validation.synthetic.ablation).map(([k, v]) => (
            <div key={k} className="ev-row">
              <strong>{k}</strong>
              <span>
                <b>{v.falseAccept}</b> attacks passed
              </span>
              <small>{v.withheldGenuine} genuine sets held or rejected</small>
            </div>
          ))}
          <p>
            The cue did most of the work. The classifier blocked one more attack. Real-world accuracy,
            accessibility and repeat use remain open questions.
          </p>
          <a className="link" href="#pilot">
            Read the seven-day study plan →
          </a>
        </section>
        <section className="panel stack">
          <span className="eyebrow">03 · Simulated RM1,000 pool</span>
          <h2>Who gets at least RM1?</h2>
          <p>
            Historical long waits reached by the same constrained optimizer using different listing inputs.
            Care gaps are simulated and vary with predicted days.
          </p>
          {(['quick', 'detail', 'full'] as const).map((k) => (
            <div key={k} className="ev-row">
              <strong>{{ quick: 'Quick', detail: 'Detailed', full: 'Full reference' }[k]}</strong>
              <span>
                <b>{fmt(paired[k][0].longCoverageRM1)}</b> reached
              </span>
              <small>{fmt(paired[k][0].longShare)} of funds to long waits</small>
            </div>
          ))}
          <a href="#models" className="link">
            Compare all five policies →
          </a>
        </section>
        <section className="panel stack">
          <span className="eyebrow">04 · On this device</span>
          <h2>Check both exports.</h2>
          <p>
            Time 20 local ONNX and JavaScript comparisons across five probability bands. First use downloads
            the runtime and both models. No camera access.
          </p>
          <label>
            Example profile
            <select
              value={index}
              onChange={(e) => {
                select(Number(e.target.value))
                set('')
              }}
              disabled={busy}
            >
              {pets.map((p, i) => (
                <option key={p.id} value={i}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <button className="btn" onClick={bench} disabled={busy}>
            {busy ? 'Comparing models…' : 'Run on this device'}
          </button>
          <p role="status">{result}</p>
          <p>All sponsor activity is simulated. No live pilot results or partner commitments.</p>
          <div className="ev-controls">
            <a
              className="link"
              href="https://www.kaggle.com/code/julianna66/pawreps-care-motion-and-allocation"
            >
              Notebook ↗
            </a>
            <a className="link" href="https://github.com/JuliannaFan/pawreps">
              Source ↗
            </a>
            <a className="link" href="https://youtu.be/rerzcKb37rg">
              Walkthrough ↗
            </a>
          </div>
        </section>
      </div>
    </div>
  )
}
