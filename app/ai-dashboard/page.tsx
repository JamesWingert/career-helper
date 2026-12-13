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
  const excerpt = (s: string, n = 170) => { const first = s.split(/(?<=[.!?])\s+/)[0] || s; return first.length <= n ? first : first.slice(0, n - 1).trimEnd() + "…"; };
  const verified = report.coverage.filter(row => row.status === "verified").length;
  const sample = report.review.tables.find(t => t.id === "experience_sample")?.rows ?? [];
  const nycDemand = report.review.tables.find(t => t.id === "demand")?.rows.find(r => r.cells[0].includes("TrueUp NYC"));
  const mid = getReview(report, "mid_level");
  const senior = getReview(report, "senior");

  const scoreboard = [
    { label: "~5 YOE risk", value: sample.length ? `${sample.length} sampled` : "Unavailable", note: sample.length ? `NYC backend · ${sample[0].asOf ?? report.review.date}` : "No new NYC sample", tone: "neutral" },
    { label: "SWE postings", value: report.fred.software?.value.toFixed(2) ?? "—", note: `FRED · ${report.fred.software?.asOf ?? "unavailable"}`, tone: "warning" },
    { label: "AI replacement", value: getReview(report, "experienced_ai").headline.split(" / ")[0], note: "Experienced-SWE evidence", tone: "warning" },
    { label: "Mid-level", value: mid.outcome === "insufficient_evidence" ? "Unclear" : excerpt(mid.headline, 28), note: "NYC hiring", tone: "neutral" },
    { label: "Senior", value: senior.outcome === "insufficient_evidence" ? "Unclear" : excerpt(senior.headline, 28), note: "NYC hiring", tone: "neutral" },
    { label: "NYC engineering", value: nycDemand?.cells[1]?.split(" ")[0] ?? "—", note: `TrueUp · ${nycDemand?.asOf ?? "date unavailable"} · engineering`, tone: "neutral" },
  ];
  return <main className={styles.page}>
    <header className={styles.top}>
      <div>
        <span className={styles.topKicker}>SWE / AI market monitor</span>
        <h1 className={styles.title}>Quick read</h1>
        <p className={styles.dek}>Hiring, AI displacement and your NYC job prospects.</p>
      </div>
      <dl className={styles.stamp}>
        <div><dt>Last source check</dt><dd>{report.checked}</dd></div>
        <div><dt>Cadence</dt><dd>Every other Friday</dd></div>
      </dl>
    </header>

    <Nav />

    <section className={styles.readout}>
      <div>
        <span>Assessment · {report.review.date}</span>
        <h2>{recommendation.headline}</h2>
        <p>{excerpt(recommendation.summary)}</p>
      </div>
      <dl>
        <div><dt>Pivot threshold</dt><dd><a href="/ai-dashboard/career-response">Career response</a></dd></div>
      </dl>
    </section>

    <section className={styles.section}>
      <header className={styles.sectionHead}><div><span>01</span><h2>At a glance</h2></div></header>
      <div className={styles.metricGrid}>
        {scoreboard.map((item) => <article className={styles[item.tone]} key={item.label}>
          <span>{item.label}</span><strong>{item.value}</strong><p>{item.note}</p>
        </article>)}
      </div>
    </section>

    <section className={styles.section} aria-label="Refresh status">
      <header className={styles.sectionHead}><div><span>REFRESH</span><h2>Source coverage</h2></div><p>{verified}/{report.coverage.length} verified · <a href="/ai-dashboard/labor-market#refresh-coverage">Details</a></p></header>
      <div className={styles.signalStrip}>
        <article><span>Software postings · 2 weeks</span><strong>{signed(report.fred.software?.windows[14]?.pct)}</strong><p>Latest observation: {report.fred.software?.asOf ?? "unavailable"}</p></article>
        <article><span>Software gap vs all U.S. postings</span><strong>{signed(report.gap?.points, " pts")}</strong><p>Common observation: {report.gap?.asOf ?? "unavailable"}</p></article>
      </div>
    </section>

    <section className={styles.section}>
      <header className={styles.sectionHead}><div><span>02</span><h2>Latest findings</h2></div></header>
      <div className={styles.evidenceList}>
        {!report.review.items.some(x => x.outcome === "updated") && <p>No new confirmed changes in this review.</p>}
        {report.review.items.filter(x => x.outcome === "updated").slice(0, 3).map((item, index) => <article className={styles.neutral} key={item.id}>
          <div><span>{String(index + 1).padStart(2, "0")}</span><strong>{excerpt(item.summary)}</strong></div>
        </article>)}
      </div>
    </section>

  </main>;
}
