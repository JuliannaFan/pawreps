import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'sonner'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/dm-sans'
import { Header, Home, Pets, more } from './ui'
import { chosen, useStore, spent, streak } from './core'
import { track } from './extras/pilot'
import './styles.css'

const Challenge = lazy(() => import('./Challenge'))
const Walk = lazy(() => import('./Challenge').then((m) => ({ default: m.Walk })))
const ResultPage = lazy(() => import('./Results').then((m) => ({ default: m.ResultPage })))
const Ledger = lazy(() => import('./Results').then((m) => ({ default: m.Ledger })))
const Evidence = lazy(() => import('./Evidence'))
const Shelter = lazy(() => import('./Shelter'))
const Models = lazy(() => import('./Models'))
const extras = {
  teams: lazy(() => import('./extras').then((m) => ({ default: m.Teams }))),
  premium: lazy(() => import('./extras').then((m) => ({ default: m.Premium }))),
  simulator: lazy(() => import('./extras').then((m) => ({ default: m.Simulator }))),
  pilot: lazy(() => import('./extras').then((m) => ({ default: m.Pilot }))),
}
class Catch extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() {
    return { broken: true }
  }
  render() {
    return this.state.broken ? (
      <div className="panel stack">
        <h1>That screen didn’t load.</h1>
        <p>Check your connection. You can retry or return to Today to try the camera-free demo.</p>
        <button className="btn" onClick={() => location.reload()}>
          Retry
        </button>
        <a href="#home">Back to Today</a>
      </div>
    ) : (
      this.props.children
    )
  }
}
function About() {
  return (
    <div className="narrow stack">
      <div className="pagetop">
        <span className="eyebrow">Demo · Guest mode</span>
        <h1>Privacy & credits</h1>
      </div>
      <section className="panel stack">
        <h2>Movement stays here</h2>
        <p>
          PawReps processes camera frames and clips in your browser. It never sends or saves the footage.
          Close a set to stop your camera. Each workout stores its time, exercise, buddy, source, count,
          score, outcome and simulated amounts in this browser. A shared device shares these records.
        </p>
        <p>
          Local teams and settings stay on this device. A relay link includes a sequence of exercise types.
          Optional server rooms use an anonymous cookie, exercise, one-use ticket, rep count, score,
          visibility and cue result. The server retains ticket metadata and outcomes for up to seven days,
          without raw features, images or video. The optional pilot requires separate consent. You can export
          or withdraw in the pilot tab. A supervised study can separately export motion summaries after a live
          set. Removing this site’s stored data clears local progress. Keep any downloaded study files
          private.
        </p>
        <p>
          The static web host receives ordinary site requests. There is no third-party analytics service.
          Opening WhatsApp shares the link and proposed text with that service. Nothing posts automatically.
        </p>
        <a className="link" href="#pilot">
          Pilot consent and controls →
        </a>
      </section>
      <section className="panel stack">
        <h2>What’s real</h2>
        <p>
          CareNeed uses the official historical Adoption Prediction training table from Kaggle. Live rep
          counting uses MediaPipe Pose Landmarker Lite. Motion classification metrics use synthetic sequences.
          A score is a test signal, never proof of identity.
        </p>
        <p>
          All public buddies, their needs, sponsor, balances, rankings and payments are simulated. Milo and
          the workout illustrations are generated artwork. Additional images are CC0 portraits by Maxinjo,
          iezalel7williams, jf2c and Lottie’s pets & stuff. No real donation or endorsement is implied.
        </p>
        <a className="link" href="./credits.txt">
          Open source & photo credits →
        </a>
        <a className="link" href="./licenses.txt">
          Software licenses →
        </a>
        <a className="link" href="#models">
          Inspect models →
        </a>
      </section>
    </div>
  )
}
function App() {
  const [hash, set] = useState(location.hash)
  const [page, qs] = hash.slice(1).split('?'),
    q = new URLSearchParams(qs)
  const s = useStore(),
    pet = chosen(s)
  useEffect(() => {
    track('visit')
    const change = () => {
      set(location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    document.documentElement.lang = s.lang
    document.documentElement.className = [
      s.calm ? 'calm' : '',
      s.contrast ? 'contrast' : '',
      s.large ? 'large' : '',
    ].join(' ')
  }, [s.lang, s.calm, s.contrast, s.large])
  useEffect(() => {
    document.title =
      'PawReps · ' +
      (more[page] ||
        (
          {
            pets: 'Buddies',
            teams: 'Teams',
            ledger: 'Sponsor ledger',
            challenge: 'Challenge',
            result: 'Your result',
          } as Record<string, string>
        )[page] ||
        'Today')
    document.getElementById('main')?.focus({ preventScroll: true })
  }, [hash])
  const Extra = Object.hasOwn(extras, page) ? extras[page as keyof typeof extras] : undefined
  const props = {
    completions: s.log.filter((e) => e.reward).length,
    streak: streak(s.log),
    earned: spent(s.log),
    petName: pet.name,
    petImage: pet.image,
  }
  const body = Extra ? (
    <Extra {...props} />
  ) : page === 'challenge' ? (
    <Challenge query={q} />
  ) : page === 'result' ? (
    <ResultPage id={q.get('id') || ''} />
  ) : page === 'ledger' ? (
    <Ledger />
  ) : page === 'pets' ? (
    <Pets />
  ) : page === 'shelter' ? (
    <Shelter query={q} />
  ) : page === 'walk' ? (
    <Walk />
  ) : page === 'evidence' ? (
    <Evidence />
  ) : page === 'models' ? (
    <Models />
  ) : page === 'about' ? (
    <About />
  ) : (
    <Home />
  )
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Skip to content
      </a>
      <Header key={hash} page={page || 'home'} />
      <main id="main" tabIndex={-1}>
        <Catch key={hash}>
          <Suspense
            fallback={
              <div className="panel" role="status">
                Loading…
              </div>
            }
          >
            {body}
          </Suspense>
        </Catch>
      </main>
      <footer>
        <a href="#home" className="brand">
          <img src="./paw.svg" alt="" width="30" height="30" />
          PawReps
        </a>
        <div>
          {Object.entries(more).map(([k, v]) => (
            <a key={k} href={'#' + k}>
              {v}
            </a>
          ))}
        </div>
        <small>Demo · Fictional pets and sponsors · Simulated payments only</small>
      </footer>
      <Toaster position="bottom-center" />
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
