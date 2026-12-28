"""Paired out-of-fold form experiments, plus matching portable exports."""
from pathlib import Path
import json
import numpy as np
from sklearn.model_selection import GroupKFold

from train_care_need import (FEATURES, SEED, tree, split_calibration, fit_platt,
                                 calibrated, summary, load_data)
from export_onnx import export_and_check


def form_models(df, out):
    basic = df.assign(Breed1=np.where(df.Type == 1, 307, 266), Breed2=0, Gender=2, Color1=1,
                      Color2=0, Color3=0, MaturitySize=2, FurLength=1, Dewormed=3,
                      Health=np.where(df.Health > 1, 2, 1), Quantity=1, Fee=0, State=41326,
                      Characters=0, Words=0, VideoAmt=0)
    extra = basic.copy()
    keys = ["State", "Fee", "Gender", "Breed1"]
    extra[keys] = df[keys]
    X, B, E = [f[FEATURES].to_numpy(float) for f in (df, basic, extra)]
    y, g = df.AdoptionSpeed.to_numpy(), df.RescuerID.to_numpy()
    report, exports, predictions = {}, {}, {}
    for label, source, target in [("full", X, X), ("defaults", X, B),
                                  ("quick", B, B), ("detail", E, E)]:
        def predict(train, cal, test):
            estimator = tree(source[train], y[train], len(FEATURES))
            slope = fit_platt(estimator.predict(source[cal],num_threads=3)[:,4], y[cal]==4)
            return estimator, slope, calibrated(estimator.predict(target[test],num_threads=3), slope)
        pred = np.zeros((len(y), 5))
        for i,(dev, test) in enumerate(GroupKFold(5).split(source, y, g)):
            train, cal = split_calibration(dev, g, SEED+i)
            assert not set(g[dev]) & set(g[test])
            _, _, pred[test] = predict(train, cal, test)
        report[label] = summary(y, pred)
        if label in ("quick","detail"):
            predictions[label] = pred
            indices = np.arange(len(y))
            model, platt, expected = predict(*split_calibration(indices,g,SEED), indices)
            folder = Path(out)/label
            folder.mkdir(exist_ok=True, parents=True)
            exports[label] = export_and_check(model,platt,target.astype(np.float32),expected,folder)
    results = dict(validation=report, exports=exports)
    (Path(out)/"forms.json").write_text(json.dumps(results,indent=2,allow_nan=False)+"\n")
    return results, predictions


if __name__ == "__main__":
    import sys
    print(form_models(load_data(sys.argv[1]), sys.argv[2])[0])
