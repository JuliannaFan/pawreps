# Can a one-minute workout cover care?

This is a monthly planning scenario in Malaysian ringgit (RM). All rates, volumes and prices are adjustable assumptions. No sponsor, processor or hosting vendor has quoted these terms. The demo's RM1 reward is illustrative. The budget uses RM0.20 to test a smaller sponsor commitment.

## Base case

Assume a hypothetical audience of 500,000. At 0.2% participation, 1,000 people each complete one eligible challenge. The sponsor funds the full cap before launch. Each donor makes one RM5 match, and each subscriber buys one RM9.90 monthly pass. Someone can do both.

| Monthly line | Calculation | RM |
|---|---|---:|
| Sponsor draw | 1,000 × 0.20 | 200.00 |
| Matches | 1,000 × 5% × 5 | 250.00 |
| Premium | 1,000 × 2% × 9.90 | 198.00 |
| **Gross** | Sponsor + matches + Premium | **648.00** |
| **Care commitment** | All sponsorship and matches + 70% of Premium | **588.60** |
| Platform budget | Remaining 30% of Premium | 59.40 |
| Payment fees | Bank scenario, 1% × (250 + 198) | 4.48 |
| Static hosting | Assumed free tier, stress case RM22.50/month | 0.00 |
| Server inference | Browser runs both models | 0.00 |
| Domain & TLS | Monthly provision, certificate included | 5.00 |
| Review & support | 1 hour per 1,000 people × RM20 | 20.00 |
| Total expenses | Payment fees + infrastructure + staff | 29.48 |
| Gross after expenses | 648 − 29.48 | 618.52 |
| **Platform balance** | 618.52 − 588.60 | **29.92** |

The balance is 4.62% of gross. Care retains its full allocation only if the platform covers all expenses. A negative platform balance is the outside subsidy required before making that commitment. Offline reconciliation, taxes, disputes, verification staff beyond the allowance, growth costs, maintenance, server-side review, fraud losses, refunds and insurance are outside this estimate. The demo processes no money.

## Payment risk

Assume the prepaid sponsor transfer has zero fee. Model a domestic transfer such as DuitNow or FPX at a hypothetical 1% without a flat fee. For comparison, assume card costs of 2.9% plus US$0.30 per payment, using RM4.50 per dollar for planning. The 70 customer transactions then cost RM107.49. At RM132.49 total expenses, only RM515.51 remains. The operator would need **RM73.09** to maintain the RM588.60 care commitment. A RM1 match would cost more to process than it raises under this card assumption. Validate local terms and minimum fees before a paid trial. Prefer batching or another channel if fees erase small contributions.

## Sensitivities

The [browser implementation](../web/src/extras/economy.ts) and impact simulator change one input at a time with all others held at their current settings. Scale adjusts participant counts and review time, with one domain and one hosting bill per month. Conversion counts are expectations and can be fractional. Round each monthly line to sen, then sum.

| Variable | Value | Participants | Gross | Care commitment | Expenses | Balance |
|---|---:|---:|---:|---:|---:|---:|
| Participation | 0.1% | 500 | 324.00 | 294.30 | 17.24 | 12.46 |
| | 0.5% | 2,500 | 1,620.00 | 1,471.50 | 66.20 | 82.30 |
| | 1% | 5,000 | 3,240.00 | 2,943.00 | 127.40 | 169.60 |
| | 2% | 10,000 | 6,480.00 | 5,886.00 | 249.80 | 344.20 |
| Sponsor RM per pass | 0.05 | 1,000 | 498.00 | 438.60 | 29.48 | 29.92 |
| | 0.10 | 1,000 | 548.00 | 488.60 | 29.48 | 29.92 |
| | 0.20 | 1,000 | 648.00 | 588.60 | 29.48 | 29.92 |
| | 0.50 | 1,000 | 948.00 | 888.60 | 29.48 | 29.92 |
| Match rate | 1% | 1,000 | 448.00 | 388.60 | 27.48 | 31.92 |
| | 3% | 1,000 | 548.00 | 488.60 | 28.48 | 30.92 |
| | 5% | 1,000 | 648.00 | 588.60 | 29.48 | 29.92 |
| | 10% | 1,000 | 898.00 | 838.60 | 31.98 | 27.42 |
| Premium rate | 0.5% | 1,000 | 499.50 | 484.65 | 28.00 | −13.15 |
| | 1% | 1,000 | 549.00 | 519.30 | 28.49 | 1.21 |
| | 2% | 1,000 | 648.00 | 588.60 | 29.48 | 29.92 |
| | 5% | 1,000 | 945.00 | 796.50 | 32.45 | 116.05 |

## Sponsor controls

Set a contract cap before the challenge opens. For a RM200 cap at RM0.20 per eligible completion, at most 1,000 completions draw funds. Beyond that the challenge may continue without sponsor credit. The simulator sizes the cap to each scenario. The proposed exposure is one 60-second challenge and optional participant sharing. Measure qualified completions, unique participants, share actions and documented care spending separately. Do not infer views, purchase intent, incremental sales or adoption outcomes from rep counts. Replay, demo, test, duplicate and unresolved attempts would be non-billable in a paid version.

## Separate administration fee

The simulator now includes a monthly shared-service expense and an optional administration payment from the sponsor. Care keeps the entire challenge deposit. The hypothetical fee is separate and paid by fee-free bank transfer. Break-even fee is the positive part of expenses plus care minus receipts excluding that fee.

At 1,000 completions, 0.5% pass uptake and RM10 service cost, the bank scenario needs an additional RM23.15 to break even. No partner has agreed to pay it.
