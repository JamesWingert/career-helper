#!/usr/bin/env python3
"""Verify the exact review date and all ten surfaces on the deployed dashboard."""
from argparse import ArgumentParser
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import json
from urllib.request import urlopen

CARDS = ("five_yoe", "swe_hiring", "experienced_ai", "mid_level", "senior", "nyc_demand")
TABS = ("personal-risk", "labor-market", "ai-replacement", "career-response")
LAYOUTS = json.loads((Path(__file__).resolve().parents[1] / "data/market-snapshots/table-layouts.json").read_text())


class ReviewTags(HTMLParser):
    def __init__(self):
        super().__init__()
        self.items = Counter()
        self.tables = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "data-current-table" in attrs:
            self.tables.add(attrs["data-current-table"])
        if "data-review-item" in attrs:
            self.items[(attrs["data-review-item"], attrs.get("data-review-date"))] += 1


def check(base, date):
    for path, expected in [("", CARDS), *((f"/{tab}", (tab,)) for tab in TABS)]:
        url = f"{base.rstrip('/')}/ai-dashboard{path}"
        with urlopen(url, timeout=15) as response:
            parsed = ReviewTags()
            html = response.read().decode()
            parsed.feed(html)
        want = Counter((item, date) for item in expected)
        if parsed.items != want:
            raise ValueError(f"{path or '/'}: expected {want}, observed {parsed.items}")
        tables = {row["id"] for row in LAYOUTS if f"/{row['tab']}" == path}
        if parsed.tables != tables or "Historical context and prior measurements" in html:
            raise ValueError(f"{path or '/'}: expected current tables {tables}, observed {parsed.tables}")
        print(f"{path or '/'}: {len(expected)} review item(s) at {date}")


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("date")
    parser.add_argument("--base", default="https://career-gameplan.vercel.app")
    args = parser.parse_args()
    check(args.base, args.date)
