import styles from "../page.module.css";
import { getReview, loadRefreshReport } from "../refresh";
import { CurrentTable, tableFor } from "../CurrentTables";
import { FredReadout, SourceCoverage } from "../RefreshPanels";

export const dynamic = "force-dynamic";

export default function LaborMarketPage() {
  const report = loadRefreshReport();
  const review = getReview(report, "labor-market");
  return <main className={styles.page}>
    <header className={styles.top}><div><span className={styles.topKicker}>Labor market</span><h1 className={styles.title}>Software hiring and postings</h1><p className={styles.dek}>Posting demand, actual-worker data and NYC signals stay separate so a hiring-cycle decline is not automatically attributed to AI.</p></div><dl className={styles.stamp}><div><dt>Latest board review</dt><dd>{report.review.date}</dd></div></dl></header>
    <nav className={styles.sectionNav}><a href="/ai-dashboard">Overview</a><a href="/ai-dashboard/personal-risk">Personal risk</a><a href="/ai-dashboard/labor-market">Labor market</a><a href="/ai-dashboard/ai-replacement">AI replacement</a><a href="/ai-dashboard/career-response">Career response</a></nav>
    <section className={styles.readout} data-review-date={report.review.date} data-review-item="labor-market"><div><span>Reviewed {report.review.date}</span><h2>{review.headline}</h2><p>{review.summary}</p></div></section>
    <FredReadout report={report} />
    <SourceCoverage report={report} />
    <section className={styles.section}><header className={styles.sectionHead}><div><span>02</span><h2>Tech-company and NYC demand</h2></div><p>{tableFor(report, "demand").note}</p></header><div className={styles.splitTables}>
      <article><h3>TrueUp</h3><CurrentTable report={report} id="demand" compact filter={source => source === "trueup"} /></article>
      <article><h3>LinkedIn NYC</h3><CurrentTable report={report} id="demand" compact filter={source => source === "linkedin_nyc"} /></article>
    </div></section>
    <section className={styles.section} id="employment"><header className={styles.sectionHead}><div><span>03</span><h2>Actual workers</h2></div><p>{tableFor(report, "employment").note}</p></header><CurrentTable report={report} id="employment" /></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>04</span><h2>Causality</h2></div><p>Hiring demand, worker outcomes, and AI substitution are separate measures.</p></header><div className={styles.evidenceList}>
      {getReview(report, "ai-replacement").sources.filter(id => ["stanford", "revelio", "sec_company"].includes(id)).map(id => {
        const row = report.coverage.find(item => item.id === id)!;
        return <article className={styles.neutral} key={id}><div><span>{row.label}</span><strong>{row.status === "verified" ? row.asOf : "Not verified"}</strong></div><p>{row.summary}</p></article>;
      })}
    </div></section>
  </main>;
}
