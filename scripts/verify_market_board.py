#!/usr/bin/env python3
"""Verify the exact review date and all ten surfaces on the deployed dashboard."""
from argparse import ArgumentParser
from collections import Counter
from html.parser import HTMLParser
from urllib.request import urlopen

CARDS = ("five_yoe", "swe_hiring", "experienced_ai", "mid_level", "senior", "nyc_demand")
TABS = ("personal-risk", "labor-market", "ai-replacement", "career-response")


class ReviewTags(HTMLParser):
    def __init__(self):
        super().__init__()
        self.items = Counter()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "data-review-item" in attrs:
            self.items[(attrs["data-review-item"], attrs.get("data-review-date"))] += 1


def check(base, date):
    for path, expected in [("", CARDS), *((f"/{tab}", (tab,)) for tab in TABS)]:
        url = f"{base.rstrip('/')}/ai-dashboard{path}"
        with urlopen(url, timeout=15) as response:
            parsed = ReviewTags()
            parsed.feed(response.read().decode())
        want = Counter((item, date) for item in expected)
        if parsed.items != want:
            raise ValueError(f"{path or '/'}: expected {want}, observed {parsed.items}")
        print(f"{path or '/'}: {len(expected)} review item(s) at {date}")


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("date")
    parser.add_argument("--base", default="https://career-gameplan.vercel.app")
    args = parser.parse_args()
    check(args.base, args.date)
