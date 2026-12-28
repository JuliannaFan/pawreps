# PawReps | One minute of movement for shelter care

A sponsor-funded workout that counts reps on your device and gives long-wait shelter pets a fair turn.

[Try the live app](https://juliannafan.github.io/pawreps/) · [Watch the walkthrough](https://youtu.be/rerzcKb37rg) · [Run the notebook](https://www.kaggle.com/code/julianna66/pawreps-care-motion-and-allocation) · [Inspect the code](https://github.com/JuliannaFan/pawreps)

## What can someone give with an empty wallet?

One minute. Pick Milo, finish five squats in a minute and answer a surprise hand cue. A sponsor covers RM1 of Milo's care in the demo. Open the receipt to see the pool shrink and the balance for that pet grow. Stop there, match RM1, RM3 or RM5, or send a friend a QR challenge. A digital pet and team challenges give people a reason to come back.

**Try it without a camera.** Run the [passing trace](https://juliannafan.github.io/pawreps/#challenge?demo=trace), then the [missed cue](https://juliannafan.github.io/pawreps/#challenge?demo=replay). Both feed accelerated synthetic joints into the same counter and verifier. For fresh inputs, try a camera set or edit age, health and photo count in [Shelter tools](https://juliannafan.github.io/pawreps/#shelter). A rescuer can score a new profile, draft an appeal in English, Malay or Chinese and export a CSV.

No login or payment is required. The pets and sponsor are fictional. All balances, purchases, matches and disbursements are simulated. State stays in this browser.

## What earns a reward?

Choose five squats, eight jumping jacks or six seated raises. MediaPipe estimates pose on the device. The browser smooths joint movement and counts complete cycles within tempo and visibility limits. During the minute, a random cue asks for the left hand, right hand or both. Lower both hands first, then hold the requested pose for two seconds within ten seconds. Video stays on the device. The app saves no video or raw joint tracks. A local clip can count reps but cannot unlock funds.

A logistic model scores ten motion features including speed, periodicity, asymmetry, jitter and cue latency. We generated 1,296 sessions and split simulated identities into 28 for training, 10 for validation and 10 for testing. Validation penalized false acceptance twice as heavily as false rejection. A pass requires a full minute, the target reps, the cue, mean visibility of at least 50% and a score of at least 0.51. Borderline scores from 0.41 to below 0.51 hold credit for review.

On 270 held-out **synthetic** sessions, ROC AUC was 0.9459. The combined checks accepted 10 of 180 simulated attacks and withheld credit on 8 of 90 genuine-class simulations, including reviews. The generator starts after pose estimation. Real-world error rates are unknown. A stand-in could answer the cue and a modified browser could invent a result.

## Which pets get a turn?

The [Kaggle notebook](https://www.kaggle.com/code/julianna66/pawreps-care-motion-and-allocation) uses 14,993 historical Adoption Prediction listings. We held out entire rescuers across five folds covering 5,595 rescuer IDs. Within each fold, 20% of the remaining groups were reserved for calibration. LightGBM predicts five waiting-time bands from listing details, text lengths and media counts. Identifiers are excluded. Our main outcome is no recorded adoption within 100 days, including censored cases.

The grouped ROC AUC rose from 0.6389 for logistic regression to 0.7325 for tabular LightGBM and 0.7469 for the calibrated full model. Platt calibration reduced ten-bin calibration error from 0.0176 to 0.0089 with a small loss in average precision. Ranked probability score improved from 0.1644 for the training prior to 0.1460. The exported ONNX model matched Python within 0.0000002 across all listings.

**A hard cutoff would miss too many pets.** At 0.50, the model missed 2,833 of 4,197 long waits. We use the score to order opportunities. A rescuer would still verify medical need and cost. The shorter demo form fills missing attributes with defaults. Its accuracy needs separate testing.

The funding experiment blends 65% predicted wait risk with 35% from exposure, time waiting and the funding gap. A linear program gives the first ringgit the most weight, caps each pet at its gap and each rescuer at 35% of spending, and reserves at least 25% for special care and 20% for each species. Infeasible balances roll over.

In one **simulated RM1,000 pool**, the proposed policy sent 62.50% of funds to historical long waits and reached 14.80% of them with at least RM1. Greedy risk ranking sent 49.99% and reached just 0.10%. An equal split gave every pet less than RM1. Funding gaps and elapsed waits were simulated. Photo count approximated exposure. The browser uses a simpler whole-ringgit reservation queue for six pets. Participant choices can change redeemed shares.

## Who pays and what reaches care?

A local gym or pet shop could prepay a capped challenge in return for sponsor acknowledgment and an aggregate report showing eligible completions, receipts and unused funds. A free participant can direct a share without giving money. Optional matches go entirely to care, along with 70% of a monthly Premium pass.

[Change the assumptions](https://juliannafan.github.io/pawreps/#simulator) for **1,000 monthly active users** with one eligible completion each. The budget tests a smaller sponsor reward than the RM1 demo.

- Sponsor at RM0.20 per completion brings RM200. A 5% match rate at RM5 adds RM250. A 2% pass rate at RM9.90 adds RM198.
- RM648 gross leaves RM588.60 committed to care and RM59.40 for operations.
- Free static hosting and on-device inference each cost the operator an assumed RM0. Allow RM5 for the domain, RM20 for one hour of review and RM4.48 for a hypothetical 1% fee on customer payments. The balance is RM29.92.
- At 2.9% plus RM1.35 per card transaction, 70 payments cost RM107.49. Keeping the same care commitment would require a RM73.09 subsidy. Production backend, disputes, fraud losses and maintenance are additional costs.

## Before real money moves

The demo limits sponsor unlocks to five per local day and checks for duplicate sessions. A paid campaign would need a different approval path.

**Verified sponsor deposit → server-issued single-use challenge → duplicate and abuse checks → manual review of exceptions → verified shelter or rescuer payout → reconciled receipts.** Only eligible live sets would count. The server would enforce account limits and the remaining budget.

No sponsor has committed and no participant trial has run. The [seven-day pilot plan](https://github.com/JuliannaFan/pawreps/blob/main/docs/PILOT_PROTOCOL.md) targets 30–100 consenting adults. Measure completion, return visits and simulated match interest. Test a fixed match prompt against a choice of amounts. Separately, compare counts and false rejections with supervised human labels across devices, movement types and lighting before using the verifier for funding.

AI tools assisted coding, illustration and narration. [Methods and credits](https://github.com/JuliannaFan/pawreps/blob/main/THIRD_PARTY_NOTICES.md) document the components used.
