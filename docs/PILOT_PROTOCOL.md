# PawReps seven-day usability pilot

**Status — pending.** No participants, results, endorsements or donations are claimed. This package provides a voluntary local recording tool, a protocol and an analysis script. A separate movement study would test detector performance.

## Before recruitment

1. Nominate an organizer, a private return channel for CSV files, a withdrawal contact, a calendar window and a deletion date. Check the host institution's requirements before enrolling volunteers. Use an adult convenience sample, aiming for 30–100 volunteers from fitness groups, friends and pet communities. Log recruitment channel totals separately from individual records.
2. Give each participant the same deployed build, release ID and entry instructions. Provide a seated option and an easy exit. Do not require camera use, payment, participation in model training, public sharing or permission to film.
3. Plan one browser profile per participant for seven consecutive local calendar days. Avoid shared profiles and private browsing. Browser resets, clock changes, device switching, repeated consent and missing exports weaken follow-up. Avoid public links to individual data.
4. Run a dry test in an isolated browser, export and inspect its CSV, then delete it. Never mix rehearsal data and participant files. Record recruitment count separately to evaluate export attrition.

## Invitation and consent copy

> We are testing a way to turn one minute of movement into simulated shelter funding. Would you like to try it on your own device for seven days? Joining is optional. Choose a comfortable movement or stop whenever you like. All money and sponsor activity are simulated.
>
> Open Pilot study to review the details and decide whether to join. Your browser will keep a random pilot ID, dates, challenge attempts, input method, exercise, counts, scores, decisions, sharing and payment-interest actions, plus any feedback you choose to give. Video stays on the device and is never included in this log. No data is submitted automatically. Other people with access to this browser profile may see the records. Do not include personal details in your comments.
>
> At the end you can inspect and give your CSV to the organizer privately. We will report group summaries and delete individual exports within 30 days of the pilot ending. You may erase the pilot log on this device whenever you wish. To withdraw an export you already sent, contact the organizer with your pilot ID before aggregation. Your normal demo ledger and downloaded files are separate. The study does not request filming or model-training permission.

Give the actual organizer's contact and deletion date with this invitation. Individual consent is recorded when the participant checks the consent box and selects **Join pilot**. Declining has no effect on guest features.

## Run sheet

| Day | Participant activity | Organizer action |
|---|---|---|
| 1 | Join via **Pilot study**. Choose a pet and try one challenge. | Record build and number invited. Avoid coaching the movement detector. |
| 2 | Return if desired. Try the seated movement or another pet. | Keep any reminders consistent across the group and disclose their timing. |
| 3–6 | Use the app freely. Optional share, simulated match, team and Premium actions. | Ask users to mark deliberate camera tests or disputed decisions on the Pilot page. |
| 7 | Optionally leave an NPS rating and comment. Review and export CSV. | Accept voluntary files through the agreed private channel. Log missing exports. |
| 8 onward | Logging is off. Export remains available until browser data is removed. | Remove withdrawn files. Aggregate once, record denominators and delete individual exports as scheduled. |

Use fresh camera input for the main challenge analysis. The organizer must label rehearsals and QA separately. A **Deliberate test** label marks an intentional test such as moving a recording in front of a camera. **I think this decision was wrong** records a self-reported complaint on a review or rejection. Neither label establishes ground truth. Never infer cheating from a low verification score.

## Data dictionary and privacy

CSV columns are a versioned local convention. `pilot_id` and `event_id` are independent random identifiers. `id` links actions to a single attempt. `consent_day`, `day` and `export_day` use the local calendar, with no clock time. For `event`, possible values are `visit`, `start`, `finish`, `share`, `match`, `premium`, `survey` and `flag`. Optional fields are `source`, `exercise`, `decision`, `reps`, `score`, `nps`, `feedback` and `label`. Free text is limited to 360 characters. Spreadsheet formula prefixes are escaped.

These exports are pseudonymous. Dates and free text can identify people. Limit access to the organizer. Do not put raw CSVs into a repository, public notebook, mailing list or slide deck. Exclude free text from automated reporting. Review comments privately and paraphrase only with permission. Browser storage persists until deleted. **Withdraw & erase** removes the pilot log. Clear downloaded or transferred files separately. The standard demo ledger is separate. Clearing site data also removes regular demo progress.

## Analysis

Run locally from the repository root with Python 3.10+ and no extra packages.

```sh
python3 ml/pilot_report.py /private/path/pawreps-pilot-*.csv
```

The script deduplicates exports by pilot and event IDs, omits participant-level details and checks the consent window. The latest submission per attempt sets the test flag. Use the latest complete export per participant where possible. Rates include both the numerator and denominator. Empty denominators produce null. The observational unit for the visit metrics is a browser ID, which need not correspond to one unique person.

| Measure | Numerator | Denominator |
|---|---|---|
| Finish rate | Unique matched finishes | Camera starts excluding deliberate tests |
| Verified completion | Passed camera attempts | Same eligible starts |
| Share / match interest | Passed attempts with at least one corresponding action | Passed camera attempts |
| Premium interest | IDs that opened the trial checkout at least once | All exported IDs |
| Day-one return | IDs with an event on the day after consent | IDs exported after that entire day elapsed |
| Disputed decision rate | Self-reported disputed attempts | Reviewed or rejected eligible attempts |
| NPS | 100 × (ratings 9–10 minus ratings 0–6) | IDs with a valid rating, latest rating per ID |

The script also reports counts by source and decision, the number of self-reported camera tests, and rep and score distributions. Uploads, traces, simulated walks and replay examples cannot improve the live camera completion rate. Interest clicks are proxies. A complaint rate is distinct from a blinded false-rejection measurement. Do not report genuine-versus-replay accuracy from this pilot. If testing match prices later, predefine assignment, exposure denominator, duration and an analysis plan before enrollment.

## Independent motion study

Collect the separate consent described in [the movement notes](MOTION.md). Use unrelated study codes, with no link to pilot IDs. Target at least 10 people, ideally 20 or more, three sets each of squats, jumping jacks and seated raises where practical. Capture observer counts, device category, broad age band, lighting and approximate distance with consent. Cover stationary poses, small partial movements, camera shake, staged nonresponse, screen replay and optional looped input. Export only derived motion features. Split by person across training and evaluation, including all that person's staged examples. Keep synthetic, human, and held-out attack results separate.

## Result template

| Build and dates | Invited | Exported IDs | Live starts | Passed | Day-one return | Share | Match | Premium | Complaints | NPS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Pending | — | — | — | — | — | — | — | — | — | — |

Report collection method, exact dates, event definitions, denominators, missing exports, device limitations, reminders, transport channel, differential dropout and uncertainty. Do not use real footage, names, quotes or brand marks without separate permission.
