import styles from "./page.module.css";
import { getReview, loadRefreshReport, signed } from "./refresh";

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
  const report = loadRefreshReport();
  const recommendation = getReview(report, "career-response");
  const verified = report.coverage.filter(row => row.status === "verified").length;

  const scoreboard = [
    { label: "~5 YOE risk", value: getReview(report, "five_yoe").headline, note: getReview(report, "five_yoe").summary, tone: "neutral" },
    { label: "SWE hiring", value: report.fred.software ? `${report.fred.software.value.toFixed(2)} index` : "Unavailable", note: `${getReview(report, "swe_hiring").summary} Observed ${report.fred.software?.asOf ?? "unavailable"}.`, tone: "warning" },
    { label: "Experienced AI replacement", value: getReview(report, "experienced_ai").headline, note: getReview(report, "experienced_ai").summary, tone: "warning" },
    { label: "Mid-level demand", value: getReview(report, "mid_level").headline, note: getReview(report, "mid_level").summary, tone: "warning" },
    { label: "Senior demand", value: getReview(report, "senior").headline, note: getReview(report, "senior").summary, tone: "up" },
    { label: "NYC SWE demand", value: getReview(report, "nyc_demand").headline, note: getReview(report, "nyc_demand").summary, tone: "neutral" },
  ];

  return <main className={styles.page}>
    <header className={styles.top}>
      <div>
        <span className={styles.topKicker}>SWE / AI market monitor</span>
        <h1 className={styles.title}>Quick read</h1>
        <p className={styles.dek}>The dashboard answers three things separately: whether SWE hiring is worsening, whether AI is replacing experienced engineers, and whether a competent engineer around 5 YOE is becoming materially harder to employ.</p>
      </div>
      <dl className={styles.stamp}>
        <div><dt>Last source check</dt><dd>{report.checked}</dd></div>
        <div><dt>Cadence</dt><dd>Every other Friday</dd></div>
      </dl>
    </header>

    <Nav />

    <section className={styles.readout}>
      <div>
        <span>Current reviewed assessment · {report.review.date}</span>
        <h2>{recommendation.headline}</h2>
        <p>{recommendation.summary}</p>
      </div>
      <dl>
        <div><dt>Pivot threshold</dt><dd><a href="/ai-dashboard/career-response">Review the four conditions</a></dd></div>
      </dl>
    </section>

    <section className={styles.section}>
      <header className={styles.sectionHead}><div><span>01</span><h2>Scoreboard</h2></div><p>Current state first. Detail lives on the four focused pages.</p></header>
      <div className={styles.metricGrid}>
        {scoreboard.map((item) => <article className={styles[item.tone]} key={item.label}>
          <span>{item.label}</span><strong>{item.value}</strong><p>{item.note}</p>
        </article>)}
      </div>
    </section>

    <section className={styles.section} aria-label="Refresh status">
      <header className={styles.sectionHead}><div><span>REFRESH</span><h2>{report.complete ? "Complete refresh" : "Partial refresh"}</h2></div><p>{verified} of {report.coverage.length} source groups verified. <a href="/ai-dashboard/labor-market#refresh-coverage">See source coverage</a>.</p></header>
      <div className={styles.signalStrip}>
        <article><span>Software postings · 2 weeks</span><strong>{signed(report.fred.software?.windows[14]?.pct)}</strong><p>Latest observation: {report.fred.software?.asOf ?? "unavailable"}</p></article>
        <article><span>Software gap vs all U.S. postings</span><strong>{signed(report.gap?.points, " pts")}</strong><p>Common observation: {report.gap?.asOf ?? "unavailable"}</p></article>
      </div>
    </section>

    <section className={styles.section}>
      <header className={styles.sectionHead}><div><span>02</span><h2>What changed</h2></div><p>Reviewed {report.review.date}; only verified changes are listed.</p></header>
      <div className={styles.evidenceList}>
        {!report.review.items.some(x => x.outcome === "updated") && <p>No new confirmed changes in this review.</p>}
        {report.review.items.filter(x => x.outcome === "updated").map((item, index) => <article className={styles.neutral} key={item.id}>
          <div><span>{String(index + 1).padStart(2, "0")}</span><strong>{item.summary}</strong></div>
        </article>)}
      </div>
    </section>

  </main>;
}
