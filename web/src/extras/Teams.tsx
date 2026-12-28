import { LiveRoom, Relay } from './Room'
import { useState } from 'react'
import { ArrowRight, Link2, Plus, Trophy, UsersRound, Flag, Check } from 'lucide-react'
import { Page, type Props, useLocal, rm } from './shared'
import { randomId } from './pilot'

type Team = { id: string; name: string; host: string; goal: number; seed: number; local: number }
type Club = { active: string; baseline: number; teams: Team[] }
const initial: Club = {
  active: '',
  baseline: 0,
  teams: [
    { id: 'sun', name: 'Early risers', host: 'Maya', goal: 60, seed: 42, local: 0 },
    { id: 'desk', name: 'Lunch break club', host: 'Sam', goal: 40, seed: 26, local: 0 },
    { id: 'rain', name: 'Rain or shine', host: 'Ari', goal: 30, seed: 17, local: 0 },
  ],
}
const valid = (t: Team) =>
  /^[a-z0-9]{1,32}$/.test(t.id) &&
  typeof t.name === 'string' &&
  !!t.name.trim() &&
  t.name.length <= 36 &&
  typeof t.host === 'string' &&
  !!t.host.trim() &&
  t.host.length <= 20 &&
  Number.isInteger(t.goal) &&
  t.goal > 0 &&
  t.goal <= 1000 &&
  Number.isInteger(t.seed) &&
  Number.isInteger(t.local)
function inviteLink(team: Team) {
  const invite = new URLSearchParams({
    invite: team.id,
    name: team.name,
    host: team.host,
    goal: String(team.goal),
  })
  return location.href.split('#')[0] + '#teams?' + invite.toString()
}
function invitation(): Team | null {
  const q = new URLSearchParams(location.hash.split('?')[1])
  const t = {
    id: q.get('invite') || '',
    name: q.get('name') || '',
    host: q.get('host') || '',
    goal: Number(q.get('goal')),
    seed: 0,
    local: 0,
  }
  return valid(t) ? t : null
}
function Copy({ team }: { team: Team }) {
  const [status, set] = useState('')
  const url = inviteLink(team)
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      set('Invite copied')
    } catch {
      set('Select and copy the link below.')
    }
  }
  return (
    <>
      <button className="btn light" onClick={copy}>
        <Link2 size={17} aria-hidden />
        Copy invite
      </button>
      {status && (
        <div className="px-feedback" role="status">
          {status}
          {status !== 'Invite copied' && (
            <input readOnly aria-label="Team invite link" value={url} onFocus={(e) => e.target.select()} />
          )}
        </div>
      )}
    </>
  )
}

export function Teams({ petName, petImage, earned, completions, streak }: Props) {
  const [club, save, warning] = useLocal<Club>(
    'pawreps.teams.v1',
    initial,
    (c) =>
      typeof c.active === 'string' &&
      Number.isInteger(c.baseline) &&
      Array.isArray(c.teams) &&
      c.teams.every(valid),
  )
  const [message, set] = useState('')
  const [ranking, switchRanking] = useState<'team' | 'creator'>('team')
  const scores = club.teams.map((team) => ({
    ...team,
    local: team.local + (team.id === club.active ? Math.max(0, completions - club.baseline) : 0),
  }))
  const current = scores.find((t) => t.id === club.active)
  const invite = invitation()
  const invited = scores.find((t) => t.id === invite?.id) || invite
  const sorted = [...scores].sort((a, b) => b.seed + b.local - (a.seed + a.local))
  const hosts = new Map<string, number>()
  for (const team of scores) hosts.set(team.host, (hosts.get(team.host) || 0) + team.seed + team.local)
  function join(team: Team | null) {
    const existing = scores.some((t) => t.id === team?.id)
    save({
      active: team?.id || '',
      baseline: completions,
      teams: !team || existing ? scores : [...scores, team],
    })
    set(
      team
        ? 'You joined ' + team.name + '. Future completions will count here.'
        : 'You left the team. Previous completions are saved.',
    )
  }
  return (
    <Page
      label="Teams & creators"
      title="Take the challenge together"
      description="Join a team or set a goal for friends. Each sponsored completion adds one point to your active team. Rankings are simulated."
    >
      <LiveRoom />
      <Relay />
      {invited && invited.id !== club.active && (
        <section className="panel px-offer">
          <div className="px-cardhead">
            <div>
              <span className="eyebrow">Team invite</span>
              <h2>{invited.name}</h2>
              <p>
                Hosted by {invited.host} · {invited.goal} completions
              </p>
            </div>
            <button className="btn" onClick={() => join(invited)}>
              Join this team <ArrowRight size={18} aria-hidden />
            </button>
          </div>
        </section>
      )}
      <section className="panel px-team">
        <div className="px-portrait">
          <img src={petImage} alt={petName} />
          <div>
            <small>{current ? 'Your team' : 'Your training buddy'}</small>
            <h2>{current?.name || petName}</h2>
            <p>
              {current ? current.local + ' of your completions here' : 'Choose a team on the board below.'}
            </p>
          </div>
        </div>
        <div className="px-totals">
          <div>
            <b>{completions}</b>
            <small>Completions</small>
          </div>
          <div>
            <b>{streak}</b>
            <small>Day streak</small>
          </div>
          <div>
            <b>{rm(earned)}</b>
            <small>Demo total</small>
          </div>
        </div>
        <div className="px-actions">
          <a className="btn" href="#challenge">
            Start challenge <ArrowRight size={16} aria-hidden />
          </a>
          {current && <Copy key={current.id} team={current} />}
        </div>
      </section>
      {(message || warning) && (
        <p className="px-feedback" role="status">
          {message} {warning}
        </p>
      )}
      <div className="px-grid px-wide-left">
        <section className="panel">
          <div className="px-cardhead">
            <h2>Leaderboard</h2>
            <Trophy aria-hidden />
          </div>
          <div className="px-tabs">
            <button aria-pressed={ranking === 'team'} onClick={() => switchRanking('team')}>
              <UsersRound size={16} aria-hidden />
              Teams
            </button>
            <button aria-pressed={ranking === 'creator'} onClick={() => switchRanking('creator')}>
              <Flag size={16} aria-hidden />
              Creators
            </button>
          </div>
          {ranking === 'team' ? (
            <ol className="px-ranks">
              {sorted.map((team, i) => {
                const points = team.local + team.seed
                return (
                  <li key={team.id}>
                    <span>{i + 1}</span>
                    <div>
                      <h3>{team.name}</h3>
                      <p>
                        {team.host} · {points} / {team.goal} {points >= team.goal ? '· Goal met' : ''}
                      </p>
                      <progress
                        max={team.goal}
                        value={Math.min(points, team.goal)}
                        aria-label={team.name + ' completions'}
                      />
                    </div>
                    {team.id === club.active ? (
                      <button
                        className="px-link"
                        onClick={() => join(null)}
                        aria-label={'Leave ' + team.name}
                      >
                        <Check size={15} aria-hidden />
                        Leave
                      </button>
                    ) : (
                      <button
                        className="btn light"
                        onClick={() => join(team)}
                        aria-label={'Join ' + team.name}
                      >
                        Join
                      </button>
                    )}
                  </li>
                )
              })}
            </ol>
          ) : (
            <ol className="px-ranks">
              {[...hosts]
                .sort((a, b) => b[1] - a[1])
                .map(([host, total], i) => (
                  <li key={host}>
                    <span>{i + 1}</span>
                    <div>
                      <h3>{host}</h3>
                      <p>{total} completions</p>
                    </div>
                  </li>
                ))}
            </ol>
          )}
          <p className="px-small">
            Simulated standings. Invites copy a challenge and its goal. Scores update on this browser only.
            Switching teams keeps earlier points in place.
          </p>
        </section>
        <section className="panel">
          <div className="px-cardhead">
            <h2>Host a challenge</h2>
            <Plus size={23} aria-hidden />
          </div>
          <p>Choose a team goal. Anyone with your link can join a copy and start moving.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const form = new FormData(e.currentTarget)
              const t = {
                id: randomId(),
                name: String(form.get('team')).trim(),
                host: String(form.get('creator')).trim(),
                goal: Number(form.get('goal')),
                local: 0,
                seed: 0,
              }
              if (!valid(t)) {
                set('Enter a team name and creator nickname.')
                return
              }
              join(t)
              switchRanking('team')
              e.currentTarget.reset()
              document.querySelector('.px-team')?.scrollIntoView({ block: 'center' })
            }}
          >
            <label className="px-field">
              Challenge name
              <input name="team" required maxLength={36} placeholder="Sunday stretch club" />
            </label>
            <label className="px-field">
              Creator nickname
              <input name="creator" required maxLength={20} placeholder="Sunbeam" />
            </label>
            <label className="px-field">
              Team goal in completions
              <input name="goal" type="number" min="1" max="1000" required defaultValue="10" />
            </label>
            <p className="px-small">
              Names appear in the invite link. Use a nickname and leave out personal details.
            </p>
            <button className="btn" type="submit">
              Create &amp; join <ArrowRight size={16} aria-hidden />
            </button>
          </form>
        </section>
      </div>
    </Page>
  )
}
