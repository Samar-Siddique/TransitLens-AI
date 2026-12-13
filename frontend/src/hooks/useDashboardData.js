import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { get, endpoints } from "../services/api";

// Each endpoint has its own cache entry and error state.
export function useDashboardData(filters) {
  const client = useQueryClient();
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value),
  );
  const metadata = useQuery({
    queryKey: ["filters"],
    queryFn: ({ signal }) => get("/filters", {}, signal),
  });
  const queries = useQueries({
    queries: endpoints.map((endpoint) => ({
      queryKey: ["analytics", endpoint, params],
      queryFn: ({ signal }) => get(`/${endpoint}`, params, signal),
    })),
  });
  const data = Object.fromEntries(
    endpoints.map((endpoint, index) => [endpoint, queries[index].data]),
  );
  const errors = Object.fromEntries(
    endpoints.flatMap((endpoint, index) => {
      const query = queries[index];
      if (!query.isError) return [];
      const message =
        query.error?.response?.data?.detail?.toString() || query.error?.message;
      return [[endpoint, message]];
    }),
  );
  return {
    data,
    errors,
    meta: metadata.data,
    metaError: metadata.error?.message,
    loading: metadata.isPending || queries.some((query) => query.isFetching),
    refresh: () => client.invalidateQueries(),
    retry: (endpoint) =>
      client.invalidateQueries({
        queryKey: ["analytics", endpoint],
      }),
  };
}
