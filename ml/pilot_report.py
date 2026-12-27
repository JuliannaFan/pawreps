"""Summarize opted-in PawReps usability pilot exports, never raw motion or survey text."""
import argparse
import csv
from collections import Counter, defaultdict
from datetime import date, timedelta
import json
from pathlib import Path
from statistics import median


def rate(numerator, denominator):
    return dict(n=numerator, total=denominator,
                percent=round(100 * numerator / denominator, 2) if denominator else None)


def distribution(values):
    values = sorted(values)
    if not values:
        return {"n": 0}
    return dict(n=len(values), minimum=values[0], median=median(values),
                maximum=values[-1], mean=round(sum(values)/len(values), 4))


def summarize(paths):
    # A newer export includes preceding rows. Process old exports first to
    # preserve submission order for revised NPS answers and attempt labels.
    by_user = defaultdict(dict)
    last_day, consent = {}, {}
    required = {"pilot_id","event_id","consent_day","export_day","day","event","id",
                "source","decision","reps","score","nps","label"}
    for path in paths:
        with Path(path).open(encoding="utf-8-sig", newline="") as file:
            records = csv.DictReader(file)
            if not required <= set(records.fieldnames or []):
                raise ValueError(f"Unexpected pilot CSV columns in {path}")
            for row in records:
                user, event_id = row["pilot_id"], row["event_id"]
                if not user or not event_id:
                    raise ValueError("Empty pilot or event identifier")
                start, end, when = (date.fromisoformat(row[field])
                                    for field in ["consent_day", "export_day", "day"])
                if not (start <= when <= end and (when-start).days < 7):
                    raise ValueError("Event outside the consent window")
                if consent.setdefault(user, start) != start:
                    raise ValueError("One participant ID has multiple consent dates")
                last_day[user] = max(end, last_day.get(user, end))
                row.pop("feedback", None)
                row.pop("export_day")
                if by_user[user].setdefault(event_id, row) != row:
                    raise ValueError("Conflicting copies of one event")
    sources, outcomes = Counter(), Counter()
    metrics, nps = Counter(), []
    reps, scores = [], []
    for user, records in by_user.items():
        events = list(records.values())
        flags = {r["id"]:r["label"] for r in events if r["event"] == "flag"}
        starts = {r["id"]:r for r in events if r["event"]=="start" and r["id"]}
        sources.update(r["source"] for r in starts.values())
        camera = {k for k,v in starts.items() if v["source"]=="camera"}
        tests = {k for k in camera if flags.get(k)=="test"}
        eligible = camera - tests
        finished = {r["id"]:r for r in events if r["event"]=="finish"
                    and r["source"]=="camera" and r["id"] in eligible}
        passed = {k for k,v in finished.items() if v["decision"]=="pass"}
        challenged = {k for k,v in finished.items() if v["decision"] in ("reject","review")}
        metrics["tests"] += len(tests)
        metrics["starts"] += len(eligible)
        metrics["finish"] += len(finished)
        metrics["camera_users"] += bool(eligible)
        metrics["passed"] += len(passed)
        metrics["disputed"] += sum(flags.get(k)=="dispute" for k in challenged)
        metrics["challenged"] += len(challenged)
        for action in ("share","match"):
            metrics[action] += len({r["id"] for r in events
                                    if r["event"]==action and r["id"] in passed})
        metrics["premium"] += any(r["event"]=="premium" for r in events)
        tomorrow = consent[user] + timedelta(days=1)
        # Same-day exports do not give a full next-day observation window.
        if last_day[user] > tomorrow:
            metrics["observable"] += 1
            metrics["retained"] += any(r["day"]==tomorrow.isoformat() for r in events)
        answers = [int(r["nps"]) for r in events if r["event"]=="survey" and r["nps"]!=""]
        if answers:
            if not 0 <= answers[-1] <= 10:
                raise ValueError("NPS must be between 0 and 10")
            nps.append(answers[-1])
        for r in finished.values():
            count, score = int(r["reps"]), float(r["score"])
            if count < 0 or not 0 <= score <= 1:
                raise ValueError("Invalid rep count or score")
            reps.append(count)
            scores.append(score)
            outcomes[r["decision"]] += 1
    return {
        "status": "descriptive only, self-selected browser exports" if by_user else "pending",
        "consented_browser_ids": len(by_user),
        "first_consent_day": str(min(consent.values())) if consent else None,
        "last_export_day": str(max(last_day.values())) if last_day else None,
        "all_starts_by_source": dict(sources),
        "self_reported_camera_tests_excluded": metrics["tests"],
        "camera_ids_with_eligible_start": metrics["camera_users"],
        "eligible_camera_decisions": dict(outcomes),
        "finished_per_start": rate(metrics["finish"],metrics["starts"]),
        "passed_per_start": rate(metrics["passed"],metrics["starts"]),
        "share_actions_per_pass": rate(metrics["share"],metrics["passed"]),
        "match_actions_per_pass": rate(metrics["match"],metrics["passed"]),
        "premium_interest_per_id": rate(metrics["premium"],len(by_user)),
        "day_one_return_per_observable_id": rate(metrics["retained"],metrics["observable"]),
        "complaints_per_review_or_reject": rate(metrics["disputed"],metrics["challenged"]),
        "reps": distribution(reps), "verification_score": distribution(scores),
        "nps_respondents": len(nps),
        "nps": round(100*sum((s>=9)-(s<=6) for s in nps)/len(nps),1) if nps else None,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", nargs="+", type=Path, help="Pilot CSV exports")
    print(json.dumps(summarize(parser.parse_args().csv), indent=2))
