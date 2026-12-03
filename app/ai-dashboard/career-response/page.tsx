import styles from "../page.module.css";
import { getReview, loadRefreshReport } from "../refresh";
import { CurrentTable, tableFor } from "../CurrentTables";

export const dynamic = "force-dynamic";

export default function CareerResponsePage() {
  const report = loadRefreshReport();
  const review = getReview(report, "career-response");
  return <main className={styles.page}>
    <header className={styles.top}><div><span className={styles.topKicker}>Career response</span><h1 className={styles.title}>Where demand is moving</h1><p className={styles.dek}>Adjacent paths are ranked by repeated demand evidence, skill overlap and accessibility from an experienced SWE—not by theoretical AI resistance.</p></div><dl className={styles.stamp}><div><dt>Latest board review</dt><dd>{report.review.date}</dd></div></dl></header>
    <nav className={styles.sectionNav}><a href="/ai-dashboard">Overview</a><a href="/ai-dashboard/personal-risk">Personal risk</a><a href="/ai-dashboard/labor-market">Labor market</a><a href="/ai-dashboard/ai-replacement">AI replacement</a><a href="/ai-dashboard/career-response">Career response</a></nav>
    <section className={styles.readout} data-review-date={report.review.date} data-review-item="career-response"><div><span>Reviewed {report.review.date}</span><h2>{review.headline}</h2><p>{review.summary}</p></div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>01</span><h2>Skill migration</h2></div><p>{tableFor(report, "specialties").note}</p></header><div className={styles.pathCards}>
      {tableFor(report, "specialties").rows.map((row,i)=><article key={i}><span>{String(i+1).padStart(2,"0")}</span><h3>{row.cells[0]}</h3><strong>{row.cells[1]}</strong><p>{row.cells[2]}</p></article>)}
    </div></section>
    <section className={styles.section} id="specialties"><header className={styles.sectionHead}><div><span>02</span><h2>Software subcategories</h2></div><p>{tableFor(report, "specialties").note}</p></header><CurrentTable report={report} id="specialties" /></section>
    <section className={styles.section} id="pivot"><header className={styles.sectionHead}><div><span>03</span><h2>Pivot threshold</h2></div><p>{tableFor(report, "pivot").note}</p></header><CurrentTable report={report} id="pivot" /></section>
  </main>;
}
