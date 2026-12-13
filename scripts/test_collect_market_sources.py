import datetime as dt
import unittest
from collect_market_sources import collect_jobs, summarize_jobs, minimum_yoe, collect_fred

class CollectorTests(unittest.TestCase):
    def test_explicit_yoe(self):
        self.assertEqual(minimum_yoe("At least 5 years of software engineering experience."), 5)
        self.assertEqual(minimum_yoe("3+ years of professional experience."), 3)
        self.assertEqual(minimum_yoe("7 years of backend experience; 2 years of cloud experience."), 7)
        self.assertIsNone(minimum_yoe("We launched 5 years ago."))

    def test_stable_board_sample(self):
        def fake(url):
            if "greenhouse" in url:
                return {"jobs": [
                    {"id": 101, "title": "Backend Engineer", "location":{"name":"New York, NY"},
                     "content":"<p>5+ years of software engineering experience.</p>",
                     "absolute_url":"https://example.com/101"},
                    {"id": 102, "title": "Sales Engineer", "location":{"name":"London"},
                     "content":"5+ years of software engineering experience."}]}
            return {"jobs":[{"id":"a1", "title":"Senior Platform Engineer", "location":"NYC",
                            "descriptionHtml":"<p>At least 6 years of engineering experience.</p>",
                            "jobUrl":"https://example.com/a1"}]}
        result=collect_jobs(fake, {"ExampleGH":"example"}, {"ExampleAshby":"example"})
        summary=summarize_jobs(result,"2026-12-13")
        self.assertEqual(summary["sampleSize"],2)
        self.assertEqual(summary["fiveYoeSharePct"],50.0)
        self.assertEqual(summary["medianMinYoe"],5.5)
        self.assertEqual(summary["boardsSucceeded"],2)
    def test_full_historical_fred(self):
        today=dt.date(2026,12,13)
        def fake(series):
            return [(today-dt.timedelta(days=d),100.0+d/100) for d in range(500, -1, -1)]
        out=collect_fred(today,fake)
        self.assertEqual(len(out["series"]),3)
        self.assertGreater(len(out["series"]["software"]["observations"]),400)
        self.assertEqual(out["series"]["software"]["asOf"],today.isoformat())
if __name__ == "__main__":
    unittest.main()
