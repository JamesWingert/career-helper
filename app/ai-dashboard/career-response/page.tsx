import { loadLatestSnapshot } from "../../../lib/market-turso";
import { dashboardData } from "../data";
import styles from "../page.module.css";
import { getReview, loadRefreshReport } from "../refresh";

export const dynamic = "force-dynamic";

export default async function CareerResponsePage() {
  const [d, report] = await Promise.all([loadLatestSnapshot(dashboardData), loadRefreshReport()]);
  return <main className={styles.page}>
    <header className={styles.top}><div><span className={styles.topKicker}>Career response</span><h1 className={styles.title}>Where demand is moving</h1><p className={styles.dek}>Adjacent roles and pivot conditions.</p></div><dl className={styles.stamp}><div><dt>Current action</dt><dd>Stay in SWE</dd></div><div><dt>Prepare</dt><dd>Systems-heavy options</dd></div></dl></header>
    <nav className={styles.sectionNav}><a href="/ai-dashboard">Overview</a><a href="/ai-dashboard/personal-risk">Personal risk</a><a href="/ai-dashboard/labor-market">Labor market</a><a href="/ai-dashboard/ai-replacement">AI replacement</a><a href="/ai-dashboard/career-response">Career response</a></nav>
    <section className={styles.readout}><div><span>Reviewed {report.review.date}</span><h2>{getReview(report, "career-response").headline}</h2><p>{getReview(report, "career-response").summary.split(/(?<=[.!?])\s+/)[0]}</p></div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>01</span><h2>Adjacent paths · historical</h2></div><p>No current NYC ranking.</p></header><div className={styles.pathCards}>{d.pivotRadar.map((x,i)=><article key={x.area}><span>{String(i+1).padStart(2,"0")}</span><h3>{x.area}</h3><strong>{x.status} · fit {x.fit}</strong><p>{x.evidence}</p></article>)}</div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>02</span><h2>Software specialties · {d.trueup.asOf}</h2></div></header><div className={styles.tableWrap}><table className={styles.dataTable}><thead><tr><th>Specialty</th><th>Open jobs</th><th>Trend</th><th>Read</th></tr></thead><tbody>{d.trueup.softwareSubcategories.map(x=><tr key={x.name}><td>{x.name}</td><td>{x.jobs.toLocaleString()}</td><td className={x.trendPct >= 0 ? styles.value : styles.negative}>{x.trendPct >= 0 ? "+" : ""}{x.trendPct}%</td><td>{x.trendPct >= 40 ? "Strong relative momentum" : x.trendPct >= 20 ? "Positive" : x.trendPct >= 0 ? "Positive, slower" : "Negative"}</td></tr>)}</tbody></table></div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>03</span><h2>Pivot threshold</h2></div><p>No confirmed trigger.</p></header><div className={styles.evidenceList}><article className={styles.up}><div><span>4–10 YOE deterioration vs controls</span><strong>Not met</strong></div><p>No comparable NYC 4–10 YOE deterioration series.</p></article><article className={styles.warning}><div><span>AI-driven experienced headcount substitution</span><strong>Partially met</strong></div><p>No corroborated broad experienced-SWE job losses attributed to AI.</p></article><article className={styles.up}><div><span>Reliable multi-day autonomous production ownership</span><strong>Not met</strong></div><p>No confirmed multi-day production ownership.</p></article><article className={styles.up}><div><span>Clearly better adjacent risk-adjusted path</span><strong>Not met</strong></div><p>Adjacent NYC demand advantage unverified.</p></article></div></section>
  </main>;
}
