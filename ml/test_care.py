"""Offline checks that do not require access to competition inputs."""
import json
from pathlib import Path
import unittest

import numpy as np
import onnxruntime as ort

from allocation_backtest import equal, optimize, ranked
from train_care_need import SEED, FEATURES, calibrated, split_calibration, summary

MODELS = Path(__file__).resolve().parents[1] / "models"


class ModelTests(unittest.TestCase):
    def test_group_holdout(self):
        groups = np.repeat(np.arange(60), 3)
        a, b = split_calibration(np.arange(len(groups)), groups, SEED)
        self.assertEqual(len(set(groups[a]) & set(groups[b])), 0)
        self.assertEqual(len(a)+len(b), len(groups))
        self.assertFalse({"RescuerID","PetID","AdoptionSpeed","Name"} & set(FEATURES))

    def test_perfect_rps(self):
        labels = np.arange(5)
        perfect = summary(labels, np.eye(5))
        self.assertEqual(perfect["RPS"], 0)
        self.assertEqual(perfect["QWK"], 1)
        self.assertEqual(perfect["AUC"], 1)

    def test_recalibration(self):
        p = np.array([[.1, .2, .1, .3, .3], [.1, .1, .1, .4, .3]])
        np.testing.assert_allclose(calibrated(p, (1.,0.)), p)
        q = calibrated(p, (.8,.2))
        np.testing.assert_allclose(q.sum(axis=1), 1.)
        np.testing.assert_allclose(q[:,1]/q[:,0], p[:,1]/p[:,0])

    def test_portable_model(self):
        model = json.loads((MODELS/"care.json").read_text())
        self.assertEqual(model["features"], FEATURES)
        rng = np.random.default_rng(SEED)
        X = rng.integers(0,150,(48,len(FEATURES))).astype(np.float32)
        X[0] = 0
        logits = np.zeros((len(X),5))
        for row, features in zip(logits,X):
            for i, root in enumerate(model["roots"]):
                node = model["nodes"][root]
                while node[2] != node[3]:
                    node = model["nodes"][node[2] if features[node[0]] <= node[1] else node[3]]
                row[i%5] += node[4]
        exp = np.exp(logits)
        expected = calibrated(exp/exp.sum(axis=1,keepdims=True),model["platt"])
        session = ort.InferenceSession(str(MODELS/"care.onnx"), providers=["CPUExecutionProvider"])
        pred = session.run(None,{"X":X})[0]
        np.testing.assert_allclose(pred,expected,atol=1e-5,rtol=0.)
        self.assertLess((MODELS/"care.onnx").stat().st_size,3_000_000)


class AllocationTests(unittest.TestCase):
    def setUp(self):
        self.cap = np.array([3., 5., 8., 12., 30., 10.])
        self.score = np.array([.7, .6, .3, .8, .4, .9])
        self.special = np.array([0,0,1,0,0,1],bool)
        self.dog = np.array([1,1,0,0,0,1],bool)
        self.shelter = np.array([0,1,2,0,1,2])

    def test_constraints(self):
        x = optimize(self.score,self.cap,self.special,self.dog,self.shelter,20.)
        self.assertAlmostEqual(x.sum(),20.)
        self.assertTrue(np.all(x <= self.cap))
        self.assertGreaterEqual(x[self.special].sum(),5.-1e-8)
        self.assertGreaterEqual(min(x[self.dog].sum(),x[~self.dog].sum()),4.-1e-8)
        self.assertLessEqual(np.bincount(self.shelter,weights=x).max(),7.+1e-8)

    def test_rollover(self):
        for special, dog, shelter in [(self.special,self.dog,self.shelter*0),
                                      (self.special & False,self.dog,self.shelter),
                                      (self.special,self.dog | True,self.shelter)]:
            x = optimize(self.score,self.cap,special,dog,shelter,20.)
            self.assertAlmostEqual(x.sum(),0.)

    def test_cap(self):
        np.testing.assert_allclose(equal(self.cap,99),self.cap)
        np.testing.assert_allclose(ranked(self.score,self.cap,99),self.cap)
        self.assertAlmostEqual(ranked(self.score,self.cap,4)[-1],4.)
        self.assertAlmostEqual(equal(self.cap,12).sum(),12.)


if __name__ == "__main__":
    unittest.main()
