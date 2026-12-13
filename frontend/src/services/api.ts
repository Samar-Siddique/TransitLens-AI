import axios from "axios";
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  timeout: 120000,
});
export type DashboardFilters = {
  start_date?: string;
  end_date?: string;
  mode?: string;
  route_id?: string;
};

export async function get<T = unknown>(
  path: string,
  params: DashboardFilters = {},
  signal?: AbortSignal,
): Promise<T> {
  const response = await api.get<T>(path, { params, signal });
  return response.data;
}
export const endpoints = [
  "overview",
  "transport-modes",
  "daily-activity",
  "heatmap",
  "hourly-patterns",
  "routes",
  "stops",
  "durations",
  "headways",
  "scatter",
  "treemap",
  "correlation",
];
