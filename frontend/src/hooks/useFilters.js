import { useState } from "react";
const EMPTY_FILTERS = { start_date: "", end_date: "", mode: "", route_id: "" };
export function useFilters() {
  const [draft, setDraft] = useState(EMPTY_FILTERS);
  const [filters, setFilters] = useState({});
  return { draft, setDraft, filters, setFilters };
}
