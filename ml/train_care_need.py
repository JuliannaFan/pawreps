"""CareNeed. All row-level inputs and out-of-fold predictions stay in memory."""
import argparse
import json
from pathlib import Path

import lightgbm as lgb
import numpy as np
import pandas as pd
from scipy.special import expit, logit
from sklearn import metrics as skm
from sklearn.isotonic import IsotonicRegression
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GroupKFold, GroupShuffleSplit, StratifiedKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

SEED = 739
TAB = ("Type Age Breed1 Breed2 Gender Color1 Color2 Color3 MaturitySize FurLength "
       "Vaccinated Dewormed Sterilized Health Quantity Fee State").split()
TEXT = ["Characters", "Words"]
MEDIA = ["PhotoAmt", "VideoAmt"]
FEATURES = TAB + TEXT + MEDIA
DAYS = np.array([0., 4., 19., 65., 120.])  # Last bucket is censored, 120 is a planning assumption.
FULL = "LightGBM + text + media"
DEPLOY = FULL + " + Platt"


def load_data(csv):
    df = pd.read_csv(csv, low_memory=False)
    required = TAB + MEDIA + ["Description", "AdoptionSpeed", "RescuerID"]
    if set(required) - set(df.columns):
        raise ValueError("Mount Adoption Prediction's labelled train.csv, not Pawpularity.")
    if df.RescuerID.isna().any() or set(df.AdoptionSpeed) != set(range(5)):
        raise ValueError("Expected nonmissing rescuer groups and all five AdoptionSpeed labels")
    # No corpus-level vocabulary. The browser counts Unicode scalar values and whitespace words.
    text = df.Description.fillna("").astype(str)
    df["Characters"] = text.str.len()
    df["Words"] = text.str.split().str.len()
    numeric = df[FEATURES].apply(pd.to_numeric, errors="raise").fillna(0)
    if not np.isfinite(numeric).all().all() or not np.equal(numeric, np.floor(numeric)).all().all():
        raise ValueError("Integer-valued, finite features required by the portable tree exporter")
    df[FEATURES] = numeric.astype(np.int64)
    return df[FEATURES + ["RescuerID", "AdoptionSpeed"]].reset_index(drop=True)


def summary(y, probs):
    y = np.asarray(y)
    cumulative = np.cumsum(probs, axis=1)[:, :-1]
    obs = y[:, None] <= np.arange(4)
    long = (y == 4).astype(int)
    p = probs[:, 4]
    ece = 0.
    bucket = np.minimum(np.floor(p * 10), 9)
    for b in np.unique(bucket):
        m = bucket == b
        ece += m.mean() * abs(p[m].mean() - long[m].mean())
    pred = np.rint(probs @ np.arange(5)).astype(int)
    valid = len(np.unique(long)) == 2
    out = dict(n=len(y), prevalence=long.mean(),
               QWK=skm.cohen_kappa_score(y, pred, labels=range(5), weights="quadratic"),
               RPS=np.mean((cumulative - obs) ** 2),
               AUC=skm.roc_auc_score(long, p) if valid else None,
               AP=skm.average_precision_score(long, p) if valid else None,
               logLoss=skm.log_loss(long, p, labels=[0, 1]),
               ECE=ece, Brier=np.mean((long-p)**2))
    for pct in (10, 20):
        k = int(np.ceil(len(y) * pct / 100))
        # This queue diagnostic ranks by P(>100), before operational constraints.
        hits = long[np.argsort(-p, kind="stable")[:k]].sum()
        out[f"precision{pct}"] = hits / k
        out[f"coverage{pct}"] = hits / max(long.sum(), 1)
    return {k: float(v) if isinstance(v, np.floating) else v for k, v in out.items()}


def tree(X, y, cols):
    # Native API removes any sklearn feature-name ambiguity.
    opts = dict(objective="multiclass", num_class=5, num_leaves=12, max_depth=5,
                learning_rate=.075, min_data_in_leaf=35, lambda_l2=2., max_bin=255,
                force_col_wise=True, deterministic=True, verbosity=-1, seed=SEED, num_threads=3)
    return lgb.train(opts, lgb.Dataset(X[:, :cols], label=y, feature_name=FEATURES[:cols]),
                     num_boost_round=56)


def binary_logit(p):
    return logit(np.clip(p, 1e-10, 1-1e-10))


def fit_platt(p, target):
    lr = LogisticRegression(C=1e4, max_iter=1000).fit(binary_logit(p)[:, None], target)
    return [float(lr.coef_[0, 0]), float(lr.intercept_[0])]


def reconcile(probs, new_tail):
    first = probs[:, :4]
    return np.column_stack([first / first.sum(axis=1, keepdims=True) * (1-new_tail[:, None]), new_tail])


def calibrated(probs, platt):
    slope, bias = platt
    return reconcile(probs, expit(slope * binary_logit(probs[:, 4]) + bias))


def split_calibration(train, groups, seed):
    a, b = next(GroupShuffleSplit(n_splits=1, test_size=.20, random_state=seed)
                .split(train, groups=groups[train]))
    assert not set(groups[train[a]]) & set(groups[train[b]])
    return train[a], train[b]


def evaluate(df, grouped=True):
    """Outer validation labels are never used to train or calibrate that fold."""
    X, y, groups = df[FEATURES].to_numpy(float), df.AdoptionSpeed.to_numpy(), df.RescuerID.to_numpy()
    cv = (GroupKFold(5) if grouped else StratifiedKFold(5, shuffle=True, random_state=SEED))
    oof, folds = {}, []
    for i, (tr, te) in enumerate(cv.split(X, y, groups if grouped else None)):
        train, cal = split_calibration(tr, groups, SEED+i)
        seen = np.isin(groups[te], groups[tr])
        if grouped:
            assert not seen.any()
        table = {}
        table["Prior"] = np.tile(np.bincount(y[train], minlength=5) / len(train), (len(te), 1))
        # Count only other listings of a rescuer in the fitting partition. The web model
        # uses no rescuer input. Keep this experiment separate as a leakage diagnostic.
        counts = df.iloc[train].RescuerID.value_counts()
        Xtab = X[:, :len(TAB)]
        history = df.RescuerID.map(counts).fillna(0).to_numpy(copy=True)
        history[train] -= 1
        for name, matrix in [("LR", Xtab),
                             ("LR + fold-local history", np.column_stack([Xtab, np.log1p(history)]))]:
            lr = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1500))
            lr.fit(matrix[train], y[train])
            table[name] = lr.predict_proba(matrix[te])
        for name, cols in [("LightGBM", len(TAB)), ("LightGBM + text", len(TAB+TEXT)),
                           (FULL, len(FEATURES))]:
            model = tree(X[train], y[train], cols)
            table[name] = model.predict(X[te, :cols], num_threads=3)
        raw = model.predict(X[cal], num_threads=3)[:, 4]
        target = (y[cal] == 4).astype(int)
        platt = fit_platt(raw, target)
        iso = IsotonicRegression(out_of_bounds="clip").fit(raw, target)
        table[DEPLOY] = calibrated(table[FULL], platt)
        table[FULL+" + isotonic"] = reconcile(table[FULL], iso.predict(table[FULL][:, 4]))
        for name, pred in table.items():
            oof.setdefault(name, np.zeros((len(y), 5)))[te] = pred
        folds.append(dict(fold=i+1, train=len(train), calibration=len(cal), overlap=float(seen.mean()),
                          **summary(y[te], table[DEPLOY])))
        print("Grouped" if grouped else "Stratified", i+1, "RPS", round(folds[-1]["RPS"], 5))
    assert all(np.allclose(probs.sum(1), 1) for probs in oof.values())
    return dict(ladder={k: summary(y, p) for k, p in oof.items()}, folds=folds), oof[DEPLOY]


def diagnostics(df, probs):
    y, p = df.AdoptionSpeed.to_numpy(), probs[:, 4]
    masks = {"Dog": df.Type == 1, "Cat": df.Type == 2, "Under 12 months": df.Age < 12,
             "12–83 months": (df.Age >= 12) & (df.Age < 84), "84+ months": df.Age >= 84}
    masks.update({f"State {v}": df.State == v for v in df.State.value_counts().head(5).index})
    slices = {name: summary(y[m], probs[m]) for name, m in masks.items() if m.sum() > 1}
    bins = []
    for i in range(10):
        mask = np.minimum((p*10).astype(int), 9) == i
        if mask.any():
            bins.append(dict(bin=i, n=int(mask.sum()), predicted=p[mask].mean(), observed=(y[mask]==4).mean()))
    # Threshold 0.5 only for diagnosis. No listing is denied funding at this threshold.
    cm = skm.confusion_matrix(y, np.rint(probs @ np.arange(5)), labels=range(5)).tolist()
    errors = {}
    for name, mask in {"falsePositive": (p >= .5) & (y < 4), "falseNegative": (p < .5) & (y == 4),
                       "all": np.ones(len(y), bool)}.items():
        errors[name] = dict(n=int(mask.sum()), meanAge=float(df.Age[mask].mean()),
                            meanPhotos=float(df.PhotoAmt[mask].mean()), catRate=float((df.Type[mask]==2).mean()))
    return dict(slices=slices, reliability=bins, confusion=cm, errors=errors)


def fit_final(df):
    X, y = df[FEATURES].to_numpy(float), df.AdoptionSpeed.to_numpy()
    tr, ca = split_calibration(np.arange(len(df)), df.RescuerID.to_numpy(), SEED)
    model = tree(X[tr], y[tr], len(FEATURES))
    platt = fit_platt(model.predict(X[ca], num_threads=3)[:, 4], y[ca] == 4)
    return model, platt, {"train":len(tr), "calibration":len(ca)}


def write_metrics(df, out, grouped, ordinary, diagnostics_dict, split, parity, alloc):
    info = dict(synthetic=False, n=len(df), groups=int(df.RescuerID.nunique()), model=DEPLOY,
                grouped=grouped["ladder"][DEPLOY], stratified=ordinary["ladder"][DEPLOY],
                parity=parity, allocation=alloc, seed=SEED)
    details = dict(grouped=grouped, stratified=ordinary, finalSplit=split, **diagnostics_dict)
    for name, data in [("metrics", info), ("diagnostics", details)]:
        (out/f"{name}.json").write_text(json.dumps(data, indent=2, allow_nan=False)+"\n")
    return info, details


def run(csv, out):
    from allocation_backtest import backtest
    from export_onnx import export_and_check
    df = load_data(csv)
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    grouped, probs = evaluate(df)
    ordinary, _ = evaluate(df, grouped=False)
    diagnostics_dict = diagnostics(df, probs)
    booster, platt, split = fit_final(df)
    X = df[FEATURES].to_numpy(dtype=np.float32)
    parity = export_and_check(booster, platt, X, calibrated(booster.predict(X, num_threads=3), platt), out)
    alloc = backtest(df, probs)
    info, details = write_metrics(df, out, grouped, ordinary, diagnostics_dict, split, parity, alloc)
    print(json.dumps({k:v for k,v in info.items() if k!="allocation"},indent=2))
    return info, details


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path)
    parser.add_argument("--out", type=Path, default=Path("models"))
    args = parser.parse_args()
    run(args.csv, args.out)
