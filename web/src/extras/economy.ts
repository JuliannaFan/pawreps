// Values are scenario inputs, not quotes, conversions or observed pilot results.
export const base = {
  participation: 0.2,
  unlock: 0.2,
  match: 5,
  premium: 2,
  card: false,
  hosting: 0,
  service: 0,
  administration: 0,
}
export type Scenario = typeof base
export const sensitivity = {
  participation: [0.1, 0.5, 1, 2],
  unlock: [0.05, 0.1, 0.2, 0.5],
  match: [1, 3, 5, 10],
  premium: [0.5, 1, 2, 5],
}
export const passPrice = 9.9
export const careShare = 0.7
const cents = (rm: number) => Math.round(rm * 100 + 1e-8) / 100
export function estimate(s: Scenario, people = Math.round((500000 * s.participation) / 100)) {
  const sponsor = cents(people * s.unlock)
  const matches = (people * s.match) / 100
  const passes = (people * s.premium) / 100
  const gifts = cents(matches * 5)
  const premium = cents(passes * passPrice)
  const gross = cents(sponsor + gifts + premium + s.administration)
  const care = cents(sponsor + gifts + premium * careShare)
  const fees = cents((gifts + premium) * (s.card ? 0.029 : 0.01) + (s.card ? 1.35 * (matches + passes) : 0))
  const staff = cents((20 * people) / 1000)
  const domain = 5
  const expenses = cents(fees + staff + domain + s.hosting + s.service)
  const margin = cents(gross - expenses - care)
  return {
    breakEvenFee: cents(Math.max(0, s.administration - margin)),
    people,
    sponsor,
    gifts,
    premium,
    gross,
    care,
    fees,
    staff,
    domain,
    expenses,
    margin,
    marginPercent: gross > 0 ? (margin * 100) / gross : null,
    afterCosts: cents(gross - expenses),
  }
}
