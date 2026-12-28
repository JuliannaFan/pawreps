"""PawReps motion verification v1. A reproducible synthetic stress test.

Protocol for a separate real evaluation:
Recruit at least 10 consenting adults (target 20+). Assign one anonymous code per
participant across all devices, lighting, distances and sessions. Record three
60 s sets per exercise per participant, optionally recording age band and setup.
Use a human rep count. Label genuine, shake, replay, partial, proxy, still or loop
from the planned trial, never from the verifier's decision. Only opt-in derived
features and counts are exported. No images, voices, videos or identities.
Split whole person codes BEFORE scaling, training or choosing thresholds.
The generated signals below are proxies for pose-derived progress, bilateral
differences, visibility and challenge-response latency. They cannot validate
the pose estimator, live camera reliability, identity or resistance to spoofing.
Real and synthetic experiments never share training, validation or test rows.
"""
from pathlib import Path
import csv
import json

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, roc_auc_score
from sklearn.model_selection import GroupShuffleSplit
from sklearn.preprocessing import StandardScaler

SEED = 1443
TARGET = {"squat": 5, "jack": 8, "raise": 6}
ATTACKS = ("shake", "replay", "partial", "proxy", "still", "loop")
FEATURES = ["spread", "speed", "acceleration", "peakHz", "peakShare",
            "asymmetry", "visibility", "jitter", "latency", "intervalCV"]


def _signal_features(signal, asymmetry, visibility, latency, completions):
    """Same ten scalar descriptors as web/src/motionCore.ts on a 10 Hz grid."""
    speed = np.diff(signal) * 10
    acceleration = np.diff(speed) * 10
    power = abs(np.fft.rfft(signal - signal.mean())) ** 2
    hz = np.fft.rfftfreq(len(signal), 0.1)
    power[(hz < .12) | (hz > 2)] = 0
    i = power.argmax()
    dt = np.diff(completions)
    return dict(zip(FEATURES, [
        signal.std(), abs(speed).mean(), abs(acceleration).mean(), hz[i],
        power[i] / (power.sum() + 1e-9), np.mean(asymmetry), np.mean(visibility),
        np.abs(np.diff(signal, 3)).mean(), latency,
        min(1, dt.std() / dt.mean()) if len(dt) >= 2 else 1,
    ]))


def _count(signal, visible, exercise):
    """Count low -> high -> low; ignore half cycles and long tracking gaps."""
    hits = []
    ready, peak, start, last = False, False, None, -1
    smooth, deriv = 0., 0.
    for k, raw in enumerate(signal):
        t = k / 10
        if not visible[k]:
            continue
        if t - last > .45:
            ready, peak, start, smooth, deriv = False, False, None, raw, 0.
        else:
            dt = t - last
            deriv += ((raw - smooth) / dt - deriv) / (1 + 1 / (2*np.pi*dt))
            cutoff = 1.7 + .65 * abs(deriv)
            smooth += (raw - smooth) / (1 + 1 / (2*np.pi*cutoff*dt))
        last = t
        if smooth <= .2:
            if peak and start is not None and (.32 if exercise=="jack" else .5) <= t-start <= 8:
                hits.append(t)
            ready, peak, start = True, False, None
        elif ready:
            if start is None:
                start = t
            if smooth >= .8:
                peak = True
    return hits


def synthetic_verification_rows(n_people=48):
    """Generate session-level synthetic kinematic signals, with shared user effects."""
    rng = np.random.default_rng(SEED)
    rows = []
    for p in range(n_people):
        noise = rng.uniform(.008, .05)
        tempo = rng.uniform(.76, 1.25)
        vis = rng.uniform(.8, .995)
        for ex, mean_hz in [("squat", .33), ("raise", .4), ("jack", .8)]:
            for kind in ("genuine",)*3 + ATTACKS:
                genuine = kind == "genuine"
                # Some attacks happen to match the cue, some good sessions miss it.
                answered = rng.random() < {"genuine":.94, "partial":.75, "proxy":.13,
                                           "replay":.1, "loop":.08}.get(kind, .02)
                latency = rng.uniform(.35, 4.1) if answered else 10.
                if answered and not genuine and rng.random() < .25:
                    latency = rng.uniform(4, 7)
                n = round((60 - min(10., latency + 2)) * 10)
                hz = mean_hz * tempo * rng.uniform(.74, 1.22)
                wobble = .004 if kind=="loop" else rng.uniform(.05, .35)
                f = hz * np.interp(np.arange(n), np.linspace(0, n, 16),
                                   rng.normal(1, wobble, 16)).clip(.45, 1.65)
                cycles = np.cumsum(f)/10
                depth = rng.uniform(.85, 1.15)
                if kind == "partial":
                    depth = rng.uniform(.28, .83)
                if kind == "still":
                    depth = 0.
                if kind == "shake":
                    depth, noise_scale = .35, .26
                else:
                    noise_scale = noise * (.45 if kind == "loop" else 1)
                signal = np.clip(depth * np.sin(np.pi*cycles)**2 +
                                 rng.normal(0, noise_scale, n), 0, 1)
                confidence = np.clip(rng.normal(vis, .06, n), 0, 1)
                confidence[rng.random(n) < (.25 if kind=="shake" else rng.uniform(0, .07))] = 0
                asymmetry = np.abs(rng.normal(0, .35 if kind=="shake" else rng.uniform(.022,.19), n))
                hits = _count(signal, confidence>=.5, ex)
                # Analytic completed cycles, not manual annotations.
                expected = int(cycles[-1]) if depth>=.8 else 0
                rows.append(dict(person=f"sim{p:03}", exercise=ex, kind=kind,
                                 manualReps=expected, reps=len(hits), passedCue=answered,
                                 **_signal_features(signal, asymmetry, confidence, latency, hits)))
    return rows


def read_verification_csv(path):
    rows = []
    with Path(path).open(encoding="utf-8-sig", newline="") as fp:
        for i, row in enumerate(csv.DictReader(fp), 2):
            if row.get("source", "camera") != "camera":
                raise ValueError(f"Line {i}: only consented live camera trials allowed")
            if (not row["person"].strip() or row["exercise"] not in TARGET or
                    row["kind"] not in ("genuine", *ATTACKS)):
                raise ValueError(f"Check person, exercise and kind on line {i}")
            for name in FEATURES:
                row[name] = float(row[name])
                if not np.isfinite(row[name]):
                    raise ValueError(f"Nonfinite {name} on line {i}")
            for name in ("reps", "manualReps"):
                row[name] = int(row[name])
                if row[name] < 0:
                    raise ValueError(f"Negative count on line {i}")
            if row["passedCue"].lower() not in ("0", "1", "true", "false"):
                raise ValueError(f"Invalid passedCue on line {i}")
            row["passedCue"] = row["passedCue"].lower() in ("1", "true")
            row["person"] = row["person"].strip()
            rows.append(row)
    if len({r["person"] for r in rows}) < 10:
        raise ValueError("At least 10 distinct consenting people required for the real evaluation")
    return rows


def _fit_verification(rows, label):
    x = np.array([[r[k] for k in FEATURES] for r in rows])
    y = np.array([int(r["kind"]=="genuine") for r in rows])
    group = np.array([r["person"] for r in rows])
    n = len(y)
    # Retry only for missing classes. No choice based on model performance.
    for seed in range(SEED, SEED+100):
        dev, test = next(GroupShuffleSplit(1, test_size=.2, random_state=seed).split(x,y,group))
        a, b = next(GroupShuffleSplit(1, test_size=.25, random_state=seed+1).split(x[dev],y[dev],group[dev]))
        train, val = dev[a], dev[b]
        if all(len(np.unique(y[idx]))==2 for idx in (train,val,test)):
            break
    else:
        raise ValueError("Each split needs genuine and attack examples from disjoint people")
    tr, va, te = [set(group[idx]) for idx in (train,val,test)]
    assert not ((tr & va) | (tr & te) | (va & te))
    scale = StandardScaler().fit(x[train])
    classifier = LogisticRegression(C=.35, class_weight="balanced", max_iter=500,
                                    random_state=seed).fit(scale.transform(x[train]),y[train])
    prob = classifier.predict_proba(scale.transform(x))[:,1]
    raw = ((x - scale.mean_) / scale.scale_) @ classifier.coef_[0] + classifier.intercept_[0]
    parity = float(np.max(np.abs(1/(1+np.exp(-raw))-prob)))
    assert parity < 1e-10
    eligible = np.array([r["passedCue"] and r["reps"] >= TARGET[r["exercise"]] and
                         r["visibility"] >= .5 for r in rows])
    def rates(idx, threshold):
        ok = ((prob>=threshold) & eligible)[idx]
        return float(ok[y[idx]==0].mean()), float((~ok[y[idx]==1]).mean())
    def objective(t):
        far, frr = rates(val, t)
        return 2*far+frr, abs(t-.7)
    threshold = float(min(np.arange(.50, .951, .01), key=objective).round(2))
    # Reject rather than review at the highest cutoff with ≤5% score-only
    # false rejection among eligible validation participants, if possible.
    good = prob[val][eligible[val] & (y[val]==1)]
    options = [float(round(t,2)) for t in np.arange(.05, threshold-.099, .01)
               if len(good) and np.mean(good<t) <= .05]
    reject = max(options, default=.0)
    far,frr = rates(test,threshold)
    kinds = np.array([r["kind"] for r in rows])
    passed = eligible & (prob>=threshold)
    detection = {}
    for kind in ATTACKS:
        idx = test[kinds[test]==kind]
        if len(idx):
            detection[kind] = {"n":len(idx), "blocked":float((~passed[idx]).mean())}
    rep_errors = np.array([abs(r["manualReps"]-r["reps"]) for r in rows])
    visible_reps = np.array([r["visibility"] >= .5 and r["reps"] >= TARGET[r["exercise"]] for r in rows])
    ablation = {}
    for key, keep in [("Reps and visibility", visible_reps), ("Add cue", eligible),
                      ("Cue plus model", passed)]:
        ablation[key] = {"falseAccept": int(np.sum(keep[test] & (y[test]==0))),
                         "withheldGenuine": int(np.sum(~keep[test] & (y[test]==1)))}
    metrics = {
        "ablation": ablation,
        "data":label, "seed":seed, "n":n, "train_people":len(tr), "val_people":len(va),
        "test_people":len(te), "test_n":len(test), "test_genuine":int(y[test].sum()),
        "roc_auc":float(roc_auc_score(y[test],prob[test])),
        "average_precision":float(average_precision_score(y[test],prob[test])),
        "far":far, "frr":frr, "by_attack":detection,
        "rep_mae_genuine":float(rep_errors[test][y[test]==1].mean()),
        "rep_reference":"analytic synthetic cycles" if label=="synthetic" else "human counts",
        "score_parity_max_error":parity, "pass":threshold, "reject_below":reject,
        "validation_far_frr":rates(val,threshold),
    }
    model = {"version":"motion-1", "data":label, "names":FEATURES,
             "mean":scale.mean_.tolist(), "scale":scale.scale_.tolist(),
             "coef":classifier.coef_[0].tolist(), "intercept":float(classifier.intercept_[0]),
             "pass":threshold, "rejectBelow":reject,
             "testX":x[test[0]].tolist(), "testProb":float(prob[test[0]])}
    return model,metrics


def train_verification(out_dir, real_csv=None):
    out_dir = Path(out_dir)
    out_dir.mkdir(exist_ok=True, parents=True)
    model, simulated = _fit_verification(synthetic_verification_rows(), "synthetic")
    results = {"synthetic":simulated, "real":None}
    if real_csv is not None:
        real_model, results["real"] = _fit_verification(read_verification_csv(real_csv), "real")
        # Keep real artifacts private and separate until reviewed.
        for key in ("testX", "testProb"):
            del real_model[key]
        (out_dir/"verification_real_private.json").write_text(json.dumps(real_model, indent=2))
    (out_dir/"verification.json").write_text(json.dumps(model,indent=2))
    (out_dir/"verification_metrics.json").write_text(json.dumps(results,indent=2))
    return results


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=Path(__file__).resolve().parents[1]/"models")
    parser.add_argument("--real-csv", type=Path, help="Consented trial rows only. Use private --out.")
    args = parser.parse_args()
    if args.real_csv and args.out.resolve().is_relative_to(Path(__file__).resolve().parents[1]):
        parser.error("Write private experiments outside the public repository with --out")
    print(json.dumps(train_verification(args.out, args.real_csv), indent=2))
