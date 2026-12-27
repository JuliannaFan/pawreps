import { useEffect, useState } from 'react'
import { LockKeyhole, Sparkles, ArrowRight, Bone, Check, Heart } from 'lucide-react'
import { Page, type Props, useLocal, rm } from './shared'
import { careShare, passPrice } from './economy'
import { day, track } from './pilot'

const styles = ['Sprout', 'Sunset', 'Bluebell', 'Berry']
const colors = ['#b7da48', '#ff9d52', '#91bdeb', '#f190a0']
function Puppy({ style, fed }: { style: number; fed: boolean }) {
  return (
    <svg
      className="px-pup"
      role="img"
      aria-label={
        'Pickle, a little terrier in a ' + styles[style] + ' scarf' + (fed ? ', with a happy smile' : '')
      }
      viewBox="0 0 340 255"
    >
      <ellipse cx="170" cy="226" rx="126" ry="13" fill="#9aa755" opacity=".25" />
      <g stroke="#302b20" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M235 192 Q278 209 286 169 C291 150 318 157 309 181 Q298 221 234 219Z" fill="#c27839" />
        <path
          d="M86 192 Q83 132 161 116 Q258 106 254 191 Q276 222 252 225 H94 Q67 225 86 192Z"
          fill="#e8aa60"
        />
        <path d="M133 204 Q144 154 162 155 Q200 148 211 210 V222 H131Z" fill="#fff3d9" stroke="none" />
        <path
          d="M148 171 V201 Q166 204 159 225 Q153 233 113 229 Q101 223 111 209 L110 187 M192 171 V201 Q174 204 181 225 Q186 233 227 229 Q239 223 229 209 L230 187"
          fill="#fff3d9"
        />
        <path d="M95 114 Q100 173 147 173 L193 203 Q239 173 243 115Z" fill={colors[style]} />
        <path
          d="M129 44 C118 16 85 31 62 58 C29 92 35 111 67 110 Q91 110 120 76 M211 44 C222 16 255 31 278 58 C311 92 305 111 273 110 Q249 110 220 76"
          fill="#aa582c"
        />
        <path
          d="M164 28 Q119 19 96 54 Q90 67 80 85 Q60 123 100 140 C136 159 204 159 240 140 Q280 123 260 85 Q250 67 244 54 Q224 21 180 28 L191 14 L171 20 L166 8 L153 17Z"
          fill="#e8aa60"
        />
        <path
          d="M164 31 Q143 88 127 100 C96 117 119 145 165 146 C216 151 245 121 210 101 Q186 89 177 31Z"
          fill="#fff3d9"
          stroke="none"
        />
        <ellipse cx="107" cy="104" rx="13" ry="6" fill="#da795f" stroke="none" />
        <ellipse cx="233" cy="104" rx="13" ry="6" fill="#da795f" stroke="none" />
        {fed ? (
          <path d="M111 85 Q121 70 131 85 M209 85 Q219 70 229 85" fill="none" />
        ) : (
          <g fill="#302b20">
            <ellipse cx="122" cy="82" rx="5" ry="7" />
            <ellipse cx="218" cy="82" rx="5" ry="7" />
          </g>
        )}
        <path d="M158 114 Q157 136 170 136 Q183 136 182 114Z" fill="#f190a0" />
        <path d="M148 112 Q158 125 170 111 Q182 125 192 112" fill="#fff3d9" />
        <path d="M170 108 C123 87 217 87 170 108Z" fill="#302b20" />
      </g>
      {fed && <path d="M306 110 C265 82 298 66 306 83 C315 66 347 82 306 110Z" fill="#c34545" />}
      <g fill="#fff">
        <path d="M38 121 L43 136 L57 141 L43 145 L38 162 L33 145 L18 141 L33 136Z" />
        <path d="M269 6 L272 16 L282 19 L272 22 L269 32 L266 22 L256 19 L266 16Z" />
      </g>
    </svg>
  )
}
type Companion = {
  pass: boolean
  style: number
  meals: number
  fedOn: string
  season: string
  baseline: number
  bonuses: number
  rewarded: string
}
export function Premium({ completions, streak }: Props) {
  const today = day()
  const month = today.slice(0, 7)
  const [saved, save, warning] = useLocal<Companion>(
    'pawreps.companion.v1',
    {
      pass: false,
      style: 0,
      meals: 0,
      fedOn: '',
      season: month,
      baseline: completions,
      bonuses: 0,
      rewarded: '',
    },
    (c) =>
      typeof c.pass === 'boolean' &&
      typeof c.season === 'string' &&
      Number.isInteger(c.meals) &&
      c.meals >= 0 &&
      !!colors[c.style] &&
      Number.isInteger(c.baseline),
  )
  const c =
    saved.season === month ? saved : { ...saved, season: month, pass: false, style: 0, baseline: completions }
  const [checkout, set] = useState(false)
  const fed = c.fedOn === today
  const snacks = Math.max(0, 1 + completions - c.meals)
  const quests = c.pass ? Math.max(0, completions - c.baseline) : 0
  const xp = c.meals + completions + (c.bonuses || 0)
  const achieved = c.rewarded === month
  useEffect(() => {
    if (quests >= 3 && !achieved) save({ ...c, rewarded: month, bonuses: (c.bonuses || 0) + 3 })
  }, [c, month, quests, achieved, save])
  const progress = achieved ? 3 : Math.min(3, quests)
  return (
    <Page
      label="Digital companion"
      title="Meet Pickle"
      description="Each completed challenge earns a treat for your virtual pup. Share one a day to help Pickle grow. Your first treat is on us."
    >
      <div className="px-grid">
        <section className="panel">
          <div className="px-playground">
            <div className="px-cardhead">
              <span className="px-chip">
                <Heart size={15} fill="currentColor" aria-hidden />
                Level {1 + Math.floor(xp / 5)}
              </span>
              <span className="px-chip">
                <Bone size={16} aria-hidden />
                {snacks} {snacks === 1 ? 'treat' : 'treats'}
              </span>
            </div>
            <Puppy style={c.style} fed={fed} />
            <button
              className="btn"
              disabled={fed || snacks === 0}
              onClick={() => save({ ...c, fedOn: today, meals: c.meals + 1 })}
            >
              {fed ? <Check size={17} aria-hidden /> : <Bone size={17} aria-hidden />}
              {fed ? 'Fed today' : 'Give a treat'}
            </button>
          </div>
          <p className="px-small" role="status">
            {fed
              ? 'Pickle is full. Come back tomorrow for another snack.'
              : snacks
                ? 'Pickle is ready for a treat.'
                : 'Complete a challenge to earn your next treat.'}
          </p>
          <div className="px-cardhead">
            <h2>Choose a scarf</h2>
            {!c.pass && (
              <span className="px-small">
                <LockKeyhole size={14} aria-hidden /> 3 with Premium
              </span>
            )}
          </div>
          <div className="px-swatches">
            {styles.map((name, i) => (
              <button
                key={name}
                disabled={i > 0 && !c.pass}
                aria-pressed={c.style === i}
                onClick={() => save({ ...c, style: i })}
                aria-label={name + ' scarf'}
              >
                <span style={{ background: colors[i] }}>
                  {c.style === i && <Check size={16} aria-hidden />}
                </span>
                {name}
              </button>
            ))}
          </div>
          <div className="px-cardhead">
            <h2>Next level</h2>
            <span>{xp % 5} / 5 XP</span>
          </div>
          <progress aria-label="Experience toward next level" value={xp % 5} max="5" />
          <p className="px-small">
            Earn 1 XP for each completion and feeding. Current streak of {streak}{' '}
            {streak === 1 ? 'day' : 'days'}.
          </p>
        </section>
        <div className="px-column">
          <section className="panel px-pass">
            <span className="px-chip">
              <Sparkles size={16} aria-hidden />
              {c.pass ? 'Demo pass active' : 'Premium preview'}
            </span>
            <h2>
              {rm(passPrice)} <small>/ month</small>
            </h2>
            <p>
              Dress Pickle in three extra scarves and unlock a monthly quest. The free version includes
              treats, growth and every sponsored challenge.
            </p>
            <div className="px-split">
              <section>
                <b>{rm(passPrice * careShare)}</b>
                <small>70% for care</small>
              </section>
              <section>
                <b>{rm(passPrice * (1 - careShare))}</b>
                <small>30% for operations</small>
              </section>
            </div>
            <p className="px-small">
              Simulated subscription. No charge, payment details, auto-renewal or real transfer.
            </p>
            {c.pass ? (
              <button className="btn light" onClick={() => save({ ...c, pass: false, style: 0 })}>
                End demo pass
              </button>
            ) : checkout ? (
              <div role="group" aria-label="Confirm demo pass">
                <p>Activate this demo for the rest of the calendar month?</p>
                <div className="px-actions">
                  <button
                    className="btn"
                    onClick={() => {
                      save({ ...c, pass: true, baseline: completions })
                      set(false)
                    }}
                  >
                    Confirm demo
                  </button>
                  <button className="btn light" onClick={() => set(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                className="btn"
                onClick={() => {
                  track('premium')
                  set(true)
                }}
              >
                Try Premium <ArrowRight size={16} aria-hidden />
              </button>
            )}
            {warning && <p role="alert">{warning}</p>}
          </section>
          <section className="panel">
            <div className="px-cardhead">
              <h2>Monthly quest</h2>
              {!c.pass && <LockKeyhole size={19} aria-label="Premium only" />}
            </div>
            <p>
              {achieved
                ? 'Quest complete. Pickle has earned 3 bonus XP.'
                : 'Finish three challenges with an active pass to earn 3 bonus XP this month.'}
            </p>
            <progress max="3" value={progress} aria-label="Monthly quest progress" />
            <p className="px-small">{progress} of 3 completed this month with a pass.</p>
            <a href="#challenge" className="px-link">
              Start a challenge <ArrowRight size={15} aria-hidden />
            </a>
          </section>
        </div>
      </div>
    </Page>
  )
}
