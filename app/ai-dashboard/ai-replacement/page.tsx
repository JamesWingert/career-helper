import styles from "../page.module.css";
import { getReview, loadRefreshReport } from "../refresh";
import { CurrentTable, tableFor } from "../CurrentTables";

export const dynamic = "force-dynamic";

export default function AiReplacementPage() {
  const report = loadRefreshReport();
  const review = getReview(report, "ai-replacement");
  return <main className={styles.page}>
    <header className={styles.top}><div><span className={styles.topKicker}>AI replacement</span><h1 className={styles.title}>Evidence before benchmarks</h1><p className={styles.dek}>The question is not whether models can code. It is whether firms are measurably replacing experienced engineers while maintaining output and reliability.</p></div><dl className={styles.stamp}><div><dt>Latest board review</dt><dd>{report.review.date}</dd></div></dl></header>
    <nav className={styles.sectionNav}><a href="/ai-dashboard">Overview</a><a href="/ai-dashboard/personal-risk">Personal risk</a><a href="/ai-dashboard/labor-market">Labor market</a><a href="/ai-dashboard/ai-replacement">AI replacement</a><a href="/ai-dashboard/career-response">Career response</a></nav>
    <section className={styles.readout} data-review-date={report.review.date} data-review-item="ai-replacement"><div><span>Reviewed {report.review.date}</span><h2>{review.headline}</h2><p>{review.summary}</p></div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>01</span><h2>Replacement evidence</h2></div><p>{tableFor(report, "replacement_evidence").note}</p></header><div className={styles.evidenceList} data-current-table="replacement_evidence">
      {tableFor(report, "replacement_evidence").rows.map((row, i) => <article className={styles.warning} key={i}><div><span>{row.cells[0]}{row.asOf ? ` · ${row.asOf}` : ""}</span><strong>{row.cells[1]}</strong></div><p>{row.cells[2]}</p></article>)}
    </div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>02</span><h2>Labor outcome check</h2></div><p>Experienced-worker outcomes remain the higher-weight signal.</p></header><div className={styles.signalStrip}>
      {tableFor(report, "replacement_evidence").rows.filter(row => row.source !== "metr").map((row,i) => <article key={i}><span>{row.cells[0]}</span><strong>{row.cells[1]}</strong><p>{row.cells[2]}</p></article>)}
    </div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>03</span><h2>Autonomy and reliability</h2></div><p>Capability evidence is not a measure of job displacement.</p></header><div className={styles.metricGrid}>
      {tableFor(report, "benchmarks").rows.map((row,i) => <article key={i} className={styles.neutral}><span>{row.cells[0]}</span><strong>{row.cells[1]}</strong><p>{row.cells[2]}</p></article>)}
    </div></section>
    <section className={styles.section} id="benchmarks"><header className={styles.sectionHead}><div><span>04</span><h2>Benchmark detail</h2></div><p>{tableFor(report, "benchmarks").note}</p></header><CurrentTable report={report} id="benchmarks" /></section>
  </main>;
}
