"""Compile integer-feature LightGBM to standard ONNX tensor operators and a JSON traversal table."""
import json
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
from onnx import helper as H, numpy_helper


def compact(model, platt):
    nodes, roots = [], []

    def visit(tree):
        k = len(nodes)
        nodes.append(None)
        if "leaf_value" in tree:
            # Leaves point to themselves for any remaining vectorized steps.
            nodes[k] = [0, 0, k, k, float(tree["leaf_value"])]
        else:
            assert tree["decision_type"] == "<="
            # All features are nonnegative integers, eliminating float split-boundary drift.
            nodes[k] = [tree["split_feature"], int(np.floor(tree["threshold"])),
                        visit(tree["left_child"]), visit(tree["right_child"]), 0]
        return k

    for tree in model.dump_model()["tree_info"]:
        roots.append(visit(tree["tree_structure"]))
    return dict(features=model.feature_name(), roots=roots, nodes=nodes, platt=platt,
                gain=model.feature_importance(importance_type="gain").tolist(),
                depth=int(model.params["max_depth"]))


def portable_graph(data):
    """Gather each tree's current feature, branch, then reduce the leaves in class order."""
    ops, weights = [], []

    def const(name, value, dtype=np.int64):
        weights.append(numpy_helper.from_array(np.asarray(value, dtype=dtype), name))

    def op(kind, out, *parents, **attrs):
        ops.append(H.make_node(kind, list(parents), [out], **attrs))
        return out

    roots = data["roots"]
    table = np.asarray(data["nodes"])
    for idx, name in enumerate(["feature", "cut", "left", "right", "leaf"]):
        const(name, table[:, idx], np.float32 if idx in (1, 4) else np.int64)
    const("roots", roots)
    location = "roots"
    for i in range(data["depth"]):
        f, cut, l, r = [op("Gather", k+str(i), k, location) for k in ["feature", "cut", "left", "right"]]
        val = op("Gather" if i == 0 else "GatherElements", f"x{i}", "X", f, axis=1)
        test = op("LessOrEqual", f"test{i}", val, cut)
        location = op("Where", f"id{i}", test, l, r)
    const("shape", [-1, len(roots)//5, 5])
    const("axis", [1])
    const("short", [0, 1, 2, 3])
    const("long", [4])
    const("slope", data["platt"][0], np.float32)
    const("bias", data["platt"][1], np.float32)
    const("one", 1., np.float32)
    op("Gather", "leafValues", "leaf", location)
    op("Reshape", "cube", "leafValues", "shape")
    op("ReduceSum", "logits", "cube", "axis", keepdims=0)
    op("Gather", "first", "logits", "short", axis=1)
    op("Gather", "last", "logits", "long", axis=1)
    op("ReduceLogSumExp", "base", "first", axes=[1], keepdims=1)
    op("Sub", "logOdds", "last", "base")
    op("Mul", "scaled", "logOdds", "slope")
    op("Add", "adjusted", "scaled", "bias")
    op("Sigmoid", "p100", "adjusted")
    op("Sub", "notLong", "one", "p100")
    op("Softmax", "conditional", "first", axis=1)
    op("Mul", "early", "conditional", "notLong")
    op("Concat", "probabilities", "early", "p100", axis=1)
    x = H.make_tensor_value_info("X", onnx.TensorProto.FLOAT, [None, len(data["features"])])
    y = H.make_tensor_value_info("probabilities", onnx.TensorProto.FLOAT, [None, 5])
    graph = H.make_graph(ops, "CareNeed", [x], [y], initializer=weights)
    result = H.make_model(graph, producer_name="PawReps", opset_imports=[H.make_opsetid("", 17)],
                          ir_version=9)
    onnx.checker.check_model(result)
    return result


def export_and_check(model, platt, X, expected, out):
    data = compact(model, platt)
    graph = portable_graph(data)
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 2
    sess = ort.InferenceSession(graph.SerializeToString(), opts, providers=["CPUExecutionProvider"])
    pred = np.vstack([sess.run(None, {"X": X[i:i+128]})[0] for i in range(0, len(X), 128)])
    tolerance = 1e-5
    error = float(np.max(abs(pred-expected)))
    assert np.isfinite(error) and error < tolerance, (error, tolerance)
    path = Path(out)/"care.onnx"
    onnx.save(graph, path)
    (Path(out)/"care.json").write_text(json.dumps(data, separators=(",", ":")))
    return dict(n=len(X), maxError=error, tolerance=tolerance, bytes=path.stat().st_size)
