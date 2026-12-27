import { useState, type FormEvent } from 'react'
import { Download } from 'lucide-react'
import type { Exercise, Result } from './motion'
import { download } from './core'

const labels = {
  genuine: 'Genuine movement',
  shake: 'Shaking the camera',
  replay: 'Screen replay',
  partial: 'Partial movements',
  proxy: 'Stand-in ignoring the cue',
  still: 'Still pose',
  loop: 'Looped clip',
}

const conditions = {
  ageBand: ['Age band', '18–24', '25–34', '35–49', '50–64', '65+'],
  device: ['Camera device', 'phone', 'tablet', 'laptop', 'webcam'],
  light: ['Lighting', 'daylight', 'indoor', 'dim', 'backlit'],
  distance: ['Distance to camera', 'under 1 m', '1–2 m', '2–3 m', 'over 3 m'],
}

export default function StudyExport({ result, exercise }: { result: Result; exercise: Exercise }) {
  const [agreed, agree] = useState(false)
  const [exported, mark] = useState(false)
  const [sample] = useState(() => crypto.randomUUID())
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!agreed || !event.currentTarget.reportValidity()) return
    const values = new FormData(event.currentTarget)
    const row = {
      sample,
      source: 'camera',
      person: String(values.get('person')).toUpperCase(),
      exercise,
      kind: values.get('kind'),
      manualReps: Number(values.get('manualReps')),
      reps: result.reps,
      passedCue: Number(result.passedCue),
      ...result.features,
      ageBand: values.get('ageBand'),
      device: values.get('device'),
      light: values.get('light'),
      distance: values.get('distance'),
      consent: 'yes',
      schema: 'motion-1',
    }
    // Constrained choices and a pseudonymous code only. No contact or free-text fields.
    const quote = (x: unknown) => '"' + String(x).replaceAll('"', '""') + '"'
    const csv =
      [Object.keys(row), Object.values(row)].map((cells) => cells.map(quote).join(',')).join('\r\n') +
      '\r\n'
    download(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'motion-' + sample + '.csv')
    mark(true)
  }
  return (
    <details className="panel">
      <summary style={{ cursor: 'pointer', fontWeight: 700 }}>
        Optional movement study · Save this set
      </summary>
      <form
        className="stack"
        autoComplete="off"
        onSubmit={submit}
        style={{ marginTop: '1rem', textAlign: 'left' }}
      >
        <p>
          For adults in supervised test sessions. This separate study checks rep counts and rejection
          errors. Skip it without affecting your reward.
        </p>
        <p>
          One local CSV contains a participant code, trial label, counts, hand check, ten movement
          statistics and optional conditions. It excludes images, raw joints and names. Nothing uploads.
        </p>
        <p>
          The same code links your sets. This can make them identifiable. Share privately only if you
          choose. Delete your download or request removal by code before aggregation. The organizer should
          erase individual rows within 30 days of study end.
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => {
              agree(e.target.checked)
              mark(false)
            }}
            required
          />
          I am 18 or older and agree to export this set for the movement study.
        </label>
        {agreed && (
          <>
            <label>
              Assigned participant code
              <input
                name="person"
                placeholder="e.g. P80412"
                pattern="[Pp][0-9]{5}"
                title="Use P and five digits"
                maxLength={6}
                required
              />
            </label>
            <small>Use the same code for every set. Do not use personal details.</small>
            <label>
              Planned trial
              <select name="kind" required defaultValue="">
                <option value="" disabled>
                  Choose a trial
                </option>
                {Object.entries(labels).map(([k, v]) => (
                  <option value={k} key={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Observer’s full rep count
              <input
                type="number"
                name="manualReps"
                required
                min={0}
                max={200}
                step={1}
                inputMode="numeric"
              />
            </label>
            <small>Use the independent count recorded during the set. Exclude the hand check.</small>
            {Object.entries(conditions).map(([key, [title, ...options]]) => (
              <label key={key}>
                {title} · optional
                <select name={key}>
                  <option value="unknown">Skip</option>
                  {options.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            ))}
            <button className="btn" type="submit">
              Download study CSV <Download size={16} aria-hidden />
            </button>
            {exported && (
              <p role="status">
                Download requested. Keep one file per set. You decide whether to share it.
              </p>
            )}
          </>
        )}
      </form>
    </details>
  )
}
