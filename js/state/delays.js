import { ApiError } from '../api/client.js';
import { getLatestReports, postReport } from '../api/reports.js';

const STAYS_CURRENT_FOR_MS = 3 * 60 * 60_000;
const KEEP_FOR_MS = 60_000;

let recent = null;

export function isCurrent(report) {
  return Date.now() - new Date(report.createdAt) < STAYS_CURRENT_FOR_MS;
}

// Reports arrive newest first. Only the newest one of a route counts, so "clear" ends a delay.
async function findDelays() {
  const newest = new Map();
  for (const report of await getLatestReports({ limit: 100 })) {
    if (!newest.has(report.routeId)) newest.set(report.routeId, report);
  }
  return new Map([...newest].filter(([, report]) => report.type !== 'clear' && isCurrent(report)));
}

// Gives the report behind each delayed route, by route id.
export async function loadDelays() {
  if (!recent || Date.now() - recent.time > KEEP_FOR_MS) recent = { delays: findDelays(), time: Date.now() };
  try {
    return await recent.delays;
  } catch (error) {
    recent = null;
    // Routes and fares are still right without reports. They only lose their red marks.
    if (error instanceof ApiError) return new Map();
    throw error;
  }
}

export async function reportDelay(routeId, details) {
  const report = await postReport(routeId, details);
  forgetDelays();
  return report;
}

export function forgetDelays() {
  recent = null;
}
