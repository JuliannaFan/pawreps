import { useState } from 'react'
import { ArrowRight, ShieldCheck, Download, ClipboardList, Trash2 } from 'lucide-react'
import { Page, type Props } from './shared'
import { enroll, exportPilot, labelAttempt, pilotActive, readPilot, saveFeedback, withdraw } from './pilot'

export function Pilot(_props: Props) {
  const [log, refresh] = useState(readPilot)
  const [erase, confirmErase] = useState(false)
  const [note, show] = useState('')
  const [consent, agree] = useState(false)
  const active = log && pilotActive(log)
  const events = log?.entries || []
  const camera = events.filter((e) => e.event === 'start' && e.source === 'camera')
  const attempts = events.filter((e) => e.event === 'finish' && e.source === 'camera')
  const actions = events.filter((e) => e.event === 'flag')
  const previous = events.filter((e) => e.event === 'survey').at(-1)
  function action(fn: () => void, message: string) {
    try {
      fn()
      refresh(readPilot())
      show(message)
    } catch {
      show('Unable to save on this device. Check available storage or browser permissions.')
    }
  }
  return (
    <Page
      label="Optional research pilot"
      title="Help test PawReps"
      description="Try a challenge over seven days and tell us what worked. You can use the whole demo without joining."
    >
      {note && (
        <div className="px-feedback" role="status">
          {note}
        </div>
      )}
      <div className="px-grid">
        <section className="panel">
          <div className="px-cardhead">
            <h2>{!log ? 'Before you join' : active ? 'Pilot is on' : 'Pilot complete'}</h2>
            <ShieldCheck size={24} aria-hidden />
          </div>
          {!log ? (
            <>
              <p>
                We want to learn how often people return, finish challenges or choose to share. Joining is
                voluntary. You can skip questions or stop at any time.
              </p>
              <ul className="px-list">
                <li>
                  For seven calendar days this browser stores a random ID, visit dates, input type, activity,
                  attempts, reps, scores, decisions, demo actions and optional feedback.
                </li>
                <li>
                  Camera frames and video stay in memory on this device. No footage, landmarks, contact
                  details or location go into this log.
                </li>
                <li>
                  Nothing is sent automatically. Anyone with this browser profile may see local records. A
                  combination of dates and comments could identify you.
                </li>
                <li>
                  You may review and give the exported CSV to the pilot organizer for aggregate reporting. The
                  organizer should delete individual exports within 30 days of the pilot ending.
                </li>
                <li>
                  Withdraw here to erase the local pilot log. Delete downloaded copies separately. If you
                  shared one, ask the organizer to delete your file using its pilot ID before aggregation.
                </li>
              </ul>
              <label className="px-check">
                <input type="checkbox" checked={consent} onChange={(e) => agree(e.target.checked)} />I
                understand and consent to this seven-day pilot on this device.
              </label>
              <button
                className="btn"
                disabled={!consent}
                onClick={() => action(enroll, 'Pilot started. Try your first challenge.')}
              >
                Join pilot <ArrowRight size={17} aria-hidden />
              </button>
            </>
          ) : (
            <>
              <p>
                {active
                  ? 'Logging for seven calendar days starting ' + log.accepted + '.'
                  : 'Seven-day window closed. No new events are being logged.'}
              </p>
              <div className="px-statline">
                <div>
                  <small>Camera starts</small>
                  <strong>{camera.length}</strong>
                </div>
                <div>
                  <small>Finished</small>
                  <strong>{attempts.length}</strong>
                </div>
                <div>
                  <small>Passed</small>
                  <strong>{attempts.filter((a) => a.decision === 'pass').length}</strong>
                </div>
              </div>
              <p className="px-small">
                This browser only. These local totals include deliberate camera tests. The research report
                excludes attempts you mark as tests.
              </p>
              {active && (
                <a href="#challenge" className="btn">
                  Start a challenge <ArrowRight size={16} aria-hidden />
                </a>
              )}
              {camera.length > 0 && (
                <>
                  <h3 className="px-subhead">Camera attempts</h3>
                  <p className="px-small">
                    Mark any deliberate tests, such as playing a recording to the camera. You can also flag an
                    unfair review or rejection.
                  </p>
                  {[...camera].reverse().map((a, idx) => {
                    const result = attempts.find((e) => e.id === a.id)
                    const flag = actions.filter((e) => e.id === a.id).at(-1)
                    return (
                      <label className="px-field" key={a.event_id}>
                        <span>
                          #{camera.length - idx} · {a.day} · {a.exercise} · {result?.decision || 'unfinished'}
                        </span>
                        <select
                          disabled={!active}
                          value={flag?.label || 'normal'}
                          onChange={(e) =>
                            action(
                              () => labelAttempt(String(a.id), e.target.value),
                              'Attempt updated on this device.',
                            )
                          }
                        >
                          <option value="normal">Regular attempt</option>
                          <option value="test">Deliberate test</option>
                          {result && result.decision !== 'pass' && (
                            <option value="dispute">I think this decision was wrong</option>
                          )}
                        </select>
                      </label>
                    )
                  })}
                </>
              )}
              <h3 className="px-subhead">Your copy</h3>
              <p className="px-small">
                ID {log.user} · {events.length} local events. Review the CSV before sharing it privately with
                the organizer. Nothing uploads automatically.
              </p>
              <div className="px-actions">
                <button
                  className="btn light"
                  onClick={() => action(() => exportPilot(log), 'CSV prepared for download.')}
                >
                  <Download size={16} aria-hidden />
                  Export CSV
                </button>
                {!erase && (
                  <button className="px-link" onClick={() => confirmErase(true)}>
                    <Trash2 size={16} aria-hidden />
                    Withdraw &amp; erase
                  </button>
                )}
              </div>
              {erase && (
                <div role="group" aria-label="Confirm withdrawal">
                  <p>
                    Delete this device’s pilot log? Your regular demo history and downloaded copies will
                    remain.
                  </p>
                  <div className="px-actions">
                    <button
                      className="btn"
                      onClick={() =>
                        action(() => {
                          withdraw()
                          agree(false)
                          confirmErase(false)
                        }, 'Pilot off. Local pilot log deleted.')
                      }
                    >
                      Delete pilot log
                    </button>
                    <button className="btn light" onClick={() => confirmErase(false)}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
        <div className="px-column">
          {active && (
            <section className="panel">
              <div className="px-cardhead">
                <h2>Optional feedback</h2>
                <ClipboardList size={22} aria-hidden />
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const values = new FormData(e.currentTarget)
                  const nps = String(values.get('nps'))
                  const feedback = String(values.get('feedback')).trim()
                  if (!feedback && !nps) {
                    show('Choose a score or leave a comment before saving.')
                    return
                  }
                  action(
                    () => saveFeedback(nps, feedback),
                    'Feedback saved locally. Include it in your next export.',
                  )
                }}
              >
                <label className="px-field">
                  How likely are you to recommend PawReps to a friend?
                  <select name="nps" defaultValue={previous?.nps ?? ''}>
                    <option value="">Skip this question</option>
                    {Array.from({ length: 11 }, (_, i) => (
                      <option key={i} value={i}>
                        {i}
                        {i === 0 ? ' · Very unlikely' : i === 10 ? ' · Very likely' : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="px-field">
                  What would you change?
                  <textarea
                    rows={4}
                    name="feedback"
                    maxLength={360}
                    defaultValue={previous?.feedback ?? ''}
                    placeholder="Please leave out names, contact details and personal information."
                  />
                </label>
                <button className="btn">Save feedback</button>
                <p className="px-small">
                  Each response stays in the export. Only your latest rating counts toward NPS.
                </p>
              </form>
            </section>
          )}
          <section className="panel px-offer">
            <h2>{log ? 'What counts?' : 'What to try'}</h2>
            <p>
              Pick a pet, start a challenge and choose a movement that suits you. Try the seated option or
              stop at any point. Come back the next day if you can.
            </p>
            <p>
              The study counts live camera attempts separately from uploads, judge traces and simulated walks.
              Match and Premium buttons indicate interest. Every payment is simulated.
            </p>
            <p>Model training requires separate consent. Your pilot CSV contains no movement sequences.</p>
            {!log && (
              <a href="#challenge" className="px-link">
                Continue without joining <ArrowRight size={16} aria-hidden />
              </a>
            )}
          </section>
        </div>
      </div>
    </Page>
  )
}
