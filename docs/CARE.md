# CareNeed and allocation

CareNeed estimates the distribution of waiting times **at listing**. The model helps order a queue of synthetic pets. A shelter would still need to confirm each care request and its cost.

| Evidence | Source |
|---|---|
| Full reference, sample counts and five-policy estimates | [metrics.json](../models/metrics.json) |
| All ablations, folds, calibration bins, slices and error counts | [diagnostics.json](../models/diagnostics.json) |
| Reference CPU experiment | [Kaggle run](https://www.kaggle.com/code/julianna66/pawreps-care-motion-and-allocation) and [notebook source](../notebook/pawreps_kaggle.ipynb) |
| Browser scoring and default field values | [care.ts](../web/src/care.ts) |
| Source data and usage terms | [AI Fur Good input](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data) and [competition rules](https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules) |

## What was measured

The historical [Adoption Prediction](https://www.kaggle.com/competitions/petfinder-adoption-prediction/data) training set contains 14,993 listings and 5,595 rescuer IDs. Five outer folds hold out entire rescuers. In every fold, 20% of the remaining rescuer groups are reserved for calibration. All baselines use the same fitting partition. Each row is scored once when its group is withheld. No photos, names, row-level predictions or competition CSVs ship with the repository.

AdoptionSpeed 4 means no adoption observed in the first 100 days, including censored outcomes. There are 4,197 such records. Classes 3 and 4 together approximate the 30-day tail. Planning days weight the five probabilities by **0, 4, 19, 65, 120**. The choice of 120 is a scenario assumption. This gives an estimate of total duration from listing, without conditioning on time already waited. The model cannot establish a pet's medical urgency.

### Grouped out-of-fold results

| Model | RPS ↓ | QWK ↑ | AUC ↑ | AP ↑ | Log loss ↓ | Brier ↓ | ECE ↓ |
|---|---:|---:|---:|---:|---:|---:|---:|
| Training prior | .1644 | −.0131 | .4810 | .2708 | .5935 | .2018 | .0014 |
| Logistic regression | .1576 | .1453 | .6389 | .4011 | .5709 | .1922 | .0135 |
| Logistic + fold-local rescuer count | .1627 | .1261 | .6287 | .4051 | .6073 | .2089 | .1233 |
| LightGBM | .1476 | .2363 | .7325 | .5076 | .5232 | .1736 | .0132 |
| Add text counts | .1477 | .2369 | .7337 | .5119 | .5223 | .1732 | .0151 |
| Add photo and video counts | .1462 | .2416 | .7460 | .5279 | .5144 | .1701 | .0176 |
| **Full + Platt, reference** | **.1460** | **.2530** | **.7469** | **.5266** | **.5133** | **.1698** | **.0089** |
| Full + isotonic | .1465 | .2516 | .7431 | .5174 | .5522 | .1709 | .0140 |

RPS averages squared cumulative errors across four ordinal boundaries. QWK rounds the expected class and uses quadratic disagreement weights. The remaining columns concern the 100-day tail. AP is average precision. ECE uses ten equal-width bins. Fold-specific priors differ, so a pooled prior baseline need not have an AUC of exactly .5.

In the Kaggle run, the two-parameter Platt mapping improves the full model’s ECE and log loss while giving up a small amount of AP. The first four probabilities retain their relative proportions. Isotonic calibration has worse out-of-fold log loss. The full model uses no rescuer feature. History counts fail for unseen groups. The diagnostic count uses other records of the same rescuer in the fitting fold only, with zero for an unknown rescuer. No target encodings are used.

Ordinary stratification estimates AUC .7630, about .016 higher. For 72.29% of validation rows, a rescuer also appears in the outer development set. Grouped overlap is zero. The gap measures sensitivity to the split and cannot be attributed entirely to overlap.

### What the ranking misses

The top 10% by tail risk have 63.00% precision and capture 22.52% of all long waits. The top 20% have 56.95% precision and 40.70% coverage. At a diagnostic cutoff of .50, 2,833 of the 4,197 long waits would be missed. This is one reason the site uses a ranking and funding limits.

AUC is .7550 for dogs and .7341 for cats. The oldest group, 84 months or older, has just 243 records and ECE .0553. Among the five largest states, code 41330 has the lowest AUC at .6553 over 420 records. These are descriptive diagnostics. Future collection should test new periods and shelters and account for differences in who creates a listing.

### Form assumptions and browser inference

Features include species, age, breed and color IDs, gender, size, fur length, vaccination, deworming, sterilization, health, quantity, fee, state, Unicode character and whitespace word counts, and photo and video counts. Numeric category codes impose an arbitrary order. Missing numeric fields in the training CSV are zero-filled. Raw names, pet IDs, rescuer IDs and text are excluded from the final model.

Version 2 fits two form models on the same five rescuer folds. Quick uses species, age, photo count, special care, vaccination and sterilization. Health above one maps to special care. Unknown treatment uses code 3. Detailed adds state, fee, sex and primary breed. Complete all four to activate it. Incomplete optional inputs are ignored together. Each path fits its own calibrator. Unused columns are constant or a function of species. Displayed facts use global gain, without claiming individual causal effects.

| Historical reconstruction | ROC AUC | Calibration error | Precision in highest-risk tenth |
|---|---:|---:|---:|
| Full record | .74694 | .00891 | 63.00% |
| Full model with quick defaults | .67050 | .07674 | 44.27% |
| Quick retrained | .68264 | .01630 | 46.87% |
| Detailed retrained | .73162 | .01059 | 61.13% |

[The Kaggle results](../models/forms.json) use historical fields when available. The feature selection was exploratory. The dropdown offers common breeds. Leave unlisted breeds blank to use Quick. Future work should test accuracy on prospective profiles and selection effects from incomplete forms.

CSV imports keep the original ten columns. Optional fields are state, fee, gender and breed. Use the historical state and primary breed codes, an integer fee in RM and 1, 2 or 3 for male, female or a mixed group. A zero fee is valid.

Quick ONNX is 210,409 bytes and Detailed ONNX is 209,321 bytes. Maximum absolute errors against Python across all 14,993 rows and five probabilities were less than 1.34 and 1.64 times 10⁻⁷ respectively. On 50 generated browser profiles the largest 30-day or 100-day probability difference between JavaScript and ONNX was under 1.80 times 10⁻⁷.

## Simulated funding experiment

The five-policy experiment uses the full-record reference. Predictions are out of fold. The target is RM20 plus RM2 per estimated day plus RM50 when Health exceeds 1. Prior receipts are uniformly drawn from 0–75% of that target. Elapsed wait is drawn independently from 0–99 days. The same seeded scenario is shared across policies. Photo count approximates exposure and the rescuer ID approximates a shelter. These quantities are proxies. No transactions or real financial outcomes are observed.

The risk score is 70% of the 100-day probability plus 30% of the 30-day probability. The default priority blends 65% risk with 35% of an operational score. That second score uses 40% inverse exposure, 35% elapsed wait capped at 100 days, and 25% unfunded fraction. The browser rounds the risk score to integer points. All backtest policies respect each funding gap. Random, popularity and greedy policies fill gaps to exhaustion in rank order. The proposed linear program adds the following limits.

* Reserve at least 25% of disbursed funds for special-care cases and at least 20% for each species.
* Limit any one rescuer to 35% of spending. Roll over infeasible balances.
* Give the first RM1 per listing full priority, the next RM4 half priority, and the balance 15% priority.

The in-browser queue uses whole RM reservations and greedy selection with the same priorities. The offline program optimizes continuous RM with HiGHS. The constraints apply to planned allocations. Partial redemption by users can change actual shares.

| RM1,000 simulation | Funds reaching long waits | Long waits receiving ≥ RM1 | Special-care share | Gini | Expected days per RM |
|---|---:|---:|---:|---:|---:|
| Random | 29.49% | 0.10% | 0.00% | .9993 | .4124 |
| Popularity | 25.25% | 0.07% | 0.00% | .9994 | .4229 |
| Greedy risk | 49.99% | 0.10% | 26.69% | .9997 | .4378 |
| Equal split | 27.99% | 0.00% | 3.43% | .0000 | .4113 |
| **Proposed** | **62.50%** | **14.80%** | **25.00%** | **.9338** | **.4224** |

Equal shares reach every record with less than RM1 each. Greedy risk reaches only four long-wait records in this single scenario. With RM10,000 the proposed policy reaches 74.0% of long waits with at least RM1 and directs 43.3% of funds to long waits. Coverage and concentration both matter. Expected days per RM multiply the predicted planning days by each funded fraction, summed and divided by total spending. There is no claim about additional survival or adoption. See [all experiments](../models/metrics.json) for risk weights .40, .65 and .85, and for any-positive coverage.

[Repeating the allocation with web models](../models/form_allocation.json) put 49.5% of the RM1,000 pool toward long waits with Quick and 61.6% with Detailed. Coverage at RM1 or more was 11.79% and 14.58%. The scenarios recompute predicted days and care gaps for each model.

## Reproduce

The published Kaggle run is the source of the validation metrics and funding estimates. The browser checks and compression measurements ran locally. Its notebook timer recorded **241.4 seconds** including input discovery. The CPU environment reported Python 3.13.18, NumPy 2.1.3, pandas 2.3.3, SciPy 1.16.3, scikit-learn 1.6.1, LightGBM 4.6.0, Matplotlib 3.10.0, ONNX 1.23.2 and ONNX Runtime 1.23.2. The repository includes the reference and form-specific outputs from this run.

### Local replication

Use Python 3.12 and a CPU with the separately tested local pins below. LightGBM on macOS needs an OpenMP runtime visible to the dynamic loader. From the project root, with the authorized competition CSV outside the repository, run the following.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r ml/requirements.txt
python ml/train_care_need.py /path/to/petfinder-adoption-prediction/train/train.csv --out .venv/replication
python ml/form_models.py /path/to/petfinder-adoption-prediction/train/train.csv .venv/replication
python ml/train_verification.py --out .venv/replication
python -m unittest discover -s ml -p 'test_care.py'
python ml/build_notebook.py
(cd web && npm ci)
node ml/check_browser.mjs
```

The browser check uses installed Google Chrome. Set `BROWSER_CHANNEL=chromium` if Playwright Chromium is installed instead. The generated notebook can be run independently from a clean Jupyter kernel. Attach the official competition input on Kaggle. Locally set `PAWREPS_TRAIN` to an absolute CSV path. Its 27 cells ran locally in 27.1 seconds on one Apple silicon CPU environment. The commands keep the local experiment separate. Unit and browser checks use the reference artifacts in `models/`. To deploy a new experiment, replace all six model and results files together, rerun the checks and revise accompanying claims.

### Why the local estimates differ

| Check | Reference Kaggle run | Local replication |
|---|---:|---:|
| Grouped AUC | .746935 | .745974 |
| Stratified AUC | .762964 | .762964 |
| Long waits in the five grouped test folds | 785, 922, 765, 849, 876 | 787, 916, 779, 779, 936 |

The aggregate fold counts establish a difference in group assignments. A likely source is the order of equally sized groups. The [GroupKFold implementation](https://github.com/scikit-learn/scikit-learn/blob/1.6.1/sklearn/model_selection/_split.py#L585-L606) sorts group sizes using [NumPy argsort](https://numpy.org/doc/2.1/reference/generated/numpy.argsort.html), whose default does not guarantee stable ties. There are 3,783 single-listing groups. Running the grouping calculation locally with both NumPy 1.26.4 and 2.1.3 preserved the local fold counts. This rules out a simple NumPy version switch as a sufficient fix. Platform-specific ordering remains a hypothesis. Both runs have zero grouped overlap. The different out-of-fold predictions also change the simulated funding results.

The deployment split is independent of the five diagnostic folds. The two final ONNX files matched byte for byte. The CareNeed JSON models differed only in the Platt parameters, by at most 5.56 × 10⁻¹⁷. For comparable runs, first check the fold counts in `diagnostics.json` using each fold’s sample size times its prevalence. Preserve those counts with each experiment.

## Python and notebook dependency notices

The table lists local package pins. The Kaggle versions are recorded above. All tools below are unmodified training or evaluation dependencies. They contribute no Python code or Python runtime to the deployed site. Package licenses apply to their respective projects. The CareNeed model was trained for this project using the competition input. It incorporates no third-party pretrained weights. Dataset rights stay with the providers. Recheck their terms before using the trained artifacts outside this competition.

| Package | Version | License | Project |
|---|---|---|---|
| NumPy | 1.26.4 | BSD-3-Clause | [NumPy developers](https://pypi.org/project/numpy/1.26.4/) |
| pandas | 2.3.3 | BSD-3-Clause | [pandas developers](https://pypi.org/project/pandas/2.3.3/) |
| SciPy | 1.15.3 | BSD-3-Clause | [SciPy developers](https://pypi.org/project/scipy/1.15.3/), including the [HiGHS solver](https://github.com/ERGO-Code/HiGHS/blob/master/LICENSE.txt) under MIT |
| scikit-learn | 1.7.2 | BSD-3-Clause | [scikit-learn developers](https://pypi.org/project/scikit-learn/1.7.2/) |
| LightGBM | 4.6.0 | MIT | [Microsoft and LightGBM developers](https://github.com/lightgbm-org/LightGBM/blob/main/LICENSE) |
| ONNX | 1.18.0 | Apache-2.0 | [ONNX contributors](https://github.com/onnx/onnx/blob/main/LICENSE) |
| ONNX Runtime | 1.23.2 | MIT | [Microsoft](https://pypi.org/project/onnxruntime/1.23.2/) |
| Matplotlib | 3.10.7 | Matplotlib license | [Matplotlib Development Team](https://matplotlib.org/stable/project/license.html) |
| nbformat | 5.11.1 | BSD-3-Clause | [Jupyter developers](https://pypi.org/project/nbformat/5.11.1/) |
| nbclient | 0.11.0 | BSD-3-Clause | [Jupyter developers](https://pypi.org/project/nbclient/0.11.0/) for local execution checks |
| ipykernel | 7.4.0 | BSD-3-Clause | [IPython developers](https://pypi.org/project/ipykernel/7.4.0/) for local execution checks |

Size figures above use Python’s gzip compressor at level 9. Node.js compression can differ slightly. The browser uses ONNX Runtime Web under MIT. See [third-party notices](../THIRD_PARTY_NOTICES.md) for browser package versions.
