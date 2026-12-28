import { useState } from 'react'
import { RotateCcw, ArrowUpRight, ChartNoAxesCombined } from 'lucide-react'
import { Page, numberText, rm, type Props } from './shared'
import { base, estimate, sensitivity, type Scenario } from './economy'

type Rate = keyof typeof sensitivity
const knobs: { key: Rate; name: string; min: number; max: number; step: number }[] = [
  { key: 'participation', name: 'Participation', min: 0.05, max: 2, step: 0.05 },
  { key: 'unlock', name: 'Sponsor per completion', min: 0.05, max: 1, step: 0.05 },
  { key: 'match', name: 'Participants matching RM5', min: 0, max: 10, step: 0.5 },
  { key: 'premium', name: 'Premium at RM9.90', min: 0, max: 5, step: 0.5 },
]
const rate = (key: Rate, n: number) => (key === 'unlock' ? rm(n) : n + '%')
type Budget = ReturnType<typeof estimate>
function Lines({ rows }: { rows: [string, number][] }) {
  return (
    <dl className="px-lines">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{rm(v)}</dd>
        </div>
      ))}
    </dl>
  )
}
function BudgetView({ budget: b, s }: { budget: Budget; s: Scenario }) {
  return (
    <section className="panel">
      <div className="px-cardhead">
        <h2>Per 1,000 participants</h2>
        <ChartNoAxesCombined size={24} aria-hidden />
      </div>
      <p>One completed challenge each, one month.</p>
      <div className="px-statement">
        <div>Gross receipts</div>
        <strong>{rm(b.gross)}</strong>
        <div className="px-stack" aria-hidden>
          {[b.sponsor, b.gifts, b.premium, s.administration].map((n, i) => (
            <span key={i} style={{ width: (100 * n) / b.gross + '%' }} />
          ))}
        </div>
        <div className="px-legend">
          {['Sponsor', 'Matches', 'Premium', 'Admin fee'].map((k, i) => (
            <span key={k}>
              <i />
              {k} <b>{rm([b.sponsor, b.gifts, b.premium, s.administration][i])}</b>
            </span>
          ))}
        </div>
      </div>
      <Lines
        rows={[
          ['Payment fees', b.fees],
          ['Hosting + inference', s.hosting],
          ['Shared service', s.service],
          ['Domain + certificate', b.domain],
          ['Review + support', b.staff],
          ['After expenses', b.afterCosts],
          ['Care commitment', b.care],
        ]}
      />
      <div className={'px-balance' + (b.margin < 0 ? ' px-short' : '')} role="status">
        <span>Platform balance ({b.marginPercent?.toFixed(1)}%)</span>
        <strong>{rm(b.margin)}</strong>
      </div>
      <p>
        Break-even sponsor administration fee · <strong>{rm(b.breakEvenFee)}</strong> per month
      </p>
      <p className="px-small">
        {b.margin < 0
          ? 'This scenario needs ' + rm(-b.margin) + ' in outside support to fund the full care amount.'
          : 'The remaining balance covers unpriced costs or a reserve.'}
      </p>
    </section>
  )
}
export function Simulator(_props: Props) {
  const [s, set] = useState<Scenario>(base)
  const [which, tab] = useState<Rate>('participation')
  const scaled = estimate(s)
  const thousand = estimate(s, 1000)
  return (
    <Page
      label="Impact simulator"
      title="How far could a minute go?"
      description="Test a monthly funding plan. These are hypothetical inputs, including the 500,000-person audience. No payments are processed."
    >
      <div className="px-grid">
        <section className="panel">
          <div className="px-cardhead">
            <h2>Change the assumptions</h2>
            <button
              className="px-link"
              onClick={() => {
                set(base)
                tab('participation')
              }}
            >
              <RotateCcw size={15} aria-hidden />
              Reset
            </button>
          </div>
          {knobs.map(({ key, name, min, max, step }) => (
            <div key={key} className="px-knob">
              <label htmlFor={'sim-' + key}>{name}</label>
              <output htmlFor={'sim-' + key}>
                {rate(key, s[key])}
                {key === 'participation' ? ' · ' + numberText(scaled.people) + ' people' : ''}
              </output>
              <input
                id={'sim-' + key}
                type="range"
                min={min}
                max={max}
                step={step}
                value={s[key]}
                aria-valuetext={rate(key, s[key])}
                onChange={(e) => {
                  set({ ...s, [key]: e.target.valueAsNumber })
                  tab(key)
                }}
              />
            </div>
          ))}
          <details className="px-details">
            <summary>Stress test a shared campaign</summary>
            <p>
              Optional monthly sponsor fee, paid separately from the care pool by fee-free transfer. All
              figures are assumptions.
            </p>
            {(['service', 'administration'] as const).map((k) => (
              <div className="px-knob" key={k}>
                <label htmlFor={k}>
                  {k === 'service' ? 'Shared backend cost' : 'Sponsor administration fee'}
                </label>
                <output htmlFor={k}>{rm(s[k])}</output>
                <input
                  type="range"
                  id={k}
                  min="0"
                  max="150"
                  step="5"
                  value={s[k]}
                  onChange={(e) => set({ ...s, [k]: e.target.valueAsNumber })}
                />
              </div>
            ))}
            <button className="btn light" onClick={() => set({ ...base, service: 10, premium: 0.5 })}>
              Try 0.5% Premium + RM10 service
            </button>
          </details>
          <label className="px-field">
            Payment channel
            <select
              value={s.card ? 'card' : 'bank'}
              onChange={(e) => set({ ...s, card: e.target.value === 'card' })}
            >
              <option value="bank">Bank transfer · 1%</option>
              <option value="card">Card · 2.9% + RM1.35 per payment</option>
            </select>
          </label>
          <label className="px-check">
            <input
              type="checkbox"
              checked={!!s.hosting}
              onChange={(e) => set({ ...s, hosting: e.target.checked ? 22.5 : 0 })}
            />
            Add paid hosting at RM22.50 per month
          </label>
          <p className="px-small">
            The demo offers RM1 per unlock. This scenario starts at RM0.20 to test a smaller sponsor budget.
          </p>
        </section>
        <BudgetView budget={thousand} s={s} />
      </div>
      <section className="panel">
        <h2>At {s.participation}% participation</h2>
        <p>
          The sponsor would prepay a pool capped at {rm(scaled.sponsor)} for {numberText(scaled.people)}{' '}
          completions.
        </p>
        <div className="px-statline">
          {[
            ['Participants', numberText(scaled.people)],
            ['Gross', rm(scaled.gross)],
            ['Expenses', rm(scaled.expenses)],
            ['For care', rm(scaled.care)],
            ['Balance', rm(scaled.margin)],
          ].map(([name, val]) => (
            <div key={name}>
              <small>{name}</small>
              <strong>{val}</strong>
            </div>
          ))}
        </div>
        <div className="px-cardhead">
          <h3>Sensitivity by month</h3>
          <select
            aria-label="Variable to compare"
            value={which}
            onChange={(e) => tab(e.target.value as Rate)}
          >
            {knobs.map(({ key, name }) => (
              <option value={key} key={key}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div className="px-table" tabIndex={0} role="region" aria-label="Scenario comparisons">
          <table>
            <thead>
              <tr>
                {[
                  knobs.find((k) => k.key === which)?.name,
                  'People',
                  'Gross',
                  'Expenses',
                  'Care',
                  'Balance',
                ].map((v) => (
                  <th scope="col" key={v}>
                    {v}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sensitivity[which].map((v) => {
                const est = estimate({ ...s, [which]: v })
                return (
                  <tr key={v}>
                    <th scope="row">{rate(which, v)}</th>
                    <td>{numberText(est.people)}</td>
                    {[est.gross, est.expenses, est.care, est.margin].map((x, i) => (
                      <td key={i}>{rm(x)}</td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <details className="px-details">
          <summary>How the model works</summary>
          <p>
            We vary one input at a time. Participation sets the audience size in this section. The per-1,000
            table always uses 1,000 people.
          </p>
          <p>
            The care pool gets all sponsorship, all matches and 70% of monthly passes. The other 30% pays
            costs. Any deficit needs a subsidy before the full amount can reach shelters.
          </p>
          <p>
            Sponsor transfers are fee-free in this model. Bank or card fees apply separately to each match and
            pass. The flat card fee assumes US$0.30 at RM4.50 per dollar. Actual processor terms need
            verification.
          </p>
          <p>
            Inference runs on each device. We assume free hosting unless selected, RM5 per month for the
            domain and RM20 in support per 1,000 participants. Taxes, disputes, marketing and backend fraud
            controls are excluded.
          </p>
        </details>
        <a className="px-link" href="#premium">
          Explore Premium <ArrowUpRight size={16} aria-hidden />
        </a>
      </section>
    </Page>
  )
}
