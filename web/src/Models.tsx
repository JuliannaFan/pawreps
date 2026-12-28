import { useState } from 'react'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesCombined,
  PawPrint,
  type LucideIcon,
} from 'lucide-react'
import { careMetrics as care, scoreCareOnnx } from './care'
import { pets } from './core'
import forms from '../../models/forms.json'
import diagnostic from '../../models/diagnostics.json'
import verification from '../../models/verification_metrics.json'
import './models.css'

const notebook = 'https://www.kaggle.com/code/julianna66/pawreps-care-motion-and-allocation'
const fmt = (n: number) => n.toLocaleString('en-US')
const num = (n: number) => n.toFixed(4)
const percent = (n: number, digits = 1) => (100 * n).toFixed(digits) + '%'
const motion = verification.synthetic
const policyNames: Record<string, string> = {
  random: 'Random',
  popularity: 'Photo count',
  'greedy-risk': 'Risk first',
  'equal-split': 'Equal split',
  proposed: 'PawReps',
}
const attacks: Record<string, string> = {
  shake: 'Camera shake',
  replay: 'Screen replay',
  partial: 'Half movements',
  proxy: 'Stand-in',
  still: 'Still pose',
  loop: 'Looped recording',
}

function Title({
  Icon,
  label,
  title,
  badge,
}: {
  Icon: LucideIcon
  label: string
  title: string
  badge: string
}) {
  return (
    <div className="mc-title">
      <span className="mc-icon">
        <Icon size={25} aria-hidden />
      </span>
      <div>
        <span className="eyebrow">{label}</span>
        <h2>{title}</h2>
      </div>
      <span className="mc-badge">{badge}</span>
    </div>
  )
}

function Scores({ items }: { items: [string, string][] }) {
  return (
    <dl className="mc-scores">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function Table({
  label,
  titles,
  rows,
  emphasize,
}: {
  label: string
  titles: string[]
  rows: string[][]
  emphasize?: string
}) {
  return (
    <div role="region" aria-label={label} className="mc-overflow" tabIndex={0}>
      <table aria-label={label}>
        <thead>
          <tr>
            {titles.map((x) => (
              <th key={x} scope="col">
                {x}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...values]) => (
            <tr key={name} className={name === emphasize ? 'mc-pick' : ''}>
              <th scope="row">{name}</th>
              {values.map((x, i) => (
                <td key={titles[i + 1]}>{x}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CareCard() {
  const [parity, setParity] = useState<'ready' | 'running' | 'match' | 'error'>('ready')
  async function check() {
    setParity('running')
    try {
      for (const pet of pets) await scoreCareOnnx(pet)
      setParity('match')
    } catch {
      setParity('error')
    }
  }
  const g = care.grouped,
    s = care.stratified
  return (
    <section className="panel stack">
      <Title
        Icon={PawPrint}
        label="01 · CareNeed"
        title="Which pets might wait longer?"
        badge={care.synthetic ? 'Synthetic profiles' : 'Historical listings'}
      />
      <p>
        The full-record benchmark estimated five adoption time bands from {fmt(care.n)} Adoption Prediction
        listings. Each of the {fmt(care.groups)} rescuers appeared in only one of five test folds. This checks
        how well the model ranks pets from an unfamiliar rescuer.
      </p>
      <Scores
        items={[
          ['Ranked probability score', num(g.RPS)],
          ['Weighted kappa', num(g.QWK)],
          ['100-day ROC AUC', num(g.AUC)],
          ['Average precision', num(g.AP)],
        ]}
      />
      <p>
        Among the highest-risk 10% of listings, <strong>{percent(g.precision10)}</strong> had no adoption
        recorded within 100 days, compared with {percent(g.prevalence)} overall. This shortlist captured{' '}
        {percent(g.coverage10)} of all long waits.
      </p>
      <details>
        <summary>Validation and model comparisons</summary>
        <Table
          label="Form-specific validation"
          titles={['Inputs', 'AUC', 'Calibration error', 'Top 10% precision']}
          rows={Object.entries(forms.validation).map(([key, v]) => [
            key,
            num(v.AUC),
            num(v.ECE),
            percent(v.precision10),
          ])}
        />
        <p>
          Full is the historical benchmark. Defaults applies it to incomplete rows. The quick and detailed
          forms use separate retrained models.
        </p>
        <div className="stack">
          <p>
            Stratified folds let rescuers overlap and gave an AUC of {num(s.AUC)}, {num(s.AUC - g.AUC)} higher
            than the grouped estimate. A larger score on this split can overstate performance on new rescuers.
          </p>
          <Table
            label="Grouped out-of-fold performance"
            titles={['Model', 'RPS', 'AUC', 'Brier', 'ECE', 'Log loss']}
            emphasize={care.model}
            rows={Object.entries(diagnostic.grouped.ladder).map(([name, r]) => [
              name,
              num(r.RPS),
              num(r.AUC),
              num(r.Brier),
              num(r.ECE),
              num(r.logLoss),
            ])}
          />
          <p>
            Lower is better for RPS, Brier score, expected calibration error (ECE) and log loss. RPS measures
            error across all ordered bands. Other columns here focus on the 100-day outcome. Text uses
            character and word counts. Media uses photo and video counts.
          </p>
          <p>
            Platt scaling reduced calibration error relative to the raw tree and isotonic calibration. The raw
            tree had slightly lower RPS and Brier loss. Calibration used a separate set of rescuers within
            each training fold.
          </p>
        </div>
      </details>
      <details>
        <summary>Errors, subgroups and limitations</summary>
        <div className="stack">
          <p>
            At a diagnostic 50% cutoff, the model flagged {fmt(diagnostic.errors.falsePositive.n)} shorter
            stays and missed {fmt(diagnostic.errors.falseNegative.n)} long stays. The queue ranks by risk
            instead of using this cutoff.
          </p>
          <Table
            label="Grouped validation by subgroup"
            titles={['Subgroup', 'Listings', 'AUC', 'RPS', 'ECE']}
            rows={Object.entries(diagnostic.slices).map(([name, r]) => [
              name,
              fmt(r.n),
              num(r.AUC),
              num(r.RPS),
              num(r.ECE),
            ])}
          />
          <p>
            Small groups have more uncertain estimates. The top band is censored. We use 0, 4, 19, 65 and 120
            days as planning values. Real waits may be much longer. The score combines 70% of 100-day risk and
            30% of 30-day risk. It cannot establish medical need or predict whether funding will change an
            outcome.
          </p>
        </div>
      </details>
      <details>
        <summary>Check the browser model</summary>
        <div className="stack">
          <p>
            The home page reads the same tree splits and calibration parameters as the{' '}
            {fmt(forms.exports.quick.bytes)}-byte quick ONNX graph. Across {fmt(care.parity.n)} rows, Python
            and ONNX differed by at most {forms.exports.quick.maxError.toExponential(2)} in probability. The
            allowed difference is {care.parity.tolerance}.
          </p>
          <p>
            Run both exports locally on the {pets.length} synthetic profiles. This fetches the ONNX runtime
            and model from this site.
          </p>
          <button type="button" className="btn light" disabled={parity === 'running'} onClick={check}>
            {parity === 'running' ? 'Checking…' : 'Compare both exports'}
          </button>
          <span role="status">
            {parity === 'match'
              ? 'All ' + pets.length + ' profiles matched across all five bands within tolerance.'
              : parity === 'error'
                ? 'Comparison unavailable or outside tolerance. Check your connection and retry.'
                : ''}
          </span>
        </div>
      </details>
      <a href="#shelter" className="link">
        Score a new profile <ArrowRight size={16} aria-hidden />
      </a>
    </section>
  )
}

function MotionCard() {
  return (
    <section className="panel stack">
      <Title
        Icon={Activity}
        label="02 · Movement verification"
        title="Did the set pass the checks?"
        badge="Synthetic validation"
      />
      <p>
        MediaPipe tracks 33 body landmarks on the device. A counter checks range, timing and visibility. A
        logistic model scores ten motion features including rhythm, symmetry and response time to a random
        two-second hand check.
      </p>
      <p>
        We generated {fmt(motion.n)} motion signals. The training, validation and test sets used{' '}
        {motion.train_people}, {motion.val_people} and {motion.test_people} distinct simulated participants
        respectively. These results describe {motion.test_n} held-out simulations.{' '}
        <strong>Live participant accuracy is unknown.</strong> The hand cue reduced false accepts from 91 to
        11. Adding the model reduced them to 10.
      </p>
      <Scores
        items={[
          ['ROC AUC', num(motion.roc_auc)],
          ['Average precision', num(motion.average_precision)],
          ['False acceptance', percent(motion.far, 2)],
          ['False rejection', percent(motion.frr, 2)],
        ]}
      />
      <p>
        The set must reach its rep goal, pass the hand check and keep average visibility at or above 50%.
        Scores of {percent(motion.pass, 0)} and above pass. Scores from {percent(motion.reject_below, 0)} up
        to that threshold go to review. Lower scores fail. Only a pass can unlock simulated funds.
      </p>
      <details>
        <summary>Attack tests and counting error</summary>
        <div className="stack">
          <Table
            label="Blocked synthetic attempts"
            titles={['Simulated trial', 'Cases', 'Blocked']}
            rows={Object.entries(motion.by_attack).map(([kind, row]) => [
              attacks[kind] || kind,
              fmt(row.n),
              percent(row.blocked),
            ])}
          />
          <p>
            Review and rejection both block payment. Threshold selection weighted false acceptance twice as
            heavily as false rejection on validation data. The mean absolute count error was{' '}
            {motion.rep_mae_genuine.toFixed(3)} reps across {motion.test_genuine} simulated genuine sets,
            measured against generated cycles.
          </p>
          <p>
            The simulation starts with motion signals and skips camera detection. An informed stand-in can
            still respond to a cue. Recorded clips only preview counts. The judge trace plays synthetic
            keypoints. We need consented trials with human counts before using this approach for real payouts.
          </p>
        </div>
      </details>
      <a href="#challenge?demo=replay" className="link">
        Try a missed cue <ArrowRight size={16} aria-hidden />
      </a>
    </section>
  )
}

function AllocationCard() {
  const [pool, setPool] = useState(1000)
  const [weight, setWeight] = useState(0.65)
  const rows = care.allocation.filter(
    (r) => r.pool === pool && (r.policy !== 'proposed' || r.weight === weight),
  )
  const ours = rows.find((r) => r.policy === 'proposed')!
  const risk = rows.find((r) => r.policy === 'greedy-risk')!
  return (
    <section className="panel stack">
      <Title
        Icon={ChartNoAxesCombined}
        label="03 · Allocation policy"
        title="How far can the pool reach?"
        badge="Simulated budget"
      />
      <p>
        Five policies use the same full-record historical benchmark, held-out risk scores and simulated care
        gaps. The allocator uses outcomes only to evaluate the result. Change the pool or the weight assigned
        to waiting risk to compare the recorded runs.
      </p>
      <div className="mc-filters">
        <label>
          Pool size
          <select value={pool} onChange={(e) => setPool(Number(e.target.value))}>
            {[1000, 10000].map((p) => (
              <option value={p} key={p}>
                RM{fmt(p)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Risk weight
          <select value={weight} onChange={(e) => setWeight(Number(e.target.value))}>
            {[0.4, 0.65, 0.85].map((x) => (
              <option value={x} key={x}>
                {percent(x, 0)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="mc-chart" role="group" aria-label="Long-wait coverage with at least one ringgit">
        <strong>Long-wait pets receiving at least RM1</strong>
        {rows.map((r) => (
          <div key={r.policy} className={'mc-bar ' + (r.policy === 'proposed' ? 'mc-highlight' : '')}>
            <span>{policyNames[r.policy]}</span>
            <div aria-hidden>
              <i style={{ width: percent(r.longCoverageRM1, 3) }} />
            </div>
            <b>{percent(r.longCoverageRM1, 2)}</b>
          </div>
        ))}
      </div>
      <p aria-live="polite">
        PawReps directs {percent(ours.longShare)} of spending to long waits and reaches{' '}
        {percent(ours.longCoverageRM1, 2)} of those pets with at least RM1 each. Ranking by risk alone directs{' '}
        {percent(risk.longShare)} to them but reaches {percent(risk.longCoverageRM1, 2)}.
      </p>
      <details>
        <summary>Allocation trade-offs and safeguards</summary>
        <div className="stack">
          <Table
            label="Funding policies"
            titles={['Policy', 'Long-wait share', 'Special care', 'Gini', 'Care days / RM']}
            emphasize="PawReps"
            rows={rows.map((r) => [
              policyNames[r.policy],
              percent(r.longShare),
              percent(r.specialShare),
              num(r.gini),
              num(r.careDaysPerRM),
            ])}
          />
          <p>
            A higher Gini means more concentration. Care days are a planning estimate. Equal allocation
            spreads funds so thinly that each pet receives under RM1 in these scenarios.
          </p>
          <p>
            The optimizer reserves at least 25% for special care and 20% per species. Each rescuer can receive
            at most 35%. A pet’s reserve stops at its care gap. The scenario leaves RM
            {ours.rollover.toFixed(2)} unspent.
          </p>
          <p>
            The browser uses a simpler whole-ringgit reservation rule for six fictional pets. Users choose
            which reserved slots to unlock. Actual releases can differ from the planned shares.
          </p>
        </div>
      </details>
      <a href="#ledger" className="link">
        Inspect the simulated ledger <ArrowRight size={16} aria-hidden />
      </a>
    </section>
  )
}

export default function Models() {
  return (
    <>
      <div className="pagetop">
        <div className="eyebrow">Model cards · Version 2</div>
        <h1>How PawReps decides</h1>
        <p>
          <a href="#evidence" className="link">
            Open judge dashboard →
          </a>{' '}
          Compare input modes and test inference speed.
        </p>
        <a href={notebook} className="link" target="_blank" rel="noopener noreferrer">
          Open Kaggle notebook <ArrowUpRight size={16} aria-hidden />
        </a>
      </div>
      <div className="mc-grid">
        <CareCard />
        <MotionCard />
        <AllocationCard />
      </div>
    </>
  )
}
