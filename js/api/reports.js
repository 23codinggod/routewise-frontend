import { request } from './client.js';

export async function getLatestReports(filters) {
  return (await request('GET', `/reports?${new URLSearchParams(filters)}`)).reports;
}

export async function postReport(routeId, report) {
  return (await request('POST', `/routes/${routeId}/reports`, report)).report;
}
