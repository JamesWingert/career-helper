import layouts from "../../data/market-snapshots/table-layouts.json";
import type { Report } from "./refresh";
import styles from "./page.module.css";

export function tableFor(report: Report, id: string) {
  const table = report.review.tables.find(t => t.id === id);
  const layout = layouts.find(l => l.id === id);
  if (!table || !layout) throw new Error(`Current table missing: ${id}`);
  return { ...table, columns: layout.columns, title: layout.title };
}

export function CurrentTable({ report, id, compact = false, filter }: {
  report: Report; id: string; compact?: boolean; filter?: (source?: string | null) => boolean;
}) {
  const table = tableFor(report, id);
  const rows = table.rows.filter(row => !filter || filter(row.source));
  return <div className={compact ? undefined : styles.tableWrap} data-current-table={id}>
    <table className={compact ? styles.compactTable : styles.dataTable} aria-label={table.title}>
      {!compact && <thead><tr>{table.columns.map(column => <th scope="col" key={column}>{column}</th>)}<th scope="col">Observed</th></tr></thead>}
      <tbody>{rows.length ? rows.map((row, i) => {
        const source = report.coverage.find(item => item.id === row.source);
        const [label, ...cells] = row.cells;
        return <tr key={i}><th scope="row">{source ? <a href={source.source}>{label}</a> : label}</th>
          {cells.map((cell, j) => <td key={j}>{cell}</td>)}{!compact && <td>{row.asOf ?? "—"}</td>}</tr>;
      }) : <tr><td colSpan={table.columns.length + (compact ? 0 : 1)}>No current data verified.</td></tr>}</tbody>
    </table>
  </div>;
}
