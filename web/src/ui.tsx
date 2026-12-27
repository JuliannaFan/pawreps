import { useState, type ReactNode } from 'react'
import { Dialog } from 'radix-ui'
import i18next from 'i18next'
import {
  X,
  ArrowUpRight,
  Heart,
  Flame,
  ChevronDown,
  Menu,
  Settings2,
  Play,
  ArrowRight,
  ShieldCheck,
  Users,
  Timer,
  PawPrint,
  MoveRight,
  Coins,
  Repeat2,
  CalendarDays,
  Footprints,
} from 'lucide-react'
import {
  useStore,
  update,
  chosen,
  spent,
  capacity,
  POOL,
  date,
  streak,
  pets,
  exs,
  rank,
  raised,
  pct,
  go,
  type Pet,
} from './core'
import { TARGET, type Exercise } from './motionCore'
import { scoreCare } from './care'
const words: Record<string, string[]> = {
  home: ['Today', 'Hari ini', '今天'],
  pets: ['Buddies', 'Teman', '运动搭子'],
  teams: ['Teams', 'Pasukan', '组队'],
  ledger: ['Ledger', 'Lejar', '账本'],
  more: ['More', 'Lagi', '更多'],
  tour: ['Judge tour', 'Lawatan juri', '评委导览'],
  spotlight: ['Today’s spotlight', 'Pilihan hari ini', '今日推荐'],
  selected: ['Your buddy', 'Teman anda', '我的搭子'],
  move: ['Move for', 'Bergerak untuk', '为它运动'],
  start: ['Start challenge', 'Mula cabaran', '开始挑战'],
  demo: ['Try demo', 'Cuba demo', '体验演示'],
  pick: ['Pick your move', 'Pilih senaman', '选择动作'],
  squat: ['Squats', 'Cangkung', '深蹲'],
  jack: ['Jumping jacks', 'Lompat bintang', '开合跳'],
  raise: ['Seated raises', 'Angkat tangan duduk', '坐姿抬臂'],
  reps: ['reps', 'ulangan', '次'],
  time: ['60 sec', '60 saat', '60 秒'],
  balance: ['Sponsor pool', 'Dana penaja', '赞助池'],
  sim: ['Simulated sponsor pool', 'Dana penaja simulasi', '模拟赞助池'],
  switch: ['Switch buddy', 'Tukar teman', '更换搭子'],
  goal: ['Care goal', 'Sasaran', '护理目标'],
  camera: ['Start camera', 'Buka kamera', '打开摄像头'],
  video: ['Use local video', 'Pilih video', '本地视频'],
  score: ['Verification', 'Pengesahan', '验证分数'],
  stop: ['End session', 'Tamat sesi', '结束挑战'],
  again: ['Try again', 'Cuba lagi', '再来一次'],
  receipt: ['View ledger', 'Lihat lejar', '查看账本'],
  local: [
    'Camera stays on your device. No video is saved.',
    'Video diproses pada peranti sahaja dan tidak disimpan.',
    '摄像头只在本地运行，不保存视频。',
  ],
  result: ['unlocked for', 'dibuka untuk', '已解锁给'],
  share: ['Share card', 'Kad perkongsian', '分享卡'],
  proof: ['Raise', 'Angkat', '举起'],
  left: ['your left hand', 'tangan kiri', '左手'],
  right: ['your right hand', 'tangan kanan', '右手'],
  both: ['both hands', 'kedua-dua tangan', '双手'],
  ready: ['Get ready', 'Bersedia', '准备开始'],
  review: ['Under review', 'Dalam semakan', '等待复核'],
  reject: ['Try another set', 'Cuba lagi', '请重新挑战'],
  history: ['Unlocked today', 'Dibuka hari ini', '今日解锁'],
  why: ['Why this buddy?', 'Kenapa teman ini?', '为什么推荐它？'],
  tips: [
    'Look for a hand signal and hold for 2 seconds.',
    'Ikut isyarat tangan selama 2 saat.',
    '请根据随机提示举手并保持两秒。',
  ],
}
const resources = Object.fromEntries(
  ['en', 'ms', 'zh'].map((lang, i) => [
    lang,
    { translation: Object.fromEntries(Object.entries(words).map(([k, v]) => [k, v[i]])) },
  ]),
)
void i18next.init({ resources, lng: 'en', fallbackLng: 'en', initAsync: false })
export function useText() {
  const lang = useStore((s) => s.lang)
  return (key: string) => String(i18next.t(key, { lng: lang }))
}
export function Modal({
  label,
  button,
  title,
  children,
  open,
  onOpenChange,
  classes = 'btn light',
}: {
  label?: string
  button?: ReactNode
  title: string
  children: ReactNode
  open?: boolean
  onOpenChange?: (v: boolean) => void
  classes?: string
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {button && (
        <Dialog.Trigger className={classes} aria-label={label}>
          {button}
        </Dialog.Trigger>
      )}
      <Dialog.Portal>
        <Dialog.Overlay className="veil" />
        <Dialog.Content className="modal panel" aria-describedby={undefined}>
          <div className="row">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="round" aria-label="Close">
              <X size={20} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
const mainNav = ['home', 'pets', 'teams', 'ledger']
export const more: Record<string, string> = {
  premium: 'Digital pet',
  shelter: 'Shelter tools',
  simulator: 'Impact & cost',
  models: 'Model cards',
  pilot: 'Pilot study',
  walk: 'Dog walk',
  about: 'Privacy & credits',
}
export function Header({ page }: { page: string }) {
  const s = useStore(),
    t = useText(),
    [open, show] = useState(false),
    [tour, guide] = useState(false)
  return (
    <header>
      <div className="bar">
        <a className="brand" href="#home">
          <img src="./paw.svg" alt="" width="41" height="41" />
          PawReps
        </a>
        <nav className="desktop">
          {mainNav.map((k) => (
            <a key={k} href={'#' + k} aria-current={page === k ? 'page' : undefined}>
              {t(k)}
            </a>
          ))}
          <button onClick={() => show(true)}>
            {t('more')}
            <ChevronDown size={16} />
          </button>
        </nav>
        <div className="actions">
          <a className="flame" href="#teams" title="Live camera streak">
            <Flame size={20} fill="#ff8c45" stroke="#b3470a" />
            {streak(s.log)}
            <span>
              {s.lang === 'zh'
                ? '天'
                : s.lang === 'ms'
                  ? ' hari'
                  : ' day' + (streak(s.log) === 1 ? '' : 's')}
            </span>
          </a>
          <Modal
            title="Preferences"
            label="Language and accessibility"
            classes="round"
            button={<Settings2 size={19} />}
          >
            <div className="stack">
              <label>
                Language · Main screens
                <select
                  value={s.lang}
                  onChange={(e) => update({ lang: e.target.value as typeof s.lang })}
                >
                  <option value="en">English</option>
                  <option value="ms">Bahasa Melayu</option>
                  <option value="zh">中文</option>
                </select>
              </label>
              {(['contrast', 'calm', 'large'] as const).map((k, i) => (
                <label className="check" key={k}>
                  <input
                    type="checkbox"
                    checked={s[k]}
                    onChange={(e) => update({ [k]: e.target.checked })}
                  />
                  {['High contrast', 'Calm mode · reduce animation', 'Larger text'][i]}
                </label>
              ))}
              <a href="#about" className="link">
                Privacy & credits <ArrowUpRight size={16} />
              </a>
            </div>
          </Modal>
          <button className="btn tour" onClick={() => guide(true)}>
            <Play fill="currentColor" size={14} />
            {t('tour')}
          </button>
          <button className="round mobile" onClick={() => show(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
        </div>
      </div>
      <Modal open={open} onOpenChange={show} title="Explore PawReps">
        <div className="menu">
          {[...mainNav, ...Object.keys(more)].map((k) => (
            <a key={k} onClick={() => show(false)} href={'#' + k}>
              {more[k] || t(k)}
              <ArrowUpRight size={18} />
            </a>
          ))}
          <button
            className="btn"
            onClick={() => {
              show(false)
              guide(true)
            }}
          >
            {t('tour')}
          </button>
        </div>
      </Modal>
      <Modal open={tour} onOpenChange={guide} title="A two-minute tour">
        <ol className="steps">
          <li>
            <b>Meet {chosen(s).name}</b>
            <p>Our model ranks fictional pets using waiting risk, visibility and their care gap.</p>
          </li>
          <li>
            <b>Try a 60-second challenge</b>
            <p>
              Use your camera, or play eight seconds of synthetic joint positions. Watch for a random hand
              cue.
            </p>
          </li>
          <li>
            <b>Follow RM1</b>
            <p>
              Check the simulated ledger, try a match and download a card. Then test a replay that misses
              the cue.
            </p>
          </li>
        </ol>
        <div className="stack">
          <button
            className="btn"
            onClick={() => {
              guide(false)
              go('challenge?demo=trace')
            }}
          >
            Run Judge Demo Trace <Play size={17} />
          </button>
          <a onClick={() => guide(false)} href="#models" className="link">
            See validation and limitations <ArrowRight size={16} />
          </a>
        </div>
      </Modal>
    </header>
  )
}
export function Progress({ pet }: { pet: Pet }) {
  const log = useStore((s) => s.log),
    n = raised(pet, log)
  return (
    <div className="progress">
      <div className="row">
        <span>
          <b>RM{n}</b> / RM{pet.target}
        </span>
        <strong>{pct(n / pet.target)}</strong>
      </div>
      <div className="track">
        <i style={{ width: pct(n / pet.target) }} />
      </div>
    </div>
  )
}
export function Art({ ex }: { ex: Exercise }) {
  return <div className={'art ' + ex} aria-hidden="true" />
}
export function Moves() {
  const t = useText()
  return (
    <section className="moves">
      <div className="row sectiontop">
        <h2>{t('pick')}</h2>
        <a className="link" href="#walk">
          <Footprints size={17} />
          Dog walk <ArrowUpRight size={15} />
        </a>
      </div>
      <div className="cards">
        {exs.map((ex) => (
          <a className={'move ' + ex} key={ex} href={'#challenge?ex=' + ex}>
            <div className="movetext">
              <span className="mini">
                <Timer size={15} />
                {t('time')}
              </span>
              <h3>{t(ex)}</h3>
              <span>
                {TARGET[ex]} {t('reps')}
              </span>
              <i className="circle">
                <ArrowUpRight size={21} />
              </i>
            </div>
            <Art ex={ex} />
          </a>
        ))}
      </div>
    </section>
  )
}
export function Home() {
  const s = useStore(),
    t = useText(),
    p = chosen(s),
    cs = scoreCare(p)
  return (
    <>
      <section className="hero">
        <div className="herotext">
          <div className="eyebrow spotlight">
            <span />
            {s.selected ? t('selected') : t('spotlight')}
          </div>
          <h1>
            {t('move')}
            <br />
            <span>{p.name}.</span>
            <svg className="love" viewBox="0 0 80 71" fill="none" aria-hidden="true">
              <path
                d="M29 59C12 38 -7 13 12 7Q30 2 35 29C45 -5 83 0 71 25Q64 41 29 59Z"
                stroke="currentColor"
                strokeWidth="6"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </svg>
          </h1>
          <p>
            {s.lang === 'en' ? (
              <>
                Complete a 60-second workout to unlock <b>RM1</b> from a sponsor for {p.name}’s care.
              </>
            ) : s.lang === 'zh' ? (
              <>
                完成 60 秒运动，为 {p.name} 解锁 <b>RM1</b> 赞助护理金。
              </>
            ) : (
              <>
                Bersenam selama 60 saat untuk membuka <b>RM1</b> tajaan bagi penjagaan {p.name}.
              </>
            )}
          </p>
          <div className="heroacts">
            <a className="btn" href="#challenge">
              {t('start')}
              <ArrowRight size={19} />
            </a>
            <a className="play" href="#challenge?demo=trace">
              <span className="circle">
                <Play size={13} fill="currentColor" />
              </span>
              {t('demo')}
            </a>
          </div>
        </div>
        <div className="portrait">
          <div className="sun" />
          <img
            className={p.id === 'milo' ? 'dog' : 'otherpet'}
            fetchPriority="high"
            srcSet={p.id === 'milo' ? './milo-small.webp 560w, ./milo.webp 1050w' : undefined}
            sizes="(max-width: 740px) 265px, 510px"
            src={p.image}
            alt={p.name + ' · illustrative ' + p.species + ' portrait'}
          />
          <svg className="rays" viewBox="0 0 100 100" aria-hidden="true">
            <path
              d="M38 52Q23 32 14 27 M56 37L53 10 M23 72L5 69"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="8"
            />
          </svg>
          <svg className="twinkle" viewBox="0 0 80 90" aria-hidden="true">
            <path
              d="M36 0Q40 40 71 44Q41 48 35 86Q32 49 0 44Q30 40 36 0 M66 0Q67 15 80 17Q68 18 66 35Q63 19 52 17Q64 15 66 0"
              fill="currentColor"
            />
          </svg>
        </div>
        <div className="carefloat">
          <div className="row">
            <div className="bubble">
              <Heart size={19} fill="#fe925d" />
            </div>
            <div>
              <strong>{p.name}’s care fund</strong>
              <small>
                {p.need} · {p.waited} days waiting
              </small>
            </div>
            <a href="#pets" aria-label={t('switch')} title={t('switch')} className="round">
              <Repeat2 size={18} />
            </a>
          </div>
          <Progress pet={p} />
          <Modal
            title={t('why')}
            classes="link small"
            button={
              <>
                {t('why')} <ArrowUpRight size={14} />
              </>
            }
          >
            <Facts pet={p} />
            <a className="btn" href="#pets">
              {t('switch')}
            </a>
          </Modal>
        </div>
      </section>
      <div className="under">
        <a href="#ledger">
          <Coins size={18} />
          <span>{t('sim')}</span>
          <b>RM{POOL - spent(s.log)} left</b>
          <span className="dot">·</span>
          <span>
            {t('history')} <b>RM{spent(s.log.filter((e) => date(e.time) === date(Date.now())))}</b>
          </span>
        </a>
        <a className="link" href="#pets">
          <PawPrint size={16} />
          {t('switch')}
          <MoveRight size={18} />
        </a>
      </div>
      <Moves />
      <div className="homebase">
        <div>
          <span className="eyebrow">Behind the spotlight</span>
          <h2>
            {p.name} has waited {p.waited} days.
          </h2>
          <p>
            CareNeed estimates a {pct(cs.p100)} chance of a long wait for a profile like this one. The
            queue also gives overlooked pets a turn.
          </p>
          <a href="#models" className="link">
            Explore the models <ArrowRight size={17} />
          </a>
        </div>
        <div className="stack">
          {[
            ['teams', 'Start a team', Users],
            ['ledger', 'Follow the money', Coins],
            ['pilot', 'Join the pilot', CalendarDays],
            ['about', 'How privacy works', ShieldCheck],
          ].map(([key, label, Icon]) => (
            <a className="row" key={String(key)} href={'#' + key}>
              <Icon size={21} />
              {String(label)}
              <ArrowUpRight size={18} />
            </a>
          ))}
        </div>
      </div>
    </>
  )
}
export function Facts({ pet: p }: { pet: Pet }) {
  const log = useStore((s) => s.log),
    c = scoreCare(p)
  return (
    <div className="facts">
      <h3>
        {p.name} · {p.need}
      </h3>
      <p>
        {p.shelter} · {p.ageMonths} months old · {p.species} · synthetic profile
      </p>
      <ol>
        <li>
          <b>CareNeed {c.score}/100.</b> Estimated {c.days} care days from listing. {pct(c.p30)}{' '}
          probability of waiting over 30 days and {pct(c.p100)} in the longest wait group.
        </li>
        <li>
          Already waiting {p.waited} days, with {p.exposure} recent spotlight views.{' '}
          {c.reasons.join(' · ')}.
        </li>
        <li>
          {p.special ? 'Included in the special-care reserve.' : 'Included in the species reserve.'} RM
          {capacity(p, log)} remains available to this buddy under the shelter cap.
        </li>
      </ol>
      <p>
        RM{p.target} for {p.need.toLowerCase()} · RM{p.target - raised(p, log)} still needed. Estimated
        days use historical wait bands, not a countdown.
      </p>
    </div>
  )
}
export function Pets() {
  const [filter, set] = useState('All'),
    s = useStore(),
    t = useText()
  return (
    <>
      <div className="pagetop">
        <span className="eyebrow">Spotlight queue · Synthetic profiles</span>
        <h1>Find your buddy</h1>
        <p>Choose who your next workout supports. Each spot draws from a capped, simulated pool.</p>
      </div>
      <div className="chips">
        {['All', 'Dogs', 'Cats', 'Special care'].map((f) => (
          <button className="btn light" key={f} onClick={() => set(f)} aria-pressed={filter === f}>
            {f}
          </button>
        ))}
      </div>
      <div className="cards">
        {[...pets]
          .sort((a, b) => rank(b, raised(b, s.log)) - rank(a, raised(a, s.log)))
          .filter(
            (p) =>
              filter === 'All' ||
              filter.toLowerCase() === p.species + 's' ||
              (filter === 'Special care' && p.special),
          )
          .map((p) => (
            <div className="panel petcard stack" key={p.id}>
              <img src={p.image} alt={p.name} />
              <div className="row">
                <h2>{p.name}</h2>
                <span className="chip">{p.waited} days waiting</span>
              </div>
              <span>
                {p.need} · {p.ageMonths} mo {p.special ? '· Special care' : ''}
              </span>
              <Progress pet={p} />
              <Modal
                classes="link"
                title={t('why')}
                button={
                  <>
                    CareNeed {scoreCare(p).score}/100 · Details <ArrowUpRight size={16} />
                  </>
                }
              >
                <Facts pet={p} />
              </Modal>
              <button
                className="btn"
                disabled={!capacity(p, s.log)}
                onClick={() => {
                  update({ selected: p.id })
                  go('challenge')
                }}
              >
                {capacity(p, s.log) ? 'Move for ' + p.name : 'No slots left'} <ArrowRight size={18} />
              </button>
            </div>
          ))}
      </div>
    </>
  )
}
