import { loadLatestSnapshot } from "../../../lib/market-turso";
import { dashboardData } from "../data";
import styles from "../page.module.css";
import { getReview, loadRefreshReport } from "../refresh";

export const dynamic = "force-dynamic";

export default async function PersonalRiskPage() {
  const [d, report] = await Promise.all([loadLatestSnapshot(dashboardData), loadRefreshReport()]);
  const review = getReview(report, "personal-risk");
  const sampleRows = report.review.tables.find(t => t.id === "experience_sample")?.rows ?? [];
  const sampleYears = sampleRows.map(row => Number(row.cells[2])).filter(Number.isFinite);
  const currentSample = sampleYears.length > 0;
  const sampleBands = [
    {band:"0–2",count:sampleYears.filter(y=>y<=2).length},
    {band:"3–4",count:sampleYears.filter(y=>y>=3&&y<=4).length},
    {band:"5–6",count:sampleYears.filter(y=>y>=5&&y<=6).length},
    {band:"7–9",count:sampleYears.filter(y=>y>=7&&y<=9).length},
    {band:"10+",count:sampleYears.filter(y=>y>=10).length},
  ];
  const sampleDate = sampleRows[0]?.asOf ?? "unavailable";
  return <main className={styles.page}>
    <header className={styles.top}><div><span className={styles.topKicker}>Personal risk</span><h1 className={styles.title}>~5 YOE employability</h1><p className={styles.dek}>NYC job requirements for ~5 years of experience.</p></div><dl className={styles.stamp}><div><dt>Sample</dt><dd>{sampleRows.length} roles</dd></div><div><dt>Trend</dt><dd>Unclear</dd></div></dl></header>
    <nav className={styles.sectionNav}><a href="/ai-dashboard">Overview</a><a href="/ai-dashboard/personal-risk">Personal risk</a><a href="/ai-dashboard/labor-market">Labor market</a><a href="/ai-dashboard/ai-replacement">AI replacement</a><a href="/ai-dashboard/career-response">Career response</a></nav>
    <section className={styles.readout}><div><span>Reviewed {report.review.date}</span><h2>{review.headline}</h2><p>Sample · {sampleDate}. Not representative of all NYC SWE positions.</p></div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>01</span><h2>Experience requirements</h2></div><p>{currentSample ? "Targeted sample, not a citywide rate." : "No current sample."}</p></header><div className={styles.metricGrid}>
      <article className={styles.neutral}><span>5-YOE accessibility</span><strong>{currentSample ? `${(sampleYears.filter(y => y <= 5).length * 100 / sampleYears.length).toFixed(1)}%` : "Unavailable"}</strong><p>{currentSample ? `${sampleYears.length} current roles` : "Last sample: August 2026 (n=9)"}</p></article>
      <article className={styles.neutral}><span>Median minimum</span><strong>{currentSample ? `${[...sampleYears].sort((a,b) => a-b)[Math.floor(sampleYears.length/2)]} years` : "Unavailable"}</strong><p>Minimum experience</p></article>
      <article className={styles.warning}><span>Require 7+ years</span><strong>{currentSample ? `${(sampleYears.filter(y => y >= 7).length * 100 / sampleYears.length).toFixed(1)}%` : "Unavailable"}</strong><p>{currentSample ? `${sampleYears.length} current roles` : "No current comparable sample"}</p></article>
      <article className={styles.neutral}><span>Employer breadth</span><strong>{currentSample ? new Set(sampleRows.map(row => row.cells[0])).size : "Unavailable"}</strong><p>{currentSample ? `${sampleRows.length} current postings` : "No current comparable sample"}</p></article>
    </div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>02</span><h2>YOE distribution</h2></div><p>Current sample; trend unavailable.</p></header><div className={styles.signalStrip}>{sampleBands.map(b=><article key={b.band}><span>{b.band} YOE minimum</span><strong>{b.count}</strong></article>)}</div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>03</span><h2>Sampled jobs · {sampleDate}</h2></div><p>Listings may change or close.</p></header><div className={styles.tableWrap}><table className={styles.dataTable}><thead><tr><th>Company</th><th>Role</th><th>Min YOE</th><th>Specialty</th><th>Comp</th></tr></thead><tbody>{sampleRows.map((x,i)=><tr key={`${x.cells[0]}-${i}`}><td>{x.url ? <a href={x.url} target="_blank" rel="noreferrer">{x.cells[0]} ↗</a> : x.cells[0]}</td><td>{x.cells[1]}</td><td className={styles.value}>{x.cells[2]}</td><td>{x.specialty ?? "Engineering"}</td><td>{x.cells[3]}</td></tr>)}</tbody></table></div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>04</span><h2>Seniority · historical</h2></div><p>Older national estimates.</p></header><div className={styles.signalStrip}><article><span>Mid-level since Jan. 2025</span><strong className={styles.negative}>{d.marketDetails.seniority.midChangePct}%</strong></article><article><span>Senior since Jan. 2025</span><strong className={styles.positive}>+{d.marketDetails.seniority.seniorChangePct}%</strong></article><article><span>AI-adopter senior growth</span><strong className={styles.positive}>+{d.aiLaborTracker.adoptingFirmSeniorGrowthPct}%</strong><p>Revelio August tracker</p></article></div></section>
  </main>;
}
