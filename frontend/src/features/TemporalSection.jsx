import { colors, modes, days, hours, fmt, sum, group } from "../lib/chart-data";
import { createChartOptions } from "../lib/chart-options";
export default function TemporalSection({ rows, panel, dark }) {
  const { ink, grid, axis, base, line, modeSeries } = createChartOptions(dark);
  const daily = rows("daily-activity"),
    dates = [
      ...new Set(daily.map((r) => String(r.service_date).slice(0, 10))),
    ].sort(),
    dailyClean = daily.map((r) => ({
      ...r,
      service_date: String(r.service_date).slice(0, 10),
    }));
  const hm = rows("heatmap");
  const hp = rows("hourly-patterns");
  const heat = days.flatMap((d, y) =>
    hours.map((h) => [
      h,
      y,
      sum(
        hm.filter((r) => r.day_name === d && r.clock_hour === h),
        "average_journeys",
      ),
    ]),
  );
  return (
    <>
      <h2 id="patterns">Temporal patterns</h2>
      <div className="charts">
        {panel(
          "daily-activity",
          "Daily scheduled activity",
          "Daily departures by service date and transport mode.",
          line(dates, modeSeries(dailyClean, "service_date", dates)),
          null,
          true,
        )}
        {panel(
          "heatmap",
          "Weekday × hour heatmap",
          "Average departures by service weekday and clock hour.",
          {
            ...base,
            tooltip: {
              position: "top",
              formatter: (p) =>
                `${days[p.value[1]]} ${p.value[0]}:00 · ${fmt(p.value[2])} average departures`,
            },
            grid: { left: 75, right: 15, top: 15, bottom: 65 },
            xAxis: { ...axis, type: "category", data: hours },
            yAxis: { ...axis, type: "category", data: days, inverse: true },
            visualMap: {
              min: 0,
              max: Math.max(1, ...heat.map((r) => r[2])),
              orient: "horizontal",
              left: "center",
              bottom: 0,
              text: ["High", "Low"],
              calculable: false,
              textStyle: { color: ink },
              inRange: {
                color: dark
                  ? ["#172554", "#2563eb", "#14b8a6", "#fde047"]
                  : ["#eff6ff", "#60a5fa", "#0d9488", "#854d0e"],
              },
            },
            series: [
              {
                type: "heatmap",
                data: heat,
                itemStyle: { borderWidth: 1, borderColor: grid },
              },
            ],
          },
          null,
          true,
        )}
        {panel(
          "hourly-patterns",
          "Weekday vs weekend",
          "Average scheduled departures per clock hour.",
          line(
            hours,
            ["Weekday", "Weekend"].map((t, i) => ({
              name: t,
              type: "line",
              smooth: true,
              symbol: "none",
              itemStyle: { color: i ? "#10b981" : "#4388ee" },
              data: hours.map((h) =>
                sum(
                  hp.filter((r) => r.day_type === t && r.clock_hour === h),
                  "average_journeys",
                ),
              ),
            })),
          ),
        )}
        {panel(
          "hourly-patterns",
          "Hourly transport composition",
          "Weekday averages by mode.",
          line(
            hours,
            modeSeries(
              group(hp, "day_type", "Weekday"),
              "clock_hour",
              hours,
              "line",
              true,
            ),
          ),
        )}
      </div>
    </>
  );
}
