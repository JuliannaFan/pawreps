"""Rebuild the self-contained Kaggle notebook from the reviewed Python modules."""
from pathlib import Path
from textwrap import dedent
import nbformat as nb

HERE = Path(__file__).resolve().parent
OUTPUT = HERE.parent/"notebook"/"pawreps_kaggle.ipynb"
cells = []


def md(s):
    cells.append(nb.v4.new_markdown_cell(dedent(s).strip()))


def py(s):
    cells.append(nb.v4.new_code_cell(dedent(s).strip()))


def source(name):
    return (HERE/name).read_text().split('if __name__ == "__main__":')[0].strip()


care = source("train_care_need.py")
motion = source("train_verification.py")
md("""
# PawReps · Who should a minute of movement support?

**A reproducible CPU experiment for [AI Fur Good](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data)**

A participant picks a pet, completes an accessible movement challenge and responds to a prompt. A passing attempt can release part of a capped, simulated sponsor pool. No money moves.

| Decision | Evidence in this notebook | What remains open |
|---|---|---|
| Which listings might wait longer? | Rescuer-held-out predictions on the labelled Adoption Prediction training set | Prospective validation on newer listings |
| Did the movement look plausible? | A labelled synthetic test, including missed prompts and replays | Consenting people and real-device testing |
| How should limited funding be distributed? | A simulation using out-of-fold risk, outcome labels reserved for evaluation | Verified care gaps, exposure and partner commitments |

**Reproduce** · Attach the official competition input, select CPU and Run All. Missing Python packages are installed from PyPI only if required. For a local run, install the repository's `ml/requirements.txt` and set `PAWREPS_TRAIN` to the labelled training CSV. All implementation code is included below. The notebook reads no live listings and exports no competition rows, names or IDs.
""")

py("""
import os, sys, importlib.util, importlib.metadata, subprocess, time
from pathlib import Path
started = time.perf_counter()
packages = {'numpy':'numpy', 'pandas':'pandas', 'scipy':'scipy', 'sklearn':'scikit-learn',
            'lightgbm':'lightgbm==4.6.0', 'matplotlib':'matplotlib',
            'onnx':'onnx==1.18.0', 'onnxruntime':'onnxruntime==1.23.2'}
missing = [spec for name, spec in packages.items() if importlib.util.find_spec(name) is None]
if missing:
    subprocess.check_call([sys.executable, '-m', 'pip', 'install', '--quiet', *missing])
for spec in packages.values():
    pkg = spec.split('==')[0]
    print(pkg, importlib.metadata.version(pkg))
print('Python', sys.version.split()[0])
from IPython.display import display
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
plt.rcParams.update({'axes.spines.right':False, 'axes.spines.top':False,
                     'axes.titlelocation':'left', 'axes.titleweight':'bold', 'font.size':10,
                     'figure.dpi':110, 'figure.facecolor':'white', 'axes.edgecolor':'#869995'})
GREEN, INK, GOLD = '#087c65', '#163839', '#cc6b30'
out = Path('models')
out.mkdir(exist_ok=True)
""")

md("""
## 1 · Historical listings and an uncertain tail

The [Adoption Prediction data](https://www.kaggle.com/competitions/petfinder-adoption-prediction/data) use five ordered bins. For this planning exercise, speed 3 or 4 is the proxy for waiting over 30 days. Speed 4 means no adoption observed in the first 100 days. It also includes censored outcomes, so this cannot identify the actual eventual adoption time. The representative days **0, 4, 19, 65, 120** are assumptions. The last value especially can change estimates.

Names and pet IDs never enter the design matrix. Rescuer ID defines groups and supports one diagnostic experiment. Description length and whitespace word count require no learned vocabulary. We use counts of photos and videos, with no photo pixels. Numeric category IDs simplify portable scoring but impose an arbitrary order, especially for breeds and locations.
""")
py(care[:care.index("def summary")])
py("""
def find_training_data():
    if 'PAWREPS_TRAIN' in os.environ:
        return load_data(Path(os.environ['PAWREPS_TRAIN']))
    for path in sorted(Path('/kaggle/input').rglob('train.csv')):
        names = pd.read_csv(path, nrows=0).columns
        if {'AdoptionSpeed','RescuerID','Description'}.issubset(names):
            candidate = load_data(path)
            if len(candidate)==14993:
                return candidate
    raise FileNotFoundError('Attach petfinder-ai-fur-good with petfinder-adoption-prediction/train/train.csv')

df = find_training_data()
print(f"{len(df):,} labelled listings from {df.RescuerID.nunique():,} rescuers")
print(f"{df.RescuerID.value_counts().iloc[0]:,} listings from the largest group")
eda = (df.groupby('AdoptionSpeed').agg(listings=('Type','size'), medianAgeMonths=('Age','median'),
        medianPhotos=('PhotoAmt','median'), multiPet=('Quantity',lambda s:(s>1).mean())))
eda['fraction'] = eda.listings / len(df)
display(eda.round(4))
""")

md("""
## 2 · Can CareNeed generalize to unseen rescuers?

The primary estimate pools all outer test predictions from **five GroupKFold splits**. We also run ordinary shuffled stratification. The difference measures sensitivity to the splitting scheme. Rescuer overlap is one possible contributor. Within each training fold, a separate 20% of rescuer groups calibrate the model. All learner comparisons use the same fitting partition. Standardization and the optional history count are fit on that partition only. Unknown rescuers have zero other listings.

The main ordinal loss is the mean squared error of four cumulative probabilities, or normalized **RPS**. For **QWK** the point prediction rounds the expected class. The binary metrics target speed 4. ECE uses ten equally spaced probability bins, and AP denotes average precision. The queue checks use the highest tail probabilities before fairness constraints.

The deployment rule chooses **Platt calibration** for a smooth mapping with two parameters. Compare it with raw and isotonic predictions, including losses where calibration hurts. Conditional proportions of the first four classes are preserved. All calibration choices use training-side data only.
""")
py(care[care.index("def summary"):care.index("def diagnostics")])
py("""
grouped, probs = evaluate(df)
ordinary, _ = evaluate(df, grouped=False)
primary = pd.DataFrame(grouped['ladder']).T
comparison = pd.DataFrame(ordinary['ladder']).T
display(primary[['RPS','QWK','AUC','AP','logLoss','Brier','ECE','precision10','coverage10','precision20','coverage20']].round(5))
split_results = pd.concat({'grouped': primary.loc[DEPLOY], 'stratified': comparison.loc[DEPLOY]},axis=1)
split_results['stratified minus grouped'] = split_results.stratified - split_results.grouped
display(split_results.loc[['AUC','RPS','logLoss','Brier','QWK','ECE']].round(5))
folds = pd.concat([pd.DataFrame(report['folds']).assign(split=name)
                   for name,report in [('grouped',grouped),('stratified',ordinary)]])
display(folds[['split','fold','train','calibration','n','overlap','RPS','AUC','ECE']].round(5))
""")

md("""
### Where can it go wrong?

The confusion matrix uses true classes as rows. The diagnostic 0.50 tail cutoff reveals missed long waits and false alarms. It is **not a funding cutoff**. Compare the sample sizes of each slice before reading differences in calibration.
""")
py(care[care.index("def diagnostics"):care.index("def fit_final")])
py("""
diagnostic = diagnostics(df, probs)
display(pd.DataFrame(diagnostic['slices']).T[['n','prevalence','AUC','AP','RPS','ECE','Brier']].round(4))
display(pd.DataFrame(diagnostic['errors']).T.round(3))
rel = pd.DataFrame(diagnostic['reliability'])
fig, ax = plt.subplots(1,2,figsize=(10,4),layout='constrained')
ax[0].plot([0,1],[0,1],'--',color='#9daaaa')
ax[0].scatter(rel.predicted,rel.observed,s=20+rel.n/22,color=GREEN)
ax[0].set(xlabel='Predicted tail probability', ylabel='Observed fraction', xlim=(0,1),ylim=(0,1))
ax[0].set_title('Calibration by bin · size reflects count')
cm = np.asarray(diagnostic['confusion'])
ax[1].imshow(cm, cmap='YlGnBu')
for (i,j),count in np.ndenumerate(cm):
    ax[1].text(j,i,str(count),ha='center',va='center',color='white' if count>cm.max()*.55 else INK)
ax[1].set(xlabel='Predicted class',ylabel='Observed class', xticks=range(5),yticks=range(5))
ax[1].set_title('Rounded expected class')
plt.show()
print('False negatives at 0.50 as a share of all long waits',
      round(diagnostic['errors']['falseNegative']['n'] / (df.AdoptionSpeed==4).sum(),4))
""")

md("""
### Export the full-record reference

Refit the identical tree specification on a fresh split of the full data, reserving rescuer groups for calibration. This is the full-record benchmark. The next experiment exports both browser models. All scientific results above are out of fold. The browser and ONNX graph traverse the same trees. Because every feature is an integer, flooring the split thresholds preserves decisions. ONNX uses standard tensor operators, including the calibrated tail. The parity check compares **all five probabilities on every row** with Python at absolute tolerance 1e−5.
""")
py(care[care.index("def fit_final"):care.index("def write_metrics")])
py(source("export_onnx.py"))
py("""
booster, platt, split = fit_final(df)
X = df[FEATURES].to_numpy(dtype=np.float32)
parity = export_and_check(booster, platt, X, calibrated(booster.predict(X,num_threads=3), platt), out)
print('Final partition sizes', split)
print('Python vs ONNX', parity)
gain = pd.Series(booster.feature_importance(importance_type='gain'),index=FEATURES)
display((gain/gain.sum()).sort_values(ascending=False).head(10).round(4).rename('Share of split gain').to_frame())
""")
md("""
Global gain is a model-wide ranking. It cannot establish causation for one pet. Short shelter forms must assume defaults for missing fields. The metrics on complete historical rows may overstate accuracy on those forms.

### Can the form reproduce the benchmark?

Compare four paths on the same rescuer splits. Full uses the complete record. Defaults applies the original model to reduced input. Quick retrains with only species, age, photo count, special care, sterilization and vaccination. Detail adds state, adoption fee, sex and primary breed. Unused columns are constant or deterministic, with no learned imputation. Both new paths fit separate calibrators. The historical reconstruction assumes the displayed fields are available, including known treatment codes where recorded. This comparison informed feature selection and needs independent prospective testing.
""")
py('def form_models' + source('form_models.py').split('def form_models',1)[1])
py("""
forms, form_predictions = form_models(df,out)
display(pd.DataFrame(forms['validation']).T[['AUC','AP','ECE','Brier','precision10','RPS']].round(5))
display(pd.DataFrame(forms['exports']).T)
assert abs(forms['validation']['full']['AUC'] - grouped['ladder'][DEPLOY]['AUC']) < 1e-6
""")
md("""
## 3 · Movement verification under synthetic stress

**No human validation is claimed.** We generate variations of progress, asymmetry, visibility and timing, then hold out entire simulated person codes. The classifier sees ten numerical summaries. They cover range, velocity, acceleration, dominant frequency, spectral concentration, left-right difference, visibility, jitter, cue latency and interval variability. Every candidate must also pass the cue, rep and visibility checks. The chosen threshold minimizes twice the false acceptance rate plus the false rejection rate on validation. Reviews release no money and count as refusals for this evaluation.

The following module includes the collection protocol, three exercises, six attack types and split logic. The optional private training path remains disabled in the public notebook. Never attach participant-level observations to this public run.
""")
py("%%writefile train_verification.py\n"+motion)
py("""
from train_verification import train_verification
motion = train_verification(out, real_csv=None)
synthetic = motion['synthetic']
print('Synthetic test only')
display(pd.Series({k:v for k,v in synthetic.items() if k not in ('by_attack','ablation')}).to_frame('Result'))
display(pd.DataFrame(synthetic['by_attack']).T.rename(columns={'blocked':'fraction blocked'}))
display(pd.DataFrame(synthetic['ablation']).T)
print('Model-only incremental blocks on this split', synthetic['ablation']['Add cue']['falseAccept'] - synthetic['ablation']['Cue plus model']['falseAccept'])
print('Consenting human test set', 'pending' if motion['real'] is None else 'separate analysis')
""")
md("""
The random cue accounts for most of the reduction in false acceptance here. The incremental classifier contribution is small. Analytic cycles provide the rep reference. The simulated attacks share assumptions with the verifier. These numbers cannot establish camera accuracy, prove identity, or exclude a replay on a real screen. An independent evaluation should hold out entire consenting people, count reps manually, cover different devices and mobility levels and document false rejection complaints.

## 4 · What does a fixed pool buy?

The backtest combines **real out-of-fold predictions** with **simulated budgets, prior receipts and elapsed wait**. None of these cash flows occurred. Photo count is an imperfect exposure proxy. Health code above 1 is a proxy for special needs, while rescuer groups stand in for shelters. Every policy obeys the care-gap cap. The proposed linear program adds a 25% special-needs floor, at least 20% for each species and at most 35% per rescuer. Infeasible balances roll forward.

The risk term gives 70% weight to the 100-day tail and 30% to the 30-day tail. At the default weight of 0.65, the balance rewards fewer photos, longer simulated waiting and larger unfunded fractions. Marginal utility declines after RM1 and RM5 per pet. SciPy's HiGHS solver allocates continuous RM. The live demo ranks a much smaller queue with discrete sponsor amounts.

We measure both **any positive allocation** and **at least RM1**. Equal splitting can give everyone a tiny fraction. Care-days per RM is the funded fraction of each assumed target times its predicted planning days, divided by total spending. A single seeded scenario cannot establish causal effects or real shelter outcomes.
""")
py(source("allocation_backtest.py"))
py(care[care.index("def write_metrics"):care.index("def run(")])
py("""
alloc = backtest(df, probs)
info, details = write_metrics(df, out, grouped, ordinary, diagnostic, split, parity, alloc)
# Guardrails and diminishing returns are identical across these three comparisons.
# Each profile model also supplies the planning-days proxy in that scenario.
paired = {}
for label, forecast in form_predictions.items():
    paired[label] = [r for r in backtest(df,forecast) if r['weight']==.65 and r['policy']=='proposed']
paired['full'] = [r for r in alloc if r['weight']==.65 and r['policy']=='proposed']
(out/'form_allocation.json').write_text(json.dumps(paired,indent=2,allow_nan=False))
display(pd.DataFrame([dict(profile=k, **v) for k,rows in paired.items() for v in rows])[['profile','pool','longShare','longCoverageRM1','specialShare','maxRescuerShare']].round(4))
table = pd.DataFrame(alloc)
display(table[['policy','pool','weight','spend','rollover','longShare','longCoverage','longCoverageRM1',
               'specialShare','dogShare','maxRescuerShare','gini','careDaysPerRM']].round(4))
fig, axes = plt.subplots(1,2,figsize=(10,3.5),sharey=True,layout='constrained')
for ax,pool in zip(axes,[1000,10000]):
    subset = table[(table.pool==pool)&(table.weight==.65)]
    pos = np.arange(len(subset))
    ax.barh(pos+.18,subset.longShare*100,.34,color=GREEN,label='Share of funds')
    ax.barh(pos-.18,subset.longCoverageRM1*100,.34,color=GOLD,label='Coverage with at least RM1')
    ax.set(yticks=pos,yticklabels=subset.policy,xlim=(0,105),xlabel='Percent')
    ax.set_title(f'Long waits · simulated RM{pool:,}')
axes[0].invert_yaxis()
axes[1].legend(loc='lower right',frameon=False,fontsize=8)
plt.show()
""")
md("""
## 5 · A monthly scenario for 1,000 participants

These are **assumptions**, with no processor quote or observed conversion. A participant completes one sponsor-backed challenge. Sponsors transfer funds in advance at zero assumed fee. Each match is RM5 and each pass costs RM9.90. Care receives all sponsor and match receipts plus 70% of subscriptions. The platform funds processing, manual review, domain and hosting from its remaining share. The browser runs inference. A negative margin would require additional subsidy to honor the care amount.

The reach scenario assumes an audience of 500,000. Each sensitivity varies one input at a time. No engagement or fundraising forecast is implied.
""")
py("""
def scenario(participation=.2, unlock=.20, match=5, premium=2, card=False, hosting=0):
    people = round(500000 * participation / 100)
    matches, passes = people * match / 100, people * premium / 100
    sponsor, gifts, subs = people*unlock, matches*5, passes*9.9
    fees = ((gifts+subs)*.029 + 1.35*(matches+passes)) if card else (gifts+subs)*.01
    review, domain, inference = 20*people/1000, 5, 0
    gross, care = sponsor+gifts+subs, sponsor+gifts+.70*subs
    net = gross-fees-review-domain-hosting-inference
    return dict(people=people, sponsor=sponsor, match=gifts, subscriptions=subs, gross=gross,
                care=care, fees=fees, review=review, domain=domain, hosting=hosting, inference=inference,
                afterCosts=net, margin=net-care, marginPct=100*(net-care)/gross)
economics = {'Bank base':scenario(),'Card base':scenario(card=True)}
for name, options in {'participation':[.1,.5,1,2], 'unlock':[.05,.10,.20,.50],
                      'match':[1,3,5,10], 'premium':[.5,1,2,5]}.items():
    for option in options:
        economics[f'{name} {option}'] = scenario(**{name:option})
display(pd.DataFrame(economics).T.round(2))
assert np.isclose(scenario()['gross'],648) and np.isclose(scenario()['care'],588.60)
""")
md("""
### What would a sponsor need to cover if pass uptake falls?

Keep the care share fixed. Assume a separate sponsor administration payment by fee-free bank transfer and RM10 for a shared service. This is a break-even calculation, with no evidence of willingness to pay.
""")
py("""
stress = []
for card in (False,True):
    for rate in (0,0.5,1,2):
        b = scenario(premium=rate,card=card,hosting=10)
        stress.append(dict(card=card,premiumPct=rate,care=b['care'],balance=b['margin'],
                           extraSponsorFee=max(0,-b['margin'])))
display(pd.DataFrame(stress).round(2))
""")
md("""
## 6 · Pilot, limits and release checks

The proposed seven-day pilot invites 30–100 adults to opt in on their own browsers. Export only agreed aggregate features and events. Exclude judge traces, uploaded files and self-reported test attempts from live completion outcomes. Deduplicate exports before combining them. A browser ID can represent multiple people or one person across multiple browsers. Record consent and observation dates and report denominators with every rate.

Pilot recruitment, independent validation and sponsor commitments are pending. All sponsor balances and payments are simulated. Match and subscription clicks would measure interest, with no payment. A production service would require signed server events, fraud review, independent shelter verification, accounting and an appeal process.
""")
py("""
pending = ['Eligible camera starts', 'Finished per start', 'Passed per start',
           'Day-one return per observable ID', 'Share actions per pass', 'Match actions per pass',
           'Pass interest per ID', 'Complaints per review or reject', 'NPS']
display(pd.DataFrame({'Measure':pending, 'Numerator':None,'Denominator':None,'Status':'pending'}))
print(f'Elapsed wall time {time.perf_counter()-started:.1f} seconds')
for name in ['care.onnx','care.json','metrics.json','diagnostics.json','verification.json','verification_metrics.json']:
    print(name, (out/name).stat().st_size, 'bytes')
""")
md("""
**Reproduction notes** · CareNeed and allocation use seed 739. The motion seed is printed with its held-out metrics. Keep the exported model pair and aggregate results together when updating the site. Confirm browser parity with `node ml/check_browser.mjs`. Keep the competition CSV outside the public repository. Training data remain subject to the [competition terms](https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules). Original code uses MIT and text uses CC BY 4.0.
""")

for i, cell in enumerate(cells):
    cell.id = f"pawreps-{i+1:02d}"
book = nb.v4.new_notebook(cells=cells, metadata={
    "kernelspec":{"name":"python3","language":"python","display_name":"Python 3"},
    "language_info":{"name":"python"}
})
nb.validate(book)
OUTPUT.parent.mkdir(exist_ok=True, parents=True)
nb.write(book, OUTPUT)
print(f"Wrote {len(cells)} cells to {OUTPUT.name}")
