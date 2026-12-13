# SWE / AI market review

One existing biweekly Friday task publishes the current board. The tables are replaced in place, with no separate archived tables or new per-run history files. Git retains earlier versions automatically.

1. Review every required source in `reviewed-sources.json`. Keep observation dates distinct from the check date; use explicit missing/delayed statuses rather than inventing data.
2. Run `python3 scripts/market_refresh.py --collect /tmp/swe-candidate.json` to obtain the unpublished input, including FRED.
3. Update the ten outcomes and the current table rows in `reviewed-assessments.json` using the same evidence. Keep the IDs and column order defined by `table-layouts.json`; change data, not layout. Use an empty row set and explanatory note when there is no comparable reading. For the experience sample, put the explicit numeric minimum in the third cell.
4. Run `python3 -m unittest discover -s scripts` and `python3 scripts/market_refresh.py --from-candidate /tmp/swe-candidate.json`. Both must pass. Commit the two reviewed inputs and the replaced `latest-refresh.json` together. Do not add dated copies or change the UI as part of a data refresh.
5. After Vercel publishes, run `python3 scripts/verify_market_board.py YYYY-MM-DD` and check that current table values and unavailable states match the report.

Source coverage may be partial, but none of the cards, tabs, or current tables can be omitted from the bundle.


## Repeatable public-source cache (collection only)

A separate GitHub Actions **source collection** workflow runs each Friday before the existing biweekly dashboard publisher. It is not a second publisher and never edits dashboard source files. It writes only:
- \`source-cache/fred-history.json\`: dated raw daily FRED/Indeed observations, retaining at least 440 days for correct 14/28/84/365-day baselines and velocity comparisons.
- \`source-cache/nyc-ats-sample.json\`: current fixed-panel Greenhouse/Ashby publicly listed NYC software/backend/platform jobs with explicit numeric minimum YOE, employer, title, source URL, coverage failures and sample statistics.

The publisher must inspect these two caches and their \`checked\`/\`collected\` dates, recalculate FRED windows from raw observations using \`scripts/market_refresh.py\`, and copy verified NYC sample rows into the existing four-column \`experience_sample\` table with actual source URLs preserved in \`row.url\`. Do not replace missing employer boards with zeros. Compare samples only if the employer panel and extraction rules are unchanged and coverage overlap is sufficient; otherwise report a methodological break. Do not equate this stable *employer panel* with a representative NYC-wide vacancy census. Track the numerator, denominator and employers checked; do not conclude citywide risk or compensation trends from it.

The standalone source collector may fail independently of the publisher. A source-cache commit never means the dashboard was refreshed. The biweekly Friday automation remains solely responsible for the coordinated review and final publication.
