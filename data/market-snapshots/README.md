# SWE / AI market review

The existing biweekly Friday task is the sole scheduled publisher; GitHub Actions is manual recovery, not a second schedule. Evidence observation dates and review dates are different.

1. Update the source catalog (one row per required source). Keep observation dates when no new comparable value is verified.
2. Run `python3 scripts/market_refresh.py --collect /tmp/swe-candidate.json`. This collects FRED and writes a draft without changing the public board.
3. Use that draft to assess every card and detail tab in `reviewed-assessments.json`. Keep its ten IDs. Use `updated`, `unchanged`, or `insufficient_evidence` and explain why, referencing source IDs. Keep values, observations and interpretations distinct; never stamp an old assessment as reviewed without checking it.
4. Run `python3 -m unittest discover -s scripts`, then `python3 scripts/market_refresh.py --from-candidate /tmp/swe-candidate.json`. The publisher rejects missing/duplicate outcomes, dated mismatches and missing evidence. Commit the source input, the assessment input, the latest report and its new immutable history record together. Do not delete historical snapshots.
5. After Vercel publishes, run `python3 scripts/verify_market_board.py YYYY-MM-DD`. All six cards and all four tabs must render the same date. Separately report whether source coverage was partial.

Pages read a single versioned snapshot. Dated tables and analyses not rerun are retained as historical context. Partial evidence is acceptable; a silently skipped review is not.
