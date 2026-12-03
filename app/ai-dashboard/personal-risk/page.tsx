import styles from "../page.module.css";
import { getReview, loadRefreshReport } from "../refresh";
import { CurrentTable, tableFor } from "../CurrentTables";

export const dynamic = "force-dynamic";

export default function PersonalRiskPage() {
  const report = loadRefreshReport();
  const review = getReview(report, "personal-risk");
  const rows = tableFor(report, "experience_sample").rows;
  const years = rows.map(row => Number(row.cells[2])).filter(Number.isFinite).sort((a,b) => a-b);
  return <main className={styles.page}>
    <header className={styles.top}><div><span className={styles.topKicker}>Personal risk</span><h1 className={styles.title}>~5 YOE employability</h1><p className={styles.dek}>Literal experience requirements are kept separate from LinkedIn seniority labels. This is the page that matters most for the personal risk read.</p></div><dl className={styles.stamp}><div><dt>Latest board review</dt><dd>{report.review.date}</dd></div></dl></header>
    <nav className={styles.sectionNav}><a href="/ai-dashboard">Overview</a><a href="/ai-dashboard/personal-risk">Personal risk</a><a href="/ai-dashboard/labor-market">Labor market</a><a href="/ai-dashboard/ai-replacement">AI replacement</a><a href="/ai-dashboard/career-response">Career response</a></nav>
    <section className={styles.readout} data-review-date={report.review.date} data-review-item="personal-risk"><div><span>Reviewed {report.review.date}</span><h2>{review.headline}</h2><p>{review.summary}</p></div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>01</span><h2>Explicit YOE</h2></div><p>{tableFor(report, "experience_sample").note}</p></header><div className={styles.metricGrid}>
      {(() => {
        const n = years.length;
        const median = n ? (years[Math.floor((n-1)/2)] + years[Math.floor(n/2)]) / 2 : null;
        const percent = (count: number) => n ? `${(100 * count / n).toFixed(1)}%` : "Unavailable";
        return [
          ["5-YOE accessibility", percent(years.filter(v => v <= 5).length)],
          ["Median minimum", median == null ? "Unavailable" : `${median} years`],
          ["Require 7+ years", percent(years.filter(v => v >= 7).length)],
          ["Employer breadth", n ? String(new Set(rows.map(row => row.cells[0])).size) : "Unavailable"],
        ].map(([label, value]) => <article className={styles.neutral} key={label}><span>{label}</span><strong>{value}</strong><p>{n ? `${n} sampled roles` : "No current comparable sample"}</p></article>);
      })()}
    </div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>02</span><h2>Experience inflation</h2></div><p>{years.length ? "Explicit minimums among the current sample." : "No comparable current sample to measure a change."}</p></header><div className={styles.signalStrip}>
      {[[0,2],[3,4],[5,6],[7,9],[10,Infinity]].map(([low,high])=><article key={low}><span>{low === 10 ? "10+" : `${low}–${high}`} YOE minimum</span><strong>{years.length ? years.filter(n=>n>=low && n<=high).length : "—"}</strong><p>{years.length ? "Current sample" : "Unavailable"}</p></article>)}
    </div></section>
    <section className={styles.section} id="experience_sample"><header className={styles.sectionHead}><div><span>03</span><h2>Current sample</h2></div><p>{tableFor(report, "experience_sample").note}</p></header><CurrentTable report={report} id="experience_sample" /></section>
    <section className={styles.section} id="seniority"><header className={styles.sectionHead}><div><span>04</span><h2>Seniority context</h2></div><p>{tableFor(report, "seniority").note}</p></header><CurrentTable report={report} id="seniority" /></section>
  </main>;
}
