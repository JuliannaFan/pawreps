import { useState, useEffect } from 'react'
import { api, enabled, validRoom, type Board } from '../rooms'
import { urlFor, useStore, exName } from '../core'
import { randomId } from './pilot'
import { toast } from 'sonner'
async function copy(url: string) {
  try {
    await navigator.clipboard.writeText(url)
    toast.success('Link copied')
  } catch {
    window.prompt('Copy this link', url)
  }
}

export function LiveRoom() {
  const current = new URLSearchParams(location.hash.split('?')[1]).get('room')
  const room = validRoom(current) ? current : ''
  const [board, show] = useState<Board | null>(null),
    [msg, say] = useState(''),
    [loading, busy] = useState(false)
  const [id, setId] = useState(0)
  useEffect(() => {
    if (!room || !enabled()) return
    show(null)
    let alive = true
    async function load() {
      try {
        const b = await api<Board>('board', { room })
        if (alive) {
          show(b)
          say('')
        }
      } catch (e) {
        if (alive) say(e instanceof Error ? e.message : 'Room unavailable')
      }
    }
    load()
    const timer = setInterval(() => {
      if (!document.hidden) load()
    }, 20000)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [room, id])
  if (!enabled())
    return (
      <section className="panel stack">
        <div className="eyebrow">Live team room · Simulated RM20 pool</div>
        <h2>Race to twenty with friends</h2>
        <p>
          Create a room, copy its link and invite friends. Each passing camera round adds one point
          to the shared scoreboard. Only round summaries leave your device. Video stays local.
        </p>
        <div className="px-actions">
          <a
            className="btn"
            href="https://pawreps-rooms.onrender.com/#teams"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open live rooms ↗
          </a>
        </div>
        <small>
          Opens Render in a new tab. The free server may take a minute to wake up. Rooms reset when
          it restarts. You can also use the relay below.
        </small>
      </section>
    )
  async function create() {
    busy(true)
    try {
      const result = await api<{ room: string }>('create', {})
      location.hash = 'teams?room=' + result.room
    } catch {
      say('Could not open a room. Local challenges are still available.')
    } finally {
      busy(false)
    }
  }
  return (
    <section className="panel stack">
      <div className="eyebrow">Live team room · Simulated RM20 pool</div>
      <h2>{room ? 'Race to twenty' : 'Invite friends to a live room'}</h2>
      <p>
        One camera pass earns one room point. You can earn five a day, by UTC. This shared scoreboard is
        separate from your local ledger. Traces and clips never count.
      </p>
      <small>
        Anyone with the link sees anonymous scores. Opening a room uses a seven-day browser cookie. Rooms
        expire within seven days and can reset earlier if the free server restarts.
      </small>
      {!room ? (
        <button disabled={loading} className="btn" onClick={create}>
          Create room
        </button>
      ) : (
        <>
          {board && (
            <>
              <div className="ev-controls">
                <strong>
                  {board.budget - board.left} / {board.budget} earned · RM{board.left} left
                </strong>
                <button className="link" onClick={() => setId(id + 1)}>
                  Refresh
                </button>
              </div>
              <div className="track">
                <i style={{ width: (100 * (board.budget - board.left)) / board.budget + '%' }} />
              </div>
              {board.board.length ? (
                <ol>
                  {board.board.map((r) => (
                    <li key={r.alias}>
                      {r.alias}
                      {r.me ? ' (you)' : ''} · {r.points} points
                    </li>
                  ))}
                </ol>
              ) : (
                <p>No room passes yet. Start a live round to get on the board.</p>
              )}
              <p>
                Campaign report · {Object.values(board.totals).reduce((n, x) => n + x, 0)} starts ·{' '}
                {board.totals.pass || 0} credited · {board.totals.review || 0} in review ·{' '}
                {board.totals.reject || 0} rejected · {board.totals.expired || 0} expired
              </p>
              <div className="px-actions">
                {board.left > 0 && (
                  <a className="btn" href={'#challenge?room=' + room}>
                    Start room round
                  </a>
                )}
                <button className="btn light" onClick={() => copy(urlFor('teams?room=' + room))}>
                  Copy room link
                </button>
                <a
                  className="link"
                  download="room-summary.json"
                  href={
                    'data:application/json;charset=utf-8,' +
                    encodeURIComponent(
                      JSON.stringify(
                        {
                          simulated: true,
                          budget: board.budget,
                          left: board.left,
                          totals: board.totals,
                          participantsWithPoints: board.board.length,
                        },
                        null,
                        2,
                      ),
                    )
                  }
                >
                  Download totals
                </a>
              </div>
            </>
          )}
          <a href="#teams" className="link">
            Leave room
          </a>
        </>
      )}
      {msg && <p role="status">{msg}</p>}
    </section>
  )
}
export function Relay() {
  const log = useStore((s) => s.log)
  const q = new URLSearchParams(location.hash.split('?')[1])
  const prior = (() => {
    try {
      return sessionStorage.getItem('relay') || ''
    } catch {
      return ''
    }
  })()
  const backup = new URLSearchParams(prior)
  const original = q.get('relay') || backup.get('relay') || ''
  const [stored] = useState(() => (validRoom(original) ? original : randomId() + randomId().slice(0, 8)))
  const raw = (q.has('relay') ? q : backup).get('marks') || ''
  const marks = /^[sjr]{0,10}$/.test(raw) && validRoom(original) ? raw : ''
  useEffect(() => {
    if (validRoom(original)) {
      try {
        sessionStorage.setItem('relay', 'relay=' + stored + '&marks=' + marks)
      } catch {}
    }
  }, [original, stored, marks])
  const [chosen, pick] = useState('')
  const available = log.filter((e) => e.source === 'camera' && e.reward === 1 && e.decision === 'pass')
  const entry = available.find((e) => e.id === chosen)
  const next = marks + (entry ? entry.exercise[0] : '')
  const href = urlFor('teams?relay=' + stored + '&marks=' + next)
  const [note, set] = useState('')
  return (
    <details className="panel px-details" open={!!original}>
      <summary>Pass a challenge to a friend · {marks.length} of 10</summary>
      {original && (
        <button
          className="link"
          onClick={() => {
            try {
              sessionStorage.removeItem('relay')
            } catch {}
            location.hash = 'teams'
            location.reload()
          }}
        >
          Clear relay
        </button>
      )}
      <p>
        Copy the link to start a relay. Friends can add one live camera completion and pass the new link
        along. Each link holds its own snapshot. No sign-in or shared database.
      </p>
      <p>
        {[...marks].map((x, i) => (
          <span key={i}>
            {i > 0 ? ' → ' : ''}
            {{ s: 'Squat', j: 'Jack', r: 'Raise' }[x]}
          </span>
        ))}
      </p>
      {marks.length >= 10 ? (
        <strong>Relay complete! Ten moves shared.</strong>
      ) : (
        <>
          <p>
            Only the exercise sequence is shared. Results are self-reported and can be edited or repeated.
            They cannot release sponsor funds.
          </p>
          <label>
            Choose a contribution
            <select
              value={chosen}
              onChange={(e) => {
                pick(e.target.value)
                set('')
              }}
            >
              <option value="">Share as it is</option>
              {available.map((e) => (
                <option key={e.id} value={e.id}>
                  {exName[e.exercise]} · {new Date(e.time).toLocaleString()}
                </option>
              ))}
            </select>
          </label>
          {!available.length && <p>Return here after a camera unlock to add a move.</p>}
          <div className="px-actions">
            <a
              className="btn light"
              href="#challenge"
              onClick={() => {
                try {
                  sessionStorage.setItem('relay', 'relay=' + stored + '&marks=' + marks)
                } catch {}
              }}
            >
              Try a set
            </a>
            <button
              className="btn"
              onClick={async () => {
                await copy(href)
                set('Link prepared · ' + next.length + ' of 10')
              }}
            >
              Copy relay link
            </button>
          </div>
          <small role="status">{note}</small>
        </>
      )}
    </details>
  )
}
