import { loadLatestSnapshot } from "../../../lib/market-turso";
import { dashboardData } from "../data";
import styles from "../page.module.css";
import { getReview, loadRefreshReport, signed } from "../refresh";
import { FredReadout, SourceCoverage } from "../RefreshPanels";

export const dynamic = "force-dynamic";

export default async function LaborMarketPage() {
  const [d, report] = await Promise.all([loadLatestSnapshot(dashboardData), loadRefreshReport()]);
  const swe = report.fred.software;
  const overall = report.fred.overall;
  return <main className={styles.page}>
    <header className={styles.top}><div><span className={styles.topKicker}>Labor market</span><h1 className={styles.title}>Software hiring and postings</h1><p className={styles.dek}>Postings, hiring and worker outcomes.</p></div><dl className={styles.stamp}><div><dt>Indeed SWE</dt><dd>{swe?.value.toFixed(2) ?? "—"}</dd></div><div><dt>Overall</dt><dd>{overall?.value.toFixed(2) ?? "—"}</dd></div></dl></header>
    <nav className={styles.sectionNav}><a href="/ai-dashboard">Overview</a><a href="/ai-dashboard/personal-risk">Personal risk</a><a href="/ai-dashboard/labor-market">Labor market</a><a href="/ai-dashboard/ai-replacement">AI replacement</a><a href="/ai-dashboard/career-response">Career response</a></nav>
    <section className={styles.readout}><div><span>Reviewed {report.review.date}</span><h2>{getReview(report, "labor-market").headline}</h2>
      {swe ? <p>{swe.value.toFixed(2)} · {swe.asOf} · 2w {signed(swe.windows[14]?.pct)} · 4w {signed(swe.windows[28]?.pct)}. Feb 2020 = 100.</p> : <p>No verified observation in the current refresh.</p>}
    </div></section>
    <FredReadout report={report} />
    <SourceCoverage report={report} />
    <section className={styles.section}><header className={styles.sectionHead}><div><span>02</span><h2>Tech and NYC demand</h2></div><p>Sources counted separately.</p></header><div className={styles.splitTables}><article><h3>TrueUp historical categories · {d.trueup.asOf}</h3><table className={styles.compactTable}><tbody>{d.trueup.categories.slice(0,6).map(x=><tr key={x.name}><th>{x.name}</th><td>{x.jobs.toLocaleString()}</td><td>+{x.trendPct}%</td></tr>)}</tbody></table></article><article><h3>LinkedIn NYC</h3><table className={styles.compactTable}><tbody><tr><th>Last verified stable query</th><td>{d.linkedin.countLabel}</td><td>{d.linkedin.asOf}</td></tr><tr><th>Current total</th><td>Unavailable</td><td>Exact query inaccessible</td></tr></tbody></table></article></div></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>03</span><h2>Workers · historical</h2></div><p>Older Revelio data.</p></header><div className={styles.tableWrap}><table className={styles.dataTable}><thead><tr><th>Measure</th><th>Historical value</th><th>MoM</th><th>YoY</th></tr></thead><tbody><tr><td>SOC15 employment · retained occupational slice</td><td>{d.revelio.employmentThousands.toLocaleString()}k</td><td>{d.revelio.employmentChangeMomThousands}k</td><td>{d.revelio.employmentChangeYoyThousands}k</td></tr><tr><td>SOC15 openings · retained occupational slice</td><td>{d.revelio.jobOpenings.toLocaleString()}</td><td>+{d.revelio.jobOpeningsMomPct}%</td><td>+{d.revelio.jobOpeningsYoyPct}%</td></tr><tr><td>Broad U.S. employment · August change</td><td>+{d.revelio.broadEmploymentChangeThousands}k</td><td>—</td><td>—</td></tr><tr><td>Broad active postings · August</td><td>—</td><td>{d.revelio.broadOpeningsMomPct}%</td><td>—</td></tr><tr><td>Broad hiring rate · August</td><td>{d.revelio.broadHiringRatePct}%</td><td>—</td><td>—</td></tr></tbody></table></div><p className={styles.detailNote}>{d.revelio.note}</p></section>
    <section className={styles.section}><header className={styles.sectionHead}><div><span>04</span><h2>AI and hiring</h2></div><p>Experienced-SWE attribution remains unverified.</p></header><div className={styles.evidenceList}><article className={styles.warning}><div><span>Prior comparable AI-exposure demand estimate</span><strong>{d.aiLaborTracker.exposedRoleDemandChangePct}%</strong></div><p>Broad exposure measure retained for context; not a current experienced-SWE estimate.</p></article><article className={styles.up}><div><span>AI-adopting firm headcount</span><strong>+{d.aiLaborTracker.adoptingFirmHeadcountGrowthPct}%</strong></div><p>Senior headcount growth is +{d.aiLaborTracker.adoptingFirmSeniorGrowthPct}% versus +{d.aiLaborTracker.adoptingFirmJuniorGrowthPct}% for junior workers.</p></article><article className={styles.neutral}><div><span>Change within jobs</span><strong>{d.aiLaborTracker.withinJobActivityChangePct}%</strong></div><p>Supports restructuring of job content as the dominant measured mechanism.</p></article></div></section>
  </main>;
}
