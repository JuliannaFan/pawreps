import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Heart,
  MessageCircle,
  Repeat2,
  Users,
  Wallet,
  ShieldCheck,
  Clock3,
  LockKeyhole,
} from 'lucide-react'
import { toast } from 'sonner'
import { QRCodeCanvas } from 'qrcode.react'
import {
  addMatch,
  pets,
  spent,
  POOL,
  sourceName,
  plan,
  useStore,
  update,
  exName,
  urlFor,
  money,
  raised,
  pct,
  type Pet,
  type Entry,
} from './core'
import { Modal, Progress, useText } from './ui'
import { liveStudy, clearStudy } from './Challenge'
import StudyExport from './StudyExport'
import { track } from './extras/pilot'
export async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success('Copied')
  } catch {
    window.prompt('Copy this text', text)
  }
}
function Share({ e, p }: { e: Entry; p: Pet }) {
  const t = useText(),
    qr = useRef<HTMLCanvasElement>(null)
  const href = urlFor('challenge?pet=' + p.id + '&ex=' + e.exercise)
  const note = 'Move for ' + p.name + ' with me on PawReps. Try the simulated challenge! ' + href
  const record = () => track('share', { id: e.id })
  async function card() {
    try {
      const image = new Image()
      image.src = p.image
      await image.decode()
      const out = document.createElement('canvas')
      out.width = 1080
      out.height = 1350
      const c = out.getContext('2d')!
      c.fillStyle = '#dafa68'
      c.fillRect(0, 0, 1080, 1350)
      const print = (str: string, x: number, y: number, size: number, bold = 750) => {
        c.fillStyle = '#18261e'
        c.font = bold + ' ' + size + 'px "DM Sans Variable",sans-serif'
        c.fillText(str, x, y, 932)
      }
      print('PawReps    /    60 SEC', 64, 96, 44)
      c.save()
      c.beginPath()
      c.roundRect(60, 155, 960, 640, 54)
      c.clip()
      c.fillStyle = '#fff7d8'
      c.fillRect(60, 155, 960, 640)
      const scale = Math.max(960 / image.width, 640 / image.height)
      c.drawImage(
        image,
        540 - (image.width * scale) / 2,
        155 - (image.height * scale - 640) * 0.33,
        image.width * scale,
        image.height * scale,
      )
      c.restore()
      print('RM' + e.reward + ' for ' + p.name, 60, 933, 105, 850)
      print(exName[e.exercise] + ' · ' + e.reps + ' reps', 62, 1019, 53)
      print('Simulated funds · ' + sourceName[e.source], 62, 1104, 34, 550)
      print('Take the challenge  →', 62, 1223, 49)
      print(href, 62, 1306, 26, 500)
      if (qr.current) c.drawImage(qr.current, 825, 1098, 184, 184)
      const a = document.createElement('a')
      a.href = out.toDataURL('image/png')
      a.download = 'PawReps-' + p.name + '.png'
      a.click()
      record()
    } catch {
      toast.error('Could not draw the card. Copy your challenge link instead.')
    }
  }
  return (
    <div className="stack">
      <h3>{t('share')}</h3>
      <div hidden>
        <QRCodeCanvas ref={qr} value={href} size={400} marginSize={4} />
      </div>
      <button className="btn" onClick={card}>
        <Download size={18} />
        Download PNG
      </button>
      <div className="chips">
        <button
          className="btn light"
          onClick={() => {
            void copy(href)
            record()
          }}
        >
          <Copy size={16} />
          Copy link
        </button>
        <a
          className="btn light"
          onClick={record}
          href={'https://wa.me/?text=' + encodeURIComponent(note)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={16} />
          WhatsApp
        </a>
      </div>
      <a className="link" href="#teams">
        <Users size={17} />
        Invite a teammate <ArrowUpRight size={15} />
      </a>
    </div>
  )
}
export function ResultPage({ id }: { id: string }) {
  const s = useStore(),
    e = s.log.find((r) => r.id === id),
    p = pets.find((p) => p.id === e?.pet),
    t = useText()
  const [amount, set] = useState(1),
    [open, pay] = useState(false)
  useEffect(() => {
    if (e?.reward && !s.calm && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      void import('canvas-confetti')
        .then(({ default: fire }) =>
          fire({
            particleCount: 75,
            colors: ['#cdf467', '#ff996e', '#5674ff'],
            spread: 100,
            origin: { y: 0.45 },
            disableForReducedMotion: true,
          }),
        )
        .catch(() => {})
    return () => clearStudy()
  }, [])
  if (!e || !p)
    return (
      <section className="panel stack">
        <h1>Result unavailable</h1>
        <p>Workout results only exist on the device that completed the set.</p>
        <a className="link" href="#challenge">
          Start a challenge
        </a>
      </section>
    )
  let shared
  try {
    shared = JSON.parse(sessionStorage.getItem('room:' + id) || 'null')
  } catch {}
  const label = e.reward ? 'Unlocked' : e.decision === 'pass' ? 'Limit reached' : t(e.decision)
  const gap = p.target - raised(p, s.log)
  return (
    <>
      <div className="layout result">
        <section className="panel stack outcome">
          <span className="eyebrow">{sourceName[e.source]} · Simulated funds</span>
          <img src={p.image} className="winner" alt={p.name} />
          <h1>{e.reward ? 'RM1 ' + t('result') + ' ' + p.name + '!' : label}</h1>
          <p>{e.reason}</p>
          {e.source === 'camera' && !!e.reward && !shared && (
            <a className="link" href="#teams">
              Add a move to a friend relay →
            </a>
          )}
          {shared && (
            <p>
              {shared.message}{' '}
              <a className="link" href={'#teams?room=' + shared.room}>
                Room scoreboard →
              </a>
            </p>
          )}
          <div className="scores">
            <div>
              <b>{e.reps}</b>
              {t(e.exercise)}
            </div>
            <div>
              <b>{pct(e.score)}</b>
              {t('score')}
            </div>
            <div>
              <b>RM{e.reward}</b>Simulated
            </div>
          </div>
          <div className="panel stack">
            <h3>
              {p.name} · {p.need}
            </h3>
            <Progress pet={p} />
            <a className="link" href="#ledger">
              {t('receipt')} · RM{e.balance} left <ArrowRight size={18} />
            </a>
          </div>
        </section>
        <section className="panel stack follow">
          {e.reward ? (
            <>
              <h2>Match the sponsor</h2>
              <p>Try a one-time contribution for {p.name}. Simulated checkout, no real charge.</p>
              {e.match ? (
                <div className="callout">
                  <Check />
                  RM{e.match} match recorded · simulated
                </div>
              ) : gap > 0 ? (
                <>
                  <div className="chips">
                    {[1, 3, 5].map((a) => (
                      <button
                        className="btn light"
                        aria-pressed={a === amount}
                        disabled={a > gap}
                        key={a}
                        onClick={() => set(a)}
                      >
                        RM{a}
                      </button>
                    ))}
                  </div>
                  <Modal
                    open={open}
                    onOpenChange={(v) => {
                      pay(v)
                      if (v) track('match', { id })
                    }}
                    classes="btn lime"
                    button={
                      <>
                        <Heart size={18} />
                        Match RM{amount}
                      </>
                    }
                    title="Simulated checkout"
                  >
                    <div className="stack">
                      <b>Demo only · No real charge</b>
                      <p>
                        RM{amount} toward {p.name}’s care. Payment details are never requested.
                      </p>
                      <label>
                        Simulated payment method
                        <select>
                          <option>DuitNow</option>
                          <option>FPX</option>
                          <option>Card</option>
                        </select>
                      </label>
                      <button
                        className="btn"
                        onClick={() => {
                          const log = addMatch(s.log, id, amount)
                          if (log !== s.log) {
                            update({ log })
                          }
                          pay(false)
                        }}
                      >
                        Confirm simulated RM{amount}
                      </button>
                    </div>
                  </Modal>
                </>
              ) : (
                <p>Care goal reached.</p>
              )}
              <hr />
              <Share p={p} e={e} />
            </>
          ) : (
            <>
              <h2>No funds released</h2>
              <p>
                Reviews keep the simulated credit on hold. A rejected set earns no credit. A real review would
                require shelter oversight.
              </p>
              <a className="btn" href={'#challenge?demo=trace&ex=' + e.exercise}>
                Run Judge Demo Trace
              </a>
              <a className="link" href="#models">
                Check the rules <ArrowUpRight size={16} />
              </a>
            </>
          )}
          <hr />
          <a className="link" href={'#challenge?ex=' + e.exercise}>
            <Repeat2 size={16} />
            {t('again')}
          </a>
          {e.source === 'trace' && (
            <a href={'#challenge?demo=replay&ex=' + e.exercise} className="link">
              Test a missed cue <ArrowRight size={17} />
            </a>
          )}
          <a className="link" href="#pilot">
            Give pilot feedback <ArrowUpRight size={16} />
          </a>
        </section>
      </div>
      {e.source === 'camera' && liveStudy?.id === id && (
        <StudyExport result={liveStudy.result} exercise={e.exercise} />
      )}
    </>
  )
}
export function Ledger() {
  const s = useStore(),
    paid = spent(s.log)
  return (
    <>
      <div className="pagetop">
        <div className="eyebrow">Transparency · Local simulation</div>
        <h1>Sponsor ledger</h1>
        <p>
          Fern & Field is a fictional sponsor. Nothing is charged or paid out. Every amount below belongs to
          this browser.
        </p>
      </div>
      <div className="cards">
        {(
          [
            ['Pool remaining', POOL - paid, Wallet],
            ['Sponsor unlocks', paid, ShieldCheck],
            ['Extra matches', s.log.reduce((n, e) => n + e.match, 0), Heart],
          ] as const
        ).map(([title, n, Icon]) => (
          <div className="panel stack" key={String(title)}>
            <span className="mini">
              <Icon size={18} />
              {String(title)}
            </span>
            <h2>{money(Number(n))}</h2>
          </div>
        ))}
      </div>
      <div className="panel ledger stack">
        <h2>Activity</h2>
        {s.log.map((e) => (
          <a className="row entry" key={e.id} href={'#result?id=' + e.id}>
            <img className="avatar" src={pets.find((p) => p.id === e.pet)?.image} alt="" />
            <div>
              <b>
                {pets.find((p) => p.id === e.pet)?.name} · {exName[e.exercise]} × {e.reps}
              </b>
              <small>
                {new Date(e.time).toLocaleString()} · {sourceName[e.source]} · {pct(e.score)} · {e.decision}
              </small>
              {!!e.match && (
                <small>
                  +RM{e.match} match · {new Date(e.matchedAt!).toLocaleString()}
                </small>
              )}
            </div>
            <div>
              <b>{e.reward ? '+RM1' : 'RM0'}</b>
              <small>RM{e.balance} left</small>
            </div>
            <ArrowUpRight size={18} />
          </a>
        ))}
        <div className="row entry">
          <Clock3 />
          <div>
            <b>Opening pool</b>
            <small>Fern & Field · Simulated sponsor</small>
          </div>
          <b>RM{POOL}</b>
        </div>
      </div>
      <div className="two">
        <section className="panel stack">
          <h2>Reserved slots</h2>
          <p>
            The RM100 pool reserves at least 25% for special care and 20% for each species. No shelter may
            take more than 35%. These rules apply to reservations. Actual unlocks depend on who participants
            choose.
          </p>
          {pets.map((p) => (
            <div className="row" key={p.id}>
              <span>
                {p.name} · {p.shelter}
              </span>
              <b>RM{plan.reserved[p.id]}</b>
            </div>
          ))}
          <small>Unassigned reserve · RM{plan.rollover}. Unused or excess slots roll over.</small>
          <a href="#models" className="link">
            How allocation works <ArrowRight size={16} />
          </a>
        </section>
        <section className="panel stack">
          <LockKeyhole />
          <h2>Release policy</h2>
          <p>
            Five RM1 slots per day per browser, including synthetic walkthroughs. Each session can settle
            once. Review, replay and file previews earn zero. Only live passes build a streak.
          </p>
          <p>
            Opening pet balances are fictional prior support, separate from the pool. Matches skip the sponsor
            pool and stop at the remaining need.
          </p>
          <p>
            In production, the sponsor would pre-fund a cap. A server would validate signed sessions and
            duplicates. Only verified rescuers could receive payment after receipt checks and an appeal
            window.
          </p>
          <a className="link" href="#simulator">
            Explore the budget <ArrowRight size={16} />
          </a>
        </section>
      </div>
    </>
  )
}
