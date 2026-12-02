import bundled from "../../data/market-snapshots/latest-refresh.json";

export type Observation = {
  value: number; asOf: string; source: string;
  windows: Record<string, { date: string; pct: number } | null>;
};
export type CoverageRow = {
  id: string; label: string; checked: string | null; asOf: string | null;
  source: string; summary: string; status: string;
};
type Report = {
  schema: number; checked: string; complete: boolean; coverage: CoverageRow[];
  fred: Record<string, Observation | undefined>;
  gap: { asOf: string; points: number } | null;
};
const local: Report = bundled;
const raw = "https://raw.githubusercontent.com/JamesWingert/career-helper/main/data/market-snapshots/latest-refresh.json";
const sourceIds = new Set(local.coverage.map(({ id }) => id));
const date = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const number = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const link = (value: unknown): value is string => typeof value === "string" && /^https:\/\//.test(value);

function valid(input: unknown): input is Report {
  if (!input || typeof input !== "object") return false;
  const p = input as Report;
  if (p.schema !== 2 || !date(p.checked) || p.checked > new Date().toISOString().slice(0, 10) ||
      typeof p.complete !== "boolean" || !Array.isArray(p.coverage) || !p.fred ||
      typeof p.fred !== "object") return false;
  if (p.coverage.length !== sourceIds.size || new Set(p.coverage.map(row => row?.id)).size !== sourceIds.size ||
      !p.coverage.every(row => row && sourceIds.has(row.id) && typeof row.label === "string" &&
        link(row.source) && typeof row.summary === "string" &&
        (row.checked === null || date(row.checked)) && (row.asOf === null || typeof row.asOf === "string") &&
        ["verified", "delayed", "carried_forward", "not_verified"].includes(row.status))) return false;
  if (p.complete !== p.coverage.every(row => row.status === "verified")) return false;
  if (p.gap !== null && (!p.gap || !number(p.gap.points) || !date(p.gap.asOf))) return false;
  return Object.values(p.fred).every(o => o && number(o.value) && date(o.asOf) && link(o.source) &&
    o.windows && ["14", "28", "84", "365"].every(k => {
      const v = o.windows[k]; return v === null || (v && date(v.date) && number(v.pct));
    }));
}

export async function loadRefreshReport(): Promise<Report> {
  // A scheduled commit can reach the board even if Vercel skips a bot-authored build.
  // A failed or invalid fetch never displaces the validated snapshot from this deployment.
  if (process.env.VERCEL_ENV !== "production") return local;
  try {
    const response = await fetch(raw, { next: { revalidate: 300 }, signal: AbortSignal.timeout(2500) });
    if (!response.ok) return local;
    const payload: unknown = await response.json();
    return valid(payload) && payload.checked >= local.checked ? payload : local;
  } catch {
    return local;
  }
}

export function nextScheduledRefresh(from = new Date()) {
  const due = new Date(from);
  due.setUTCHours(13, 17, 0, 0);
  while (due <= from || ![6, 20].includes(due.getUTCDate())) {
    due.setUTCDate(due.getUTCDate() + 1);
  }
  return due.toISOString().slice(0, 10);
}

export function signed(value: number | null | undefined, unit = "%") {
  return value == null ? "Unavailable" : `${value > 0 ? "+" : ""}${value.toFixed(2)}${unit}`;
}
