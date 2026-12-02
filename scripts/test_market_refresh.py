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

    def test_snapshots_preserve_history(self):
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            a = dt.datetime(2026,12,2,tzinfo=dt.timezone.utc)
            refresh.publish(directory, a, {"test": 1})
            refresh.publish(directory, a, {"test": 1})
            refresh.publish(directory, a.replace(second=1), {"test": 2})
            self.assertEqual(len(list((directory / "refresh-history").glob("*.json"))), 2)
            self.assertEqual(json.loads((directory / "latest-refresh.json").read_text()), {"test": 2})


if __name__ == "__main__":
    unittest.main()
