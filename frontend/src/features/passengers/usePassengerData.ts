import { useQuery } from "@tanstack/react-query";
import { get } from "../../services/api";
import type { Boarding } from "./types";

export function usePassengerData() {
  return useQuery({
    queryKey: ["passenger-boardings"],
    queryFn: ({ signal }) => get<Boarding[]>("passengers/boardings", {}, signal),
    staleTime: 300_000,
  });
}
