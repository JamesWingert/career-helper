import type { ReactNode } from "react";
import { getReview, type Report, type Review } from "./refresh";
import styles from "./page.module.css";

const outcomes: Record<string, string> = {
  updated: "Updated",
  unchanged: "Unchanged",
  insufficient_evidence: "Insufficient evidence",
};
const sourceStates: Record<string, string> = {
  verified: "Verified",
  delayed: "Source delayed",
  carried_forward: "Carried forward",
  not_verified: "No new data verified",
};

export function ReviewDate({ report, review }: { report: Report; review: Review }) {
  return <span className={styles.reviewStamp}>
    Reviewed <time dateTime={report.review.date}>{report.review.date}</time> · {outcomes[review.outcome]}
  </span>;
}

export function EvidenceDates({ report, review }: { report: Report; review: Review }) {
  const sources = review.sources.flatMap(id => report.coverage.filter(row => row.id === id));
  return <ul className={styles.evidenceDates} aria-label="Underlying evidence dates">
    {sources.map(row => <li key={row.id}>
      <a href={row.source}>{row.label}</a> · {row.asOf ?? "No verified date"} · {sourceStates[row.status]}
    </li>)}
  </ul>;
}

export function TabReview({ report, id }: { report: Report; id: string }) {
  const review = getReview(report, id);
  const sources = review.sources.flatMap(source => report.coverage.filter(row => row.id === source));
  return <section aria-label="Latest review" className={styles.section} data-review-date={report.review.date} data-review-item={id}>
    <div className={styles.readout}>
      <div>
        <ReviewDate report={report} review={review} />
        <h2>{review.headline}</h2>
        <p>{review.summary}</p>
      </div>
    </div>
    <div className={styles.evidenceList}>
      {sources.map(row => <article key={row.id} className={styles.neutral}>
        <div><span>{row.asOf ?? "No verified date"} · {sourceStates[row.status]}</span><strong><a href={row.source}>{row.label}</a></strong></div>
        <p>{row.summary}</p>
      </article>)}
    </div>
  </section>;
}

export function HistoricalContext({ children }: { children: ReactNode }) {
  return <details className={styles.historicalContext}>
    <summary>Historical context and prior measurements</summary>
    <p>These are retained for comparison. They are not new results from this review.</p>
    {children}
  </details>;
}
