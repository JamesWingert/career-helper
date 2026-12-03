import { loadLatestSnapshot } from "../../lib/market-turso";
import { dashboardData } from "./data";
import styles from "./page.module.css";
import { getReview, loadRefreshReport, signed } from "./refresh";
import { EvidenceDates, HistoricalContext, ReviewDate } from "./ReviewPanel";

export const dynamic = "force-dynamic";

function Nav() {
  return <nav className={styles.sectionNav} aria-label="SWE market sections">
    <a href="/ai-dashboard">Overview</a>
    <a href="/ai-dashboard/personal-risk">Personal risk</a>
    <a href="/ai-dashboard/labor-market">Labor market</a>
    <a href="/ai-dashboard/ai-replacement">AI replacement</a>
    <a href="/ai-dashboard/career-response">Career response</a>
  </nav>;
}

export default async function AiDashboardPage() {
  const [d, report] = await Promise.all([loadLatestSnapshot(dashboardData), loadRefreshReport()]);
  const o = d.overview;
  const verified = report.coverage.filter(row => row.status === "verified").length;

  const recommendation = getReview(report, "career-response");
  const scoreboard = [
    { id: "five_yoe", label: "~5 YOE risk", tone: "neutral" },
    { id: "swe_hiring", label: "SWE hiring", tone: "warning" },
    { id: "experienced_ai", label: "Experienced AI replacement", tone: "warning" },
    { id: "mid_level", label: "Mid-level demand", tone: "warning" },
    { id: "senior", label: "Senior demand", tone: "neutral" },
    { id: "nyc_demand", label: "NYC SWE demand", tone: "neutral" },
  ];
  return <main className={styles.page}>
    <header className={styles.top}>
      <div>
        <span className={styles.topKicker}>SWE / AI market monitor</span>
        <h1 className={styles.title}>Quick read</h1>
        <p className={styles.dek}>The dashboard answers three things separately: whether SWE hiring is worsening, whether AI is replacing experienced engineers, and whether a competent engineer around 5 YOE is becoming materially harder to employ.</p>
      </div>
      <dl className={styles.stamp}>
        <div><dt>Latest board review</dt><dd>{report.review.date}</dd></div>
        <div><dt>Cadence</dt><dd>Every other Friday</dd></div>
      </dl>
    </header>

    <Nav />

    <section className={styles.readout}>
      <div>
        <ReviewDate report={report} review={recommendation} />
        <h2>{recommendation.headline}</h2>
        <p>{recommendation.summary}</p>
      </div>
      <p><a href="/ai-dashboard/career-response">See the career review</a></p>
    </section>

    <section className={styles.section}>
      <header className={styles.sectionHead}><div><span>01</span><h2>Scoreboard</h2></div><p>Current state first. Detail lives on the four focused pages.</p></header>
      <div className={styles.metricGrid}>
        {scoreboard.map(item => {
          const review = getReview(report, item.id);
          const fred = report.fred.software;
          const value = item.id === "swe_hiring" ? (fred ? `${fred.value.toFixed(2)} index` : "Unavailable") : review.headline;
          return <article className={styles[item.tone]} key={item.id} data-review-item={item.id} data-review-date={report.review.date}>
            <span>{item.label}</span><strong>{value}</strong>
            <ReviewDate report={report} review={review} />
            <p>{review.summary}</p>
            <EvidenceDates report={report} review={review} />
          </article>;
        })}
      </div>
    </section>

    <section className={styles.section} aria-label="Refresh status">
      <header className={styles.sectionHead}><div><span>REFRESH</span><h2>{report.complete ? "Complete source coverage" : "Partial source coverage"}</h2></div><p>All six cards and four tabs reviewed. {verified} of {report.coverage.length} source groups verified. <a href="/ai-dashboard/labor-market#refresh-coverage">See source coverage</a>.</p></header>
      <div className={styles.signalStrip}>
        <article><span>Software postings · 2 weeks</span><strong>{signed(report.fred.software?.windows[14]?.pct)}</strong><p>Latest observation: {report.fred.software?.asOf ?? "unavailable"}</p></article>
        <article><span>Software gap vs all U.S. postings</span><strong>{signed(report.gap?.points, " pts")}</strong><p>Common observation: {report.gap?.asOf ?? "unavailable"}</p></article>
      </div>
    </section>

    <HistoricalContext>
    <section className={styles.section}>
      <header className={styles.sectionHead}><div><span>02</span><h2>Previous assessment notes</h2></div><p>As recorded on {d.updatedAt}; newer source readings are listed above.</p></header>
      <div className={styles.evidenceList}>
        {o.changed.map((change, index) => <article className={styles.neutral} key={change}>
          <div><span>{String(index + 1).padStart(2, "0")}</span><strong>{change}</strong></div>
        </article>)}
      </div>
    </section>
    </HistoricalContext>

  </main>;
}
