"""Validate one-file-per-trial study exports and run a private held-out experiment."""
import argparse
import csv
import json
from pathlib import Path
import re
import tempfile
import uuid

from train_verification import FEATURES, train_verification

ROOT = Path(__file__).resolve().parents[1]
COLS = ("sample", "source", "person", "exercise", "kind", "manualReps", "reps",
        "passedCue", *FEATURES, "ageBand", "device", "light", "distance", "consent", "schema")


def combine_study(folder, output):
    samples = set()
    files = sorted(folder.glob("motion-*.csv"))
    if not files:
        raise ValueError("No motion-*.csv files found")
    writer = csv.DictWriter(output, fieldnames=COLS)
    writer.writeheader()
    for i, file in enumerate(files, 1):
        with file.open(encoding="utf-8-sig", newline="") as fp:
            rows = list(csv.DictReader(fp))
        if len(rows) != 1 or set(rows[0]) != set(COLS):
            raise ValueError(f"Input {i}: expected one motion-1 trial per file")
        row = rows[0]
        if row["consent"]!="yes" or row["schema"]!="motion-1" or row["source"]!="camera":
            raise ValueError(f"Input {i}: only consented motion-1 camera sets are eligible")
        if not re.fullmatch(r"P[0-9]{5}", row["person"]):
            raise ValueError(f"Input {i}: invalid participant code")
        sample = uuid.UUID(row["sample"])
        if sample in samples:
            raise ValueError(f"Input {i}: repeated sample, keep only the reviewed copy")
        samples.add(sample)
        writer.writerow(row)
    return len(samples)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folder", type=Path, help="Directory of consented motion-*.csv files")
    parser.add_argument("--out", required=True, type=Path, help="Private experiment folder")
    args = parser.parse_args()
    if any(p.resolve().is_relative_to(ROOT) for p in (args.out, args.folder)):
        parser.error("Choose private folders outside the public repository")
    with tempfile.TemporaryDirectory() as tmp:
        csv_path = Path(tmp)/"study.csv"
        with csv_path.open("w", encoding="utf-8", newline="") as fp:
            n = combine_study(args.folder, fp)
        print(f"Validating {n} distinct camera sessions.")
        result = train_verification(args.out, csv_path)
        print(json.dumps(result["real"], indent=2))
