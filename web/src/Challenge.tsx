import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Play,
  Video,
  ShieldCheck,
  Upload,
  Repeat,
  CameraOff,
  Hand,
  Timer,
  Check,
  Square,
  RefreshCcw,
  Footprints,
} from 'lucide-react'
import {
  useStore,
  chosen,
  update,
  exs,
  capacity,
  go,
  sourceName,
  settle,
  money,
  POOL,
  spent,
  pct,
  pets,
} from './core'
import { enabled, validRoom, startRoom, finishRoom, type Ticket } from './rooms'
import { startMotion, type Source, type Exercise, type Frame, type Result, TARGET } from './motion'
import { useText, Art } from './ui'
import { track } from './extras/pilot'
export let liveStudy: { id: string; result: Result; exercise: Exercise } | undefined
export function clearStudy() {
  liveStudy = undefined
}
const tips = {
  squat:
    'Stand slightly side-on with your feet visible. Start upright, squat until your knees bend to about 90°, then stand tall.',
  jack: 'Face the camera. Start with feet together and arms down. Jump wide with hands overhead, then return to start.',
  raise:
    'Sit facing the camera. Keep your shoulders, elbows and hands in view. Raise both arms overhead, then lower to your sides.',
}
export default function Challenge({ query }: { query: URLSearchParams }) {
  const s = useStore(),
    t = useText()
  const p = pets.find((p) => p.id === query.get('pet')) || chosen(s)
  const [exercise, choose] = useState<Exercise>(exs.find((x) => x === query.get('ex')) || 'squat')
  const [active, activate] = useState<Source | null>(null),
    [frame, show] = useState<Frame | null>(null),
    [error, warn] = useState('')
  const canvas = useRef<HTMLCanvasElement>(null),
    video = useRef<HTMLVideoElement>(null),
    stop = useRef<() => void>(() => {}),
    file = useRef<HTMLInputElement>(null)
  const requested = query.get('room')
  const room = enabled() && validRoom(requested) ? requested : ''
  const version = useRef(0)
  function reset() {
    version.current++
    stop.current()
    activate(null)
    show(null)
    if (file.current) file.current.value = ''
  }
  async function begin(source: Source, clip?: File) {
    if (!video.current || !canvas.current || active) return
    const id =
      globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)
    const tags = { id, exercise, source }
    activate(source)
    warn('')
    show(null)
    track('start', tags)
    const onError = (message: string) => {
      reset()
      warn(message)
    }
    try {
      const generation = ++version.current
      let ticket: Ticket | undefined
      if (room && source === 'camera') {
        try {
          ticket = await startRoom(room, exercise)
        } catch (e) {
          if (version.current === generation) onError(e instanceof Error ? e.message : 'Room unavailable')
          return
        }
        if (version.current !== generation || !video.current || !canvas.current) return
      }
      stop.current = startMotion({
        ticket,
        exercise,
        source,
        file: clip,
        video: video.current,
        canvas: canvas.current,
        onFrame: show,
        onError,
        onFinish: async (r) => {
          stop.current()
          const log = settle(useStore.getState().log, id, p, exercise, source, r)
          update({ log, selected: p.id })
          track('finish', { ...tags, reps: r.reps, score: r.score, decision: r.decision })
          liveStudy = source === 'camera' ? { id, result: r, exercise } : undefined
          if (ticket) {
            let message = 'Room result unavailable. Check the room before retrying.'
            try {
              const saved = await finishRoom(room, ticket, r)
              message = 'Room result · ' + saved.status + ' · RM' + saved.left + ' left'
            } catch {
              /* Never retry a claim automatically. */
            }
            try {
              sessionStorage.setItem('room:' + id, JSON.stringify({ room, message }))
            } catch {}
            if (generation !== version.current) return
          }
          go('result?id=' + id)
        },
      })
    } catch {
      onError('Could not start. Check camera permission or play a synthetic trace.')
    }
  }
  useEffect(() => {
    const demo = query.get('demo')
    if (demo === 'trace' || demo === 'replay') begin(demo)
    return () => {
      version.current++
      stop.current()
    }
  }, [])
  const demo = active === 'trace' || active === 'replay',
    left = Math.ceil(frame?.remaining ?? 60)
  return (
    <>
      <div className="row navback">
        <a className="link" href="#home">
          <ArrowLeft size={17} /> {t('home')}
        </a>
        <a className="link" href="#pets">
          {t('switch')} <ArrowRight size={16} />
        </a>
      </div>
      <div className={'layout ' + (active ? 'round-active' : '')}>
        <section className="stack">
          <div className="stage">
            <video muted playsInline ref={video} hidden={!active || demo} />
            <canvas ref={canvas} hidden={!active} />
            {!active && (
              <div className="emptycam">
                <Art ex={exercise} />
                <strong>{t('ready')}</strong>
                <span>{t('local')}</span>
              </div>
            )}
            {active && !frame && (
              <div className="emptycam">
                <span className="load" />
                <strong>{demo ? 'Preparing trace…' : 'Loading local pose model…'}</strong>
              </div>
            )}
            <div className="camlabel">
              <span className="led" />
              {active ? sourceName[active] + (demo ? ' · Synthetic ×8' : '') : 'Camera off'}
            </div>
            {frame && (
              <div className="live-reps" aria-hidden="true">
                {frame.reps} / {TARGET[exercise]} reps
              </div>
            )}
            <div className="clock">
              <Timer size={19} />
              {left === 60 ? '1:00' : '0:' + String(left).padStart(2, '0')}
            </div>
          </div>
          <div className={'callout ' + (frame?.prompt ? 'prompt' : '')} role="status">
            {frame?.prompt ? (
              <>
                <Hand />{' '}
                {s.lang === 'zh'
                  ? '先放下双手，再'
                  : s.lang === 'ms'
                    ? 'Turunkan tangan.'
                    : 'Hands down first.'}{' '}
                {t('proof')} {t(frame.prompt)} · {frame.held.toFixed(1)} / 2s
              </>
            ) : frame?.passedCue ? (
              <>
                <Check /> Hand cue complete. Finish the set.
              </>
            ) : frame && !frame.visible ? (
              <>
                <CameraOff /> Step into view and check lighting.
              </>
            ) : (
              <>
                <ShieldCheck /> {t('tips')}
              </>
            )}
          </div>
          <div className="meter panel">
            <div>
              <span className="eyebrow">{t('reps')}</span>
              <h2>
                {frame?.reps || 0} <small>/ {TARGET[exercise]}</small>
              </h2>
            </div>
            <div>
              <div className="row">
                <strong>{t('score')}</strong>
                <b>{pct(frame?.score ?? 0)}</b>
              </div>
              <div className="track">
                <i style={{ width: pct(frame?.score ?? 0) }} />
              </div>
            </div>
          </div>
        </section>
        <aside className="panel stack trainer">
          <div className="row">
            <div>
              <span className="eyebrow">60 seconds · RM1</span>
              <h1>{t(exercise)}</h1>
            </div>
            <img className="avatar" src={p.image} alt={p.name} />
          </div>
          <div className="chips">
            {exs.map((x) => (
              <button
                disabled={!!active}
                key={x}
                aria-pressed={exercise === x}
                className="btn light"
                onClick={() => choose(x)}
              >
                {t(x)}
              </button>
            ))}
          </div>
          <p>{tips[exercise]}</p>
          <p>
            <b>
              {p.name} · {p.need}
            </b>
            <br />
            {t('sim')} · {money(POOL - spent(s.log))} left
          </p>
          {!capacity(p, s.log) && (
            <a href="#pets" className="link">
              Slots filled. Select another buddy →
            </a>
          )}
          {error && (
            <div role="alert" className="error">
              {error} Try Judge Demo Trace below.
            </div>
          )}
          {active ? (
            <>
              <button className="btn light" onClick={reset}>
                <Square size={16} /> {t('stop')}
              </button>
              <p>
                {demo
                  ? 'Simulated joint sequence. This demonstration cannot verify a real person.'
                  : active === 'upload'
                    ? 'Video stays local. Uploaded clips cannot unlock funds.'
                    : 'No video is uploaded or stored. Your set stops after 60 seconds.'}
              </p>
            </>
          ) : (
            <>
              {room && (
                <p>
                  Room round · Starting sends the exercise and a one-use ticket request. Finishing sends a
                  count, visibility, score and hand-check outcome. No images or joint tracks leave this
                  browser. Only anonymous results persist.{' '}
                  <a className="link" href="#challenge">
                    Play locally instead
                  </a>
                </p>
              )}
              <button className="btn" onClick={() => begin('camera')}>
                <Video size={19} />
                {room ? 'Agree and start room camera' : t('camera')}
              </button>
              <input
                ref={file}
                type="file"
                accept="video/*"
                aria-label="Local video file"
                hidden
                onChange={(e) => {
                  if (e.target.files?.[0]) begin('upload', e.target.files[0])
                }}
              />
              <button className="btn light" onClick={() => file.current?.click()}>
                <Upload size={18} />
                {t('video')}
              </button>
              <small>Video preview only. An upload cannot prove live response.</small>
              <div className="demobox stack">
                <span className="eyebrow">No camera · Synthetic traces</span>
                <button className="btn lime" onClick={() => begin('trace')}>
                  <Play size={16} fill="currentColor" />
                  Judge Demo Trace
                </button>
                <button className="link" onClick={() => begin('replay')}>
                  <Repeat size={16} />
                  Test a missed cue
                </button>
              </div>
            </>
          )}
        </aside>
      </div>
    </>
  )
}
export function Walk() {
  const [tick, setTick] = useState(0),
    [run, setRun] = useState(false)
  useEffect(() => {
    if (!run) return
    const id = setInterval(() => setTick((n) => Math.min(60, n + 1)), 160)
    return () => clearInterval(id)
  }, [run])
  useEffect(() => {
    if (tick === 60) setRun(false)
  }, [tick])
  const steps = Math.floor(1.62 * tick + Math.sin(tick / 4))
  return (
    <section className="panel narrow stack">
      <span className="eyebrow">Sensor simulation · No GPS</span>
      <h1>Walk with {chosen(useStore()).name}</h1>
      <Footprints size={52} />
      <h2>{steps} / 90 steps</h2>
      <div className="track">
        <i style={{ width: pct(tick / 60) }} />
      </div>
      <p>{tick}s / 60s · Accelerated synthetic step trace. No sponsor credit.</p>
      <button
        className="btn"
        onClick={() => {
          if (!run && (tick === 0 || tick === 60))
            track('start', { id: Date.now().toString(), source: 'walk', exercise: 'walk' })
          if (tick === 60) setTick(0)
          setRun(!run)
        }}
      >
        {tick === 60 ? <RefreshCcw /> : <Footprints />}
        {run ? 'Pause' : tick === 60 ? 'Replay' : 'Play walk'}
      </button>
      <p>
        In a mobile pilot we would request opt-in access to step totals, compare pace and device motion, and
        discard route data.
      </p>
      <a className="link" href="#challenge">
        Try a verified workout <ArrowRight size={16} />
      </a>
    </section>
  )
}
