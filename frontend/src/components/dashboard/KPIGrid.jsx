import { motion } from "framer-motion";
import {
  Bus,
  Route,
  MapPin,
  CalendarDays,
  Activity,
  Clock,
} from "lucide-react";

import { fmt } from "../../lib/chart-data";
import { Skeleton } from "../ui/skeleton";

export default function KPIGrid({ data, errors, rows }) {
  const o = data.overview || {};

  return (
    <>
      <div className="kpis">
        {[
          ["Scheduled journeys", o.total_journeys, Bus],
          ["Active routes", o.active_routes, Route],
          [
            "Active stops",
            data.stops
              ? new Set(rows("stops").map((r) => r.stop_id)).size
              : null,
            MapPin,
          ],
          ["Service days", o.service_days, CalendarDays],
          ["Daily average", o.average_daily_journeys, Activity],
          [
            "Avg. duration",
            o.average_duration_minutes,
            Clock,
            " min",
          ],
        ].map(([label, v, Icon, suffix]) => {
          const isLoading =
            label === "Active stops"
              ? data.stops == null && !errors.stops
              : data.overview == null && !errors.overview;

          return (
            <motion.div layout key={label} className="kpi">
              <Icon size={20} />
              <span>{label}</span>

              {isLoading ? (
                <Skeleton className="mt-2 h-8 w-28" />
              ) : (
                <strong>
                  {fmt(v)}
                  {v != null ? suffix || "" : ""}
                </strong>
              )}
            </motion.div>
          );
        })}
      </div>

      {errors.overview && (
        <div className="notice">
          Overview: {errors.overview}
        </div>
      )}
    </>
  );
}