#!/usr/bin/env python3
"""Publish a dated, source-level market report without overwriting history."""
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
            age = (today - dt.date.fromisoformat(checked)).days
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


def publish(directory, now, report):
    history = directory / "refresh-history"
    history.mkdir(exist_ok=True)
    payload = json.dumps(report, indent=2) + "\n"
    latest = directory / "latest-refresh.json"
    if latest.exists() and latest.read_text() == payload:
        return
    stamp = now.strftime("%Y-%m-%dT%H%M%S%fZ")
    with (history / f"{stamp}.json").open("x") as saved:
        saved.write(payload)
    pending = directory / ".latest-refresh.tmp"
    pending.write_text(payload)
    pending.replace(latest)


if __name__ == "__main__":
    now = dt.datetime.now(dt.timezone.utc)
    catalog = json.loads((DIR / "reviewed-sources.json").read_text())
    previous = DIR / "latest-refresh.json"
    report = make_report(now.date(), catalog, json.loads(previous.read_text()) if previous.exists() else None)
    publish(DIR, now, report)
    print(f"{'Complete' if report['complete'] else 'Partial'} refresh: " + ", ".join(
        f"{row['id']}={row['status']}" for row in report['coverage']))
