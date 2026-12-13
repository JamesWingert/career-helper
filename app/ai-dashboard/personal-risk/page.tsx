import { loadLatestSnapshot } from "../../../lib/market-turso";
import { dashboardData } from "../data";
import styles from "../page.module.css";
import { getReview, loadRefreshReport } from "../refresh";

export const dynamic = "force-dynamic";

export default async function PersonalRiskPage() {
  const [d, report] = await Promise.all([loadLatestSnapshot(dashboardData), loadRefreshReport()]);
  const sample = report.coverage.find(row => row.id === "nyc_explicit_yoe");
  const r = d.personalRisk;
  const review = getReview(report, "personal-risk");
  const sampleRows = report.review.tables.find(t => t.id === "experience_sample")?.rows ?? [];
  const sampleYears = sampleRows.map(row => Number(row.cells[2])).filter(Number.isFinite);
  const currentSample = sampleYears.length > 0;
  return <main className={styles.page}>
    <header className={styles.top}><div><span className={styles.topKicker}>Personal risk</span><h1 className={styles.title}>~5 YOE employability</h1><p className={styles.dek}>Literal experience requirements are kept separate from LinkedIn seniority labels. This is the page that matters most for the personal risk read.</p></div><dl className={styles.stamp}><div><dt>Risk</dt><dd>{review.headline}</dd></div><div><dt>Trend</dt><dd>Unverified</dd></div></dl></header>
    <nav className={styles.sectionNav}><a href="/ai-dashboard">Overview</a><a href="/ai-dashboard/personal-risk">Personal risk</a><a href="/ai-dashboard/labor-market">Labor market</a><a href="/ai-dashboard/ai-replacement">AI replacement</a><a href="/ai-dashboard/career-response">Career response</a></nav>
    <section className={styles.readout}><div><span>Reviewed {report.review.date}</span><h2>{review.headline}</h2><p>{review.summary}</p></div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>01</span><h2>Explicit-YOE baseline</h2></div><p>{currentSample ? "Latest verified posting sample." : "No new comparable sample; historical figures are not current measurements."}</p></header><div className={styles.metricGrid}>
      <article className={styles.neutral}><span>5-YOE accessibility</span><strong>{currentSample ? `${(sampleYears.filter(y => y <= 5).length * 100 / sampleYears.length).toFixed(1)}%` : "Unavailable"}</strong><p>{currentSample ? `${sampleYears.length} current roles` : "Last sample: August 2026 (n=9)"}</p></article>
      <article className={styles.neutral}><span>Median minimum</span><strong>{currentSample ? `${[...sampleYears].sort((a,b) => a-b)[Math.floor(sampleYears.length/2)]} years` : "Unavailable"}</strong><p>Across explicit-YOE descriptions</p></article>
      <article className={styles.warning}><span>Require 7+ years</span><strong>{currentSample ? `${(sampleYears.filter(y => y >= 7).length * 100 / sampleYears.length).toFixed(1)}%` : "Unavailable"}</strong><p>{currentSample ? `${sampleYears.length} current roles` : "No current comparable sample"}</p></article>
      <article className={styles.neutral}><span>Employer breadth</span><strong>{currentSample ? new Set(sampleRows.map(row => row.cells[0])).size : "Unavailable"}</strong><p>{currentSample ? `${sampleRows.length} current postings` : "No current comparable sample"}</p></article>
    </div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>02</span><h2>Experience inflation</h2></div><p>Historical sample from August 2026. A current inflation rate is unavailable.</p></header><div className={styles.signalStrip}>{r.bands.map(b=><article key={b.band}><span>{b.band} YOE minimum</span><strong>{b.count}</strong><p>baseline sampled postings</p></article>)}</div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>03</span><h2>Baseline sample · August 2026</h2></div><p>Historical posting descriptions. These are not verified as open today.</p></header><div className={styles.tableWrap}><table className={styles.dataTable}><thead><tr><th>Company</th><th>Role</th><th>Min YOE</th><th>Specialty</th><th>Comp</th></tr></thead><tbody>{r.sample.map(x=><tr key={`${x.company}-${x.role}`}><td><a href={x.source} target="_blank" rel="noreferrer">{x.company} ↗</a></td><td>{x.role}</td><td className={styles.value}>{x.minYoe}</td><td>{x.specialty}</td><td>{x.comp}</td></tr>)}</tbody></table></div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>04</span><h2>Seniority context · historical</h2></div><p>Previous published seniority estimates; no current NYC mid-level/senior mix verified.</p></header><div className={styles.signalStrip}><article><span>Mid-level since Jan. 2025</span><strong className={styles.negative}>{d.marketDetails.seniority.midChangePct}%</strong></article><article><span>Senior since Jan. 2025</span><strong className={styles.positive}>+{d.marketDetails.seniority.seniorChangePct}%</strong></article><article><span>AI-adopter senior growth</span><strong className={styles.positive}>+{d.aiLaborTracker.adoptingFirmSeniorGrowthPct}%</strong><p>Revelio August tracker</p></article></div></section>
  </main>;
}
