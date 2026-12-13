
import { motion } from "framer-motion";
import { RadioTower, CalendarDays } from "lucide-react";

import TransportNetworkAnimation from "./TransportNetworkAnimation";

export default function Hero({ meta }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      id="overview"
      className="hero relative overflow-hidden"
    >
      {/* Decorative transport network */}
      <TransportNetworkAnimation />

      {/* Existing hero content */}
      <div className="relative z-10 xl:max-w-[66%]">
        <div className="eyebrow">
          HSL OPEN DATA / SCHEDULE ANALYTICS
        </div>

        <h1>Explore the city in motion.</h1>

        <p>
          Understand scheduled public transport across the Helsinki
          metropolitan region.
        </p>

        <span className="period">
          <CalendarDays size={15} />{" "}
          {meta?.date_range?.start_date?.slice(0, 10) || "…"} —{" "}
          {meta?.date_range?.end_date?.slice(0, 10) || "…"}
        </span>

        <div className="mt-3 flex items-center gap-2 text-sm">
          <RadioTower
            size={17}
            className="shrink-0 text-emerald-500"
          />

          <span className="text-muted-foreground">
            Real-time vehicle tracking available
          </span>
        </div>
      </div>
    </motion.div>
  );
}
