# PawReps

[Judge dashboard](https://juliannafan.github.io/pawreps/#evidence) · [Open the live demo](https://juliannafan.github.io/pawreps/) · [Try an eight-second trace](https://juliannafan.github.io/pawreps/#challenge?demo=trace) · [Run the public Kaggle notebook](https://www.kaggle.com/code/julianna66/pawreps-care-motion-and-allocation)

[Watch the 80-second walkthrough](https://youtu.be/rerzcKb37rg) · [Project writeup](docs/WRITEUP.md) · [Storyboard and transcript](docs/DEMO_VIDEO_SCRIPT.md) · [Original art and prompts](docs/ART.md)

![PawReps, a one-minute workout for a shelter pet](docs/gallery/cover.png)

Pick a buddy. Do squats, jumping jacks or seated raises for one minute. A local pose estimator counts reps and checks a timed hand response. Passing a set unlocks one simulated ringgit from a capped sponsor pool. Guests can inspect the receipt, match it and share a QR card.

**Demo boundary** · Fictional profiles and sponsor, simulated payments, local per-browser progress. No authentication, server inference or paid API key. The historical listing model is trained on Kaggle data. Motion classification uses synthetic signals. No pilot results, sponsorship or financial transfers are claimed.

## What changed in version 2

[Judge dashboard](https://juliannafan.github.io/pawreps/#evidence) · [29-second feature update](https://juliannafan.github.io/pawreps/update.mp4) · [Mobile preview](docs/gallery/evidence-mobile.png) · [Open live rooms](https://pawreps-rooms.onrender.com/#teams) · [How rooms work](docs/ROOMS.md)

The quick and detailed forms have separate models with grouped AUCs of 0.68264 and 0.73162. With the earlier defaults, the full model reached 0.67050 on the same reduced inputs. The dashboard measures local inference and compares the checks. The simulator shows the fee needed to break even. The static site supports friend relays via links. A separate Node service supports anonymous rooms, expiring rounds and a shared simulated budget.

## Two-minute check

1. Open **Judge tour** and run the trace. The synthetic joint sequence uses the same counter and verifier as the camera path. Try a simulated match, download the card and follow **View ledger**.
2. Replay a missed cue to see a rejection. Try a fresh camera session, or select a video for local counting. Uploaded clips can never release funds. Review holds credit. Five simulated sponsor unlocks per local day are allowed.
3. Change a listing in [Shelter tools](https://juliannafan.github.io/pawreps/#shelter). Compare ONNX with the matching JavaScript export in [Model cards](https://juliannafan.github.io/pawreps/#models), then adjust the [funding scenario](https://juliannafan.github.io/pawreps/#simulator). View a [sample embed](https://juliannafan.github.io/pawreps/widget.html?pet=nori).
4. In Preferences, try the reduced-motion, contrast and large-text modes. English is primary. Key controls and fundraising templates also support Malay and Chinese. Optional study participation requires separate consent.

## Run locally

Use Node 22.20 or later with npm, and serve over HTTPS or localhost for camera access. No model download is necessary after the locked install. The postinstall script copies the pinned MediaPipe WASM files.

```sh
cd web
npm ci
npm run dev
```

Build with `npm run build`. To deploy, publish the entire `web/dist` directory as static files at one path, preserving relative assets, the two widget files and license texts. The repository uses a separate gh-pages branch with an empty .nojekyll file. Future source changes need a fresh build and deployment.

```sh
# From web/
npm test
npm run build
npm run e2e
node ../ml/check_browser.mjs
node scripts/credits.mjs
```

End-to-end tests use installed Chrome. To use managed Chromium, install it with `npx playwright install chromium` and set PW_CHANNEL and BROWSER_CHANNEL to chromium. To test a deployed site, set DEMO_URL with a trailing slash. The tests run in disposable browser contexts, never the participant’s profile.

### Release checks

The release passed 27 Vitest tests, three server tests and seven Python tests. All seven end-to-end checks passed locally and against the deployed site. They cover the receipt and simulated match, missed cue, denied camera, small-screen accessibility checks and scoring a fresh listing. These are software checks. No real participant performance is inferred.

## Reproduce the analysis

The [self-contained CPU notebook](notebook/pawreps_kaggle.ipynb) runs against the official AI Fur Good competition input. The public run is the reference. For local training use a Python 3.12 virtual environment with OpenMP available to LightGBM. Obtain the Adoption Prediction starter training CSV through your own Kaggle access. Keep it outside the repository.

```sh
# From repository root
python -m pip install -r ml/requirements.txt
python ml/train_care_need.py /path/to/petfinder-adoption-prediction/train/train.csv --out /tmp/pawreps-models
python ml/form_models.py /path/to/petfinder-adoption-prediction/train/train.csv /tmp/pawreps-models
python ml/train_verification.py --out /tmp/pawreps-models
python -m unittest discover -s ml -p 'test_care.py'
```

| Decision | Evidence | Limit |
|---|---|---|
| [CareNeed](docs/CARE.md) | 14,993 listings, 5,595 groups. Full-record five-fold grouped AUC 0.74694, RPS 0.14604, QWK 0.25299, ECE 0.00891 | Calibrated wait bands at listing. Time proxies and short-form defaults are assumptions. Equal-size groups can split differently across environments. |
| [Motion](docs/MOTION.md) | 270 held-out synthetic sessions. False acceptance 10/180, false rejection 8/90 including reviews | Real-person validation pending. Browser state can be altered and is unsuitable for real settlement. |
| [Allocation](models/metrics.json) | In a simulated RM1,000 pool, 62.5% went to historical long waits, reaching 14.8% of long waits with at least RM1 | The notebook uses constrained optimization. The demo reserves whole RM1 slots with a greedy rule for six fictional pets. Participant choices determine claims. |

Python ONNX parity was within 1.993 × 10⁻⁷ absolute error across all five probabilities. The app uses the two form-specific pairs from the public run. The 209,705-byte ONNX file is the full-record reference. Camera assets load only when needed. A precomputed score is never substituted for a newly entered listing.

## Economics and pilot

[Scenario worksheet](docs/COST_MODEL.md) · [Sponsor proposal and email](docs/SPONSOR.md) · [Pilot consent, export and analysis](docs/PILOT_PROTOCOL.md) · [Movement study](docs/MOTION.md) · [Gallery](docs/gallery)

The planning example uses RM0.20 per completion. With 1,000 completions, a 5% RM5 match rate and 2% monthly pass uptake at RM9.90, gross is RM648, care is RM588.60 and platform balance is RM29.92 under the hypothetical bank fee. On-device inference and static hosting are budgeted at RM0. The card sensitivity needs RM73.09 in subsidy. These are scenarios.

| Stage | Current status |
|---|---|
| A · foundation | Browser UI, real listing pipeline and separate motion-study export available |
| B · verification | Three counters, synthetic classifier, pass/review/reject, pool reservations, matches and QR receipts tested |
| C · tools | Local team and creator boards, digital pet, walk simulation, opt-in CSV, widget, scoring and cost model available |
| D · evidence | Reproducible public notebook and demonstration. Field validation, recruitment, sponsor commitments and live settlement remain outside this demo. |

The camera stream is local and is stopped on exit. Only derived outcomes enter local history. Get informed consent before supervised trials. The separate movement-study form offers a single local CSV export after a camera set. Never commit participant exports.

## Attribution

[Code MIT](LICENSE) · [Original documentation CC BY 4.0](docs/CC-BY-4.0.txt) · [Third-party notices](THIRD_PARTY_NOTICES.md). AI tools assisted implementation, artwork and demo narration. No scraping, competition source data, individual movement-study exports or payment credentials are included.

