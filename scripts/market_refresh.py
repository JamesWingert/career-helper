#!/usr/bin/env python3
"""Publish one current market report; Git retains earlier versions."""
import argparse
import csv
import datetime as dt
import io
import json
import math
import subprocess
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / "data" / "market-snapshots"
SERIES = {"software": "IHLIDXUSTPSOFTDEVE", "overall": "IHLIDXUS", "it_operations": "IHLIDXUSTPITOPHE"}
WINDOWS = (14, 28, 84, 365)
FRED_MAX_AGE = 14
REQUIRED_SOURCES = {
    "indeed_fred", "linkedin_nyc", "nyc_explicit_yoe", "trueup", "lightcast_public",
    "revelio", "stanford", "bls", "ny_warn", "sec_company", "metr", "coding_evaluations",
}
REVIEW_IDS = {
    "five_yoe", "swe_hiring", "experienced_ai", "mid_level", "senior", "nyc_demand",
    "personal-risk", "labor-market", "ai-replacement", "career-response",
}
REVIEW_OUTCOMES = {"updated", "unchanged", "insufficient_evidence"}
TABLE_LAYOUTS = {row["id"]: row for row in json.loads((DIR / "table-layouts.json").read_text())}


def fetch(series):
    url = f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={series}"
    result = subprocess.run(["curl", "--fail", "--silent", "--show-error", "--location",
                             "--max-time", "25", url], check=True, capture_output=True)
    data = io.StringIO(result.stdout.decode("utf-8-sig"))
    rows = {}
    for row in csv.DictReader(data):
        try:
            date = dt.date.fromisoformat(row.get("observation_date") or row.get("DATE"))
            value = float(row[series])
            if math.isfinite(value):
                rows[date] = value
        except (ValueError, TypeError, KeyError):
            continue
    if not rows:
        raise ValueError(f"No numeric observations: {series}")
    return sorted(rows.items())


def trend(rows, days):
    end, value = rows[-1]
    target = end - dt.timedelta(days=days)
    match = next(((d,v) for d,v in reversed(rows) if d <= target), None)
    if match is None or (target - match[0]).days > 3 or not match[1]:
        return None
    d, prior = match
    return {"date": d.isoformat(), "pct": round((value / prior - 1) * 100, 2)}


def read_series(series, today, fetch_series):
    rows = [(d,v) for d,v in fetch_series(series) if d <= today]
    if not rows:
        raise ValueError("No observations through the run date")
    date, value = rows[-1]
    return {"asOf": date.isoformat(), "value": round(value, 2),
            "windows": {str(n): trend(rows, n) for n in WINDOWS},
            "source": f"https://fred.stlouisfed.org/series/{series}"}, rows


def make_report(today, catalog, previous=None, fetch_series=fetch):
    previous = previous or {}
    data, original, failures = {}, {}, {}
    with ThreadPoolExecutor(max_workers=len(SERIES)) as pool:
        pending = {key: pool.submit(read_series, series, today, fetch_series) for key, series in SERIES.items()}
        for key, future in pending.items():
            old = previous.get("fred", {}).get(key)
            try:
                report, rows = future.result()
                if old and report["asOf"] < old["asOf"]:
                    raise ValueError("Source returned older data than the last published report")
                data[key], original[key] = report, dict(rows)
            except Exception as err:
                failures[key] = f"{type(err).__name__}: {err}"
                if old:
                    data[key] = old

    coverage = []
    for item in catalog:
        checked = item.get("checked")
        as_of = item.get("asOf")
        status = item.get("status", "not_verified")
        if status == "verified":
            age = (today - dt.date.fromisoformat(checked)).days if checked and item.get("reviewDays") else 10**6
            status = "verified" if 0 <= age <= item["reviewDays"] else "carried_forward"
        summary = item["summary"]
        if item["id"] == "indeed_fred":
            latest = [dt.date.fromisoformat(v["asOf"]) for v in data.values()]
            as_of = min(latest).isoformat() if latest else None
            checked = today.isoformat()
            delayed = any((today-d).days > FRED_MAX_AGE for d in latest)
            status = ("not_verified" if not latest else "carried_forward" if failures
                      else "delayed" if delayed else "verified")
            if failures:
                summary = "No new verified reading for: " + ", ".join(failures) + ". Last verified values are retained where available."
            elif delayed:
                summary = f"Source checked; at least one series is over {FRED_MAX_AGE} days behind. Dates below are observation dates."
            else:
                summary = "Compared the latest observations with the 2-, 4-, 12-week and 365-day baselines."
        coverage.append({"id": item["id"], "label": item["label"], "status": status,
                         "source": item["source"], "asOf": as_of, "checked": checked,
                         "summary": summary})

    old_gap = previous.get("gap")
    gap = old_gap
    if "software" in original and "overall" in original:
        dates = original["software"].keys() & original["overall"].keys()
        if dates:
            date = max(dates)
            if not old_gap or date.isoformat() >= old_gap["asOf"]:
                swe, overall = original["software"][date], original["overall"][date]
                gap = {"asOf": date.isoformat(), "points": round(swe-overall, 2)}

    return {"schema": 2, "checked": today.isoformat(),
            "complete": all(row["status"] == "verified" for row in coverage),
            "coverage": coverage, "fred": data, "gap": gap,
            "warnings": failures}


def require_ids(rows, expected, label):
    ids = [row.get("id") for row in rows]
    if len(ids) != len(expected) or set(ids) != expected:
        raise ValueError(f"{label} must contain every required ID exactly once")


def finalize(candidate, review, today):
    """Refuse to publish a new run date unless every card and tab was assessed."""
    current = today.isoformat()
    if candidate.get("schema") != 2 or candidate.get("checked") != current:
        raise ValueError("Source draft must be collected on the review date")
    coverage = candidate.get("coverage", [])
    require_ids(coverage, REQUIRED_SOURCES, "Source coverage")
    if candidate.get("complete") is not all(r.get("status") == "verified" for r in coverage):
        raise ValueError("Source coverage and its completeness flag disagree")
    if review.get("date") != current:
        raise ValueError("Review date must match the source draft. Do not stamp old reviews as new.")
    items = review.get("items", [])
    require_ids(items, REVIEW_IDS, "Dashboard review")
    for item in items:
        key = item["id"]
        if item.get("outcome") not in REVIEW_OUTCOMES:
            raise ValueError(f"Missing review outcome: {key}")
        for field, max_size in (("headline", 120), ("summary", 1400)):
            value = item.get(field)
            if not isinstance(value, str) or not value.strip() or len(value) > max_size:
                raise ValueError(f"Invalid {field}: {key}")
        sources = item.get("sources")
        if not isinstance(sources, list) or not sources or not set(sources) <= REQUIRED_SOURCES or len(set(sources)) != len(sources):
            raise ValueError(f"Missing, duplicate or unknown evidence sources: {key}")
    hiring = next(item for item in items if item["id"] == "swe_hiring")
    if hiring["sources"] != ["indeed_fred"]:
        raise ValueError("SWE hiring card must reference its underlying FRED series")
    tables = review.get("tables", [])
    require_ids(tables, set(TABLE_LAYOUTS), "Current tables")
    for table in tables:
        key = table["id"]
        note, rows = table.get("note"), table.get("rows")
        if not isinstance(note, str) or not note.strip() or len(note) > 650:
            raise ValueError(f"Missing table context: {key}")
        if not isinstance(rows, list) or len(rows) > 100:
            raise ValueError(f"Invalid rows: {key}")
        for row in rows:
            cells, source, observed = row.get("cells"), row.get("source"), row.get("asOf")
            if (not isinstance(cells, list) or len(cells) != len(TABLE_LAYOUTS[key]["columns"])
                or not all(isinstance(cell, str) and cell.strip() and len(cell) <= 500 for cell in cells)):
                raise ValueError(f"Invalid cells: {key}")
            if source is not None and source not in REQUIRED_SOURCES:
                raise ValueError(f"Unknown table source: {key}")
            if observed is not None and (not isinstance(observed, str) or not observed.strip() or len(observed) > 45):
                raise ValueError(f"Invalid observation date: {key}")
    return {**candidate, "schema": 5, "review": review}



def publish(directory, report):
    payload = json.dumps(report, indent=2) + "\n"
    latest = directory / "latest-refresh.json"
    if latest.exists() and latest.read_text() == payload:
        return
    pending = directory / ".latest-refresh.tmp"
    pending.write_text(payload)
    pending.replace(latest)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--collect", type=Path, help="Write an unpublished source draft")
    mode.add_argument("--from-candidate", type=Path, help="Publish the same source draft used for review")
    args = parser.parse_args()
    now = dt.datetime.now(dt.timezone.utc)
    if args.from_candidate:
        candidate = json.loads(args.from_candidate.read_text())
    else:
        catalog = json.loads((DIR / "reviewed-sources.json").read_text())
        require_ids(catalog, REQUIRED_SOURCES, "Source catalog")
        previous = DIR / "latest-refresh.json"
        candidate = make_report(now.date(), catalog, json.loads(previous.read_text()) if previous.exists() else None)
    if args.collect:
        args.collect.write_text(json.dumps(candidate, indent=2) + "\n")
        print(f"Draft only: {args.collect}")
    else:
        review = json.loads((DIR / "reviewed-assessments.json").read_text())
        report = finalize(candidate, review, now.date())
        publish(DIR, report)
        print(f"Reviewed all {len(review['items'])} surfaces; source coverage "
              f"{'complete' if report['complete'] else 'partial'}: " + ", ".join(
                  f"{row['id']}={row['status']}" for row in report['coverage']))
