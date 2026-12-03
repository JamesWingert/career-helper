import copy
import datetime as dt
import json
from pathlib import Path
import tempfile
import unittest

import market_refresh as refresh


DAY = dt.date(2026, 12, 2)
CATALOG = json.loads((refresh.DIR / "reviewed-sources.json").read_text())


def rows(series):
    latest = DAY - dt.timedelta(days=2)
    return [(latest - dt.timedelta(days=n), 100.0 if n else 105.0)
            for n in reversed([0, 14, 28, 84, 365])]


class RefreshTests(unittest.TestCase):
    def test_trends_and_source_checklist(self):
        report = refresh.make_report(DAY, CATALOG, fetch_series=rows)
        self.assertEqual(len({x["id"] for x in report["coverage"]}), 12)
        self.assertFalse(report["complete"])
        self.assertEqual(report["coverage"][0]["status"], "verified")
        self.assertEqual(report["gap"], {"asOf": "2026-11-30", "points": 0.0})
        self.assertEqual([x["pct"] for x in report["fred"]["software"]["windows"].values()], [5.0]*4)

    def test_outage_preserves_observations(self):
        old = refresh.make_report(DAY, CATALOG, fetch_series=rows)
        def offline(_):
            raise ConnectionError("offline")
        new = refresh.make_report(DAY + dt.timedelta(days=15), CATALOG, old, offline)
        self.assertEqual(new["fred"], old["fred"])
        self.assertEqual(new["gap"], old["gap"])
        self.assertEqual(new["coverage"][0]["status"], "carried_forward")

    def test_delayed_numbers_not_fresh(self):
        def delayed(series):
            return [(d-dt.timedelta(days=20), v) for d,v in rows(series)]
        new = refresh.make_report(DAY, CATALOG, fetch_series=delayed)
        self.assertEqual(new["coverage"][0]["status"], "delayed")
        self.assertFalse(new["complete"])

    def test_missing_baseline_and_zero(self):
        self.assertIsNone(refresh.trend([(DAY, 1)], 14))
        self.assertIsNone(refresh.trend([(DAY-dt.timedelta(days=14), 0), (DAY, 1)], 14))

    def review(self):
        return {"date": DAY.isoformat(), "items": [
            {"id": key, "outcome": "insufficient_evidence", "headline": "Result",
             "summary": "Evidence limitation.", "sources": ["indeed_fred"]}
            for key in sorted(refresh.REVIEW_IDS)], "tables": [
                {"id": key, "note": "No current evidence.", "rows": []}
                for key in sorted(refresh.TABLE_LAYOUTS)]}

    def test_every_card_and_tab_has_a_current_outcome(self):
        candidate = refresh.make_report(DAY, CATALOG, fetch_series=rows)
        review = self.review()
        final = refresh.finalize(candidate, review, DAY)
        self.assertEqual(final["schema"], 4)
        self.assertEqual(len(final["review"]["items"]), 10)
        self.assertFalse(final["complete"])  # Review complete does not imply source coverage complete.
        self.assertNotIn("review", candidate)

    def test_missing_duplicate_and_blank_reviews_cannot_publish(self):
        candidate = refresh.make_report(DAY, CATALOG, fetch_series=rows)
        original = self.review()
        for field, bad in [("outcome", "pending"), ("summary", "  "), ("sources", ["unknown"])]:
            with self.subTest(field=field), self.assertRaises(ValueError):
                review = copy.deepcopy(original)
                review["items"][0][field] = bad
                refresh.finalize(candidate, review, DAY)
        incomplete = self.review()
        incomplete["items"].pop()
        with self.assertRaises(ValueError):
            refresh.finalize(candidate, incomplete, DAY)
        duplicate = self.review()
        duplicate["items"][0] = duplicate["items"][-1]
        with self.assertRaises(ValueError):
            refresh.finalize(candidate, duplicate, DAY)

    def test_old_assessment_or_source_draft_cannot_be_redated(self):
        candidate = refresh.make_report(DAY, CATALOG, fetch_series=rows)
        tomorrow = DAY + dt.timedelta(days=1)
        with self.assertRaisesRegex(ValueError, "Source draft"):
            refresh.finalize(candidate, self.review(), tomorrow)
        candidate["checked"] = tomorrow.isoformat()
        with self.assertRaisesRegex(ValueError, "Review date"):
            refresh.finalize(candidate, self.review(), tomorrow)

    def test_missing_required_source_cannot_publish(self):
        candidate = refresh.make_report(DAY, CATALOG, fetch_series=rows)
        candidate["coverage"].pop()
        with self.assertRaisesRegex(ValueError, "Source coverage"):
            refresh.finalize(candidate, self.review(), DAY)

    def test_replaces_latest_without_adding_history(self):
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            refresh.publish(directory, {"test": 1})
            refresh.publish(directory, {"test": 2})
            self.assertEqual([p.name for p in directory.iterdir()], ["latest-refresh.json"])
            self.assertEqual(json.loads((directory / "latest-refresh.json").read_text()), {"test": 2})

    def test_required_table_and_validation(self):
        candidate = refresh.make_report(DAY, CATALOG, fetch_series=rows)
        review = self.review()
        review["tables"].pop()
        with self.assertRaisesRegex(ValueError, "Current tables"):
            refresh.finalize(candidate, review, DAY)
        review = self.review()
        review["tables"][0]["rows"] = [{"cells": ["too short"]}]
        with self.assertRaisesRegex(ValueError, "Invalid cells"):
            refresh.finalize(candidate, review, DAY)


if __name__ == "__main__":
    unittest.main()
