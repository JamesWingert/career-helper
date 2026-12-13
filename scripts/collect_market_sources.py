#!/usr/bin/env python3
"""Read-only public-source collection. Does not publish the dashboard."""
import argparse
import datetime as dt
import html
from html.parser import HTMLParser
import json
import re
import subprocess
from pathlib import Path
from urllib import request

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "market-snapshots" / "source-cache"
FRED = {"software": "IHLIDXUSTPSOFTDEVE", "overall": "IHLIDXUS", "it_operations": "IHLIDXUSTPITOPHE"}
# Stable, named employer panel. Every run attempts every board; failed boards are recorded.
GREENHOUSE = {
    "Datadog": "datadog", "MongoDB": "mongodb", "Cloudflare": "cloudflare",
    "Reddit": "reddit", "Figma": "figma", "Cockroach Labs": "cockroachlabs",
    "Robinhood": "robinhood", "Stripe": "stripe", "Plaid": "plaid",
    "Asana": "asana", "Vercel": "vercel", "GitLab": "gitlab",
}
ASHBY = {
    "Imprint": "imprint", "DualEntry": "dualentry", "Monk": "monk",
    "Ellipsis Labs": "ellipsislabs", "Clera": "clera", "Valinor": "valinor",
    "Nolla Health": "nollahealth", "Pyyne": "Pyyne",
}
NYC = re.compile(r"\b(new york(?: city)?|nyc|manhattan|brooklyn|queens)\b", re.I)
ENGINEERING = re.compile(r"\b(software engineer|backend engineer|back.end engineer|platform engineer|infrastructure engineer|systems engineer|developer)\b", re.I)
# Conservative: only explicit numerical employment-year requirements in the description.
YEARS = [
    re.compile(r"\b(?:at least|minimum(?: of)?|min\.?)\s*(\d{1,2})\+?\s*(?:years|yrs)\b", re.I),
    re.compile(r"\b(\d{1,2})\+\s*(?:years|yrs)(?:\s+of)?\s+(?:relevant|professional|industry|software|engineering|hands.on|work|backend|back.end|development|experience)\b", re.I),
    re.compile(r"\b(\d{1,2})\s*(?:or more|or greater)\s*(?:years|yrs)\b", re.I),
    re.compile(r"\b(\d{1,2})\s*(?:years|yrs)(?:\s+of)?\s+(?:professional|relevant|industry|software|engineering|hands.on|work|backend|back.end|development)\s+experience\b", re.I),
]
class PlainText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
    def handle_data(self, content):
        self.parts.append(content)
def plain(raw):
    parser = PlainText()
    parser.feed(html.unescape(raw or ""))
    return re.sub(r"\s+", " ", " ".join(parser.parts)).strip()
def minimum_yoe(description):
    values = []
    # Only relevant requirement statements, not qualifications like "2 years ago".
    for sentence in re.split(r"(?<=[.!?;])\s+|\n+", description):
        if not re.search(r"\b(years|yrs)\b", sentence, re.I):
            continue
        if not re.search(r"\b(experience|engineering|development|software|backend|back.end|relevant|professional|industry)\b", sentence, re.I):
            continue
        for pattern in YEARS:
            values += [int(m.group(1)) for m in pattern.finditer(sentence) if int(m.group(1)) <= 25]
    # Meeting all stated minimums requires satisfying the largest applicable requirement.
    return max(values) if values else None
def get_json(url):
    req = request.Request(url, headers={"User-Agent": "career-gameplan-research/1.0", "Accept": "application/json"})
    with request.urlopen(req, timeout=22) as response:
        return json.load(response)
def collect_jobs(fetch_json=get_json, greenhouse=GREENHOUSE, ashby=ASHBY):
    rows, failures, coverage = {}, {}, {}
    for employer, slug in greenhouse.items():
        key = "greenhouse:" + slug
        try:
            jobs = fetch_json(f"https://boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true")["jobs"]
            coverage[key] = len(jobs)
            for job in jobs:
                title = job.get("title", "")
                location = (job.get("location") or {}).get("name") or ""
                if not ENGINEERING.search(title) or not NYC.search(location):
                    continue
                description = plain(job.get("content") or "")
                years = minimum_yoe(description)
                if years is None:
                    continue
                jid = f"greenhouse:{slug}:{job['id']}"
                rows[jid] = {"id": jid, "employer": employer, "role": title,
                             "location": location, "minYoe": years,
                             "url": job.get("absolute_url"), "board": key,
                             "atsUpdatedAt": job.get("updated_at")}
        except (KeyError, ValueError, OSError, TimeoutError) as err:
            failures[key] = str(err)[:180]
    for employer, slug in ashby.items():
        key = "ashby:" + slug
        try:
            payload = fetch_json(f"https://api.ashbyhq.com/posting-api/job-board/{slug}?includeCompensation=true")
            jobs = payload["jobs"]
            coverage[key] = len(jobs)
            for job in jobs:
                title = job.get("title", "")
                location = " ".join(filter(None, [job.get("location"), job.get("secondaryLocations") and str(job.get("secondaryLocations"))]))
                if not ENGINEERING.search(title) or not NYC.search(location):
                    continue
                years = minimum_yoe(plain(job.get("descriptionHtml") or job.get("description") or ""))
                if years is None:
                    continue
                jid = f"ashby:{slug}:{job.get('id') or job.get('jobUrl')}"
                rows[jid] = {"id": jid, "employer": employer, "role": title,
                             "location": location[:200], "minYoe": years,
                             "url": job.get("jobUrl") or job.get("applyUrl"), "board": key,
                             "atsUpdatedAt": job.get("publishedAt")}
        except (KeyError, ValueError, OSError, TimeoutError) as err:
            failures[key] = str(err)[:180]
    return {"panel": {"greenhouse": greenhouse, "ashby": ashby},
            "boards": coverage, "failures": failures,
            "rows": sorted(rows.values(), key=lambda row: row["id"])}
def summarize_jobs(result, day):
    rows = result["rows"]
    n = len(rows)
    years = sorted(r["minYoe"] for r in rows)
    return {"collected": day, "status": "sample_only",
            "method": "Stable named employer ATS panel; title and NYC location filters; explicit minimum-YOE regex; conditional on public board availability. Not representative of all NYC SWE vacancies.",
            "boardsSucceeded": len(result["boards"]), "boardsFailed": len(result["failures"]),
            "sampleSize": n, "employers": len({r["employer"] for r in rows}),
            "fiveYoeAccessible": sum(y <= 5 for y in years),
            "fiveYoeSharePct": round(100 * sum(y <= 5 for y in years) / n, 1) if n else None,
            "medianMinYoe": (years[(n-1)//2]+years[n//2])/2 if n else None,
            "bands": {"0-2": sum(y<=2 for y in years), "3-4": sum(3<=y<=4 for y in years),
                      "5-6": sum(5<=y<=6 for y in years), "7-9":sum(7<=y<=9 for y in years),
                      "10+":sum(y>=10 for y in years)},
            "rows": rows, "failures": result["failures"], "boards": result["boards"]}
def collect_fred(today, fetch=None):
    if fetch is None:
        from market_refresh import fetch as fetch
    result, failures = {}, {}
    for name, series in FRED.items():
        try:
            rows = [(date, value) for date,value in fetch(series) if date <= today]
            if not rows:
                raise ValueError("No observations")
            # Enough lookback for 2w, 4w, 12w and YoY, with dates and raw values.
            result[name] = {"series": series, "asOf": rows[-1][0].isoformat(),
                            "observations": [{"date": date.isoformat(), "value": round(value, 5)}
                                             for date,value in rows if date >= today - dt.timedelta(days=440)]}
        except (ValueError, KeyError, subprocess.SubprocessError, OSError) as exc:
            failures[name] = str(exc)[:180]
    return {"checked": today.isoformat(), "source": "FRED/Indeed daily CSV",
            "series": result, "failures": failures}
def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    date = dt.datetime.now(dt.timezone.utc).date()
    fred = collect_fred(date)
    if len(fred["series"]) != len(FRED):
        raise SystemExit("FRED collection incomplete; preserving prior source cache: " + str(fred["failures"]))
    jobs = summarize_jobs(collect_jobs(), date.isoformat())
    (args.out / "fred-history.json").write_text(json.dumps(fred, indent=2)+"\n")
    (args.out / "nyc-ats-sample.json").write_text(json.dumps(jobs, indent=2)+"\n")
    print(f"FRED: {len(fred['series'])}/3; boards {jobs['boardsSucceeded']}/{jobs['boardsSucceeded']+jobs['boardsFailed']}; jobs {jobs['sampleSize']}")
    if not fred["series"] and not jobs["boardsSucceeded"]:
        raise SystemExit("Both source groups unavailable; cache must not be published")
if __name__ == "__main__":
    main()
