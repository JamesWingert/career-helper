import { type loadRefreshReport, signed } from "./refresh";
import styles from "./page.module.css";

type Report = Awaited<ReturnType<typeof loadRefreshReport>>;
const labels: Record<string, string> = {
  verified: "Verified", delayed: "Source delayed",
  carried_forward: "Carried forward", not_verified: "Not verified",
};

export function SourceCoverage({ report }: { report: Report }) {
  const verified = report.coverage.filter(row => row.status === "verified").length;
  return <section className={styles.section} id="refresh-coverage" aria-label="Refresh coverage">
    <header className={styles.sectionHead}><div><span>REFRESH</span><h2>{report.complete ? "Complete source coverage" : "Partial source coverage"}</h2></div>
      <p>{verified} of {report.coverage.length} source groups verified for this report. Missing or delayed evidence does not count as a fresh observation.</p></header>
    <div className={styles.tableWrap}><table className={styles.dataTable}>
      <thead><tr><th>Source</th><th>Status</th><th>Evidence date</th><th>Last reviewed</th><th>Reading</th></tr></thead>
      <tbody>{report.coverage.map(row => <tr key={row.id}>
        <th><a href={row.source}>{row.label}</a></th><td>{labels[row.status]}</td>
        <td>{row.asOf ?? "—"}</td><td>{row.checked ?? "—"}</td><td>{row.summary}</td>
      </tr>)}</tbody>
    </table></div>
  </section>;
}

export function FredReadout({ report }: { report: Report }) {
  const entries = [["software", "Software development"], ["overall", "All U.S. postings"], ["it_operations", "IT operations"]] as const;
  return <section className={styles.section} aria-label="Indeed and FRED observations">
    <header className={styles.sectionHead}><div><span>FRED</span><h2>Posting trends</h2></div><p>February 2020 = 100. Changes are measured from each series’ latest observation, not from today.</p></header>
    <div className={styles.tableWrap}><table className={styles.dataTable}>
      <thead><tr><th>Series</th><th>Index</th><th>Observed</th><th>2 weeks</th><th>4 weeks</th><th>12 weeks</th><th>1 year</th></tr></thead>
      <tbody>{entries.map(([key, name]) => {
        const item = report.fred[key];
        return <tr key={key}><th>{item ? <a href={item.source}>{name}</a> : name}</th><td>{item?.value.toFixed(2) ?? "—"}</td><td>{item?.asOf ?? "—"}</td>
          {[14, 28, 84, 365].map(days => <td key={days}>{signed(item?.windows[days]?.pct)}</td>)}</tr>;
      })}</tbody>
    </table></div>
    {report.gap && <p className={styles.detailNote}>Software minus overall: {signed(report.gap.points, " points")} on their latest common observation date, {report.gap.asOf}.</p>}
  </section>;
}
