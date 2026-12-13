import bundled from "../../data/market-snapshots/latest-refresh.json";
import tableLayouts from "../../data/market-snapshots/table-layouts.json";

export type Observation = {
  value: number; asOf: string; source: string;
  windows: Record<string, { date: string; pct: number } | null>;
};
export type CoverageRow = {
  id: string; label: string; checked: string | null; asOf: string | null;
  source: string; summary: string; status: string;
};
export type Review = {
  id: string; outcome: string; headline: string; summary: string; sources: string[];
};
export type CurrentTable = {
  id: string; note: string; rows: { cells: string[]; source?: string | null; asOf?: string | null; url?: string | null; specialty?: string | null; atsUpdatedAt?: string | null }[];
};
export type Report = {
  schema: number; checked: string; complete: boolean; coverage: CoverageRow[];
  fred: Record<string, Observation | undefined>;
  gap: { asOf: string; points: number } | null;
  review: { date: string; items: Review[]; tables: CurrentTable[] };
};
const local: Report = bundled;
const sourceIds = new Set(local.coverage.map(({ id }) => id));
const reviewIds = new Set(local.review.items.map(({ id }) => id));
const date = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const number = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const link = (value: unknown): value is string => typeof value === "string" && /^https:\/\//.test(value);

export function validReport(input: unknown): input is Report {
  if (!input || typeof input !== "object") return false;
  const p = input as Report;
  if (p.schema !== 5 || !date(p.checked) || p.checked > new Date().toISOString().slice(0, 10) ||
      typeof p.complete !== "boolean" || !Array.isArray(p.coverage) || !p.fred ||
      typeof p.fred !== "object") return false;
  if (p.coverage.length !== sourceIds.size || new Set(p.coverage.map(row => row?.id)).size !== sourceIds.size ||
      !p.coverage.every(row => row && sourceIds.has(row.id) && typeof row.label === "string" &&
        link(row.source) && typeof row.summary === "string" &&
        (row.checked === null || date(row.checked)) && (row.asOf === null || typeof row.asOf === "string") &&
        ["verified", "delayed", "carried_forward", "not_verified"].includes(row.status))) return false;
  if (p.complete !== p.coverage.every(row => row.status === "verified")) return false;
  const review = p.review;
  if (!review || review.date !== p.checked || !Array.isArray(review.items) || review.items.length !== reviewIds.size ||
      new Set(review.items.map(item => item?.id)).size !== reviewIds.size ||
      !review.items.every(item => item && reviewIds.has(item.id) &&
        ["updated", "unchanged", "insufficient_evidence"].includes(item.outcome) &&
        typeof item.headline === "string" && Boolean(item.headline.trim()) && item.headline.length <= 120 &&
        typeof item.summary === "string" && Boolean(item.summary.trim()) && item.summary.length <= 1400 &&
        Array.isArray(item.sources) && item.sources.length > 0 &&
        new Set(item.sources).size === item.sources.length && item.sources.every(id => sourceIds.has(id)) &&
        (item.id !== "swe_hiring" || (item.sources.length === 1 && item.sources[0] === "indeed_fred")))) return false;
  const tables = review.tables;
  if (!Array.isArray(tables) || tables.length !== tableLayouts.length ||
      new Set(tables.map(t => t?.id)).size !== tableLayouts.length) return false;
  for (const table of tables) {
    const layout = tableLayouts.find(l => l.id === table?.id);
    if (!layout || typeof table.note !== "string" || !table.note.trim() || table.note.length > 650 ||
        !Array.isArray(table.rows) || table.rows.length > 100 ||
        !table.rows.every(row => row && Array.isArray(row.cells) && row.cells.length === layout.columns.length &&
          row.cells.every(cell => typeof cell === "string" && cell.trim() && cell.length <= 500) &&
          (row.source == null || sourceIds.has(row.source)) &&
          (row.asOf == null || (typeof row.asOf === "string" && row.asOf.trim() && row.asOf.length <= 45)) &&
          (row.url == null || link(row.url)))) return false;
  }
  if (p.gap !== null && (!p.gap || !number(p.gap.points) || !date(p.gap.asOf))) return false;
  return Object.values(p.fred).every(o => o && number(o.value) && date(o.asOf) && link(o.source) &&
    o.windows && ["14", "28", "84", "365"].every(k => {
      const v = o.windows[k]; return v === null || (v && date(v.date) && number(v.pct));
    }));
}

export function loadRefreshReport(): Report {
  // Serve the bundled report so every route switches at the same deployment,
  // rather than letting per-route fetch caches surface mixed review versions.
  if (!validReport(local)) throw new Error("Invalid bundled market review");
  return local;
}

export function signed(value: number | null | undefined, unit = "%") {
  return value == null ? "Unavailable" : `${value > 0 ? "+" : ""}${value.toFixed(2)}${unit}`;
}

export function getReview(report: Report, id: string): Review {
  const item = report.review.items.find(review => review.id === id);
  if (!item) throw new Error(`Dashboard review entry missing: ${id}`);
  return item;
}
