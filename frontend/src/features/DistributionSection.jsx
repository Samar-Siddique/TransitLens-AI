import { colors, modes, days, hours, fmt, sum, group } from "../lib/chart-data";
import { createChartOptions } from "../lib/chart-options";
import { TreeView } from "../components/charts/DetailCharts";
export default function DistributionSection({ rows, panel, dark }) {
  const { ink, grid, axis, base, line, modeSeries } = createChartOptions(dark);
  const dur = rows("durations");
  const bins = [...new Set(dur.map((r) => r.duration_bin))].sort(
    (a, b) => a - b,
  );
  const tree = rows("treemap");
  return (
    <>
      <h2 id="distribution">Service distribution</h2>
      <div className="charts">
        {panel(
          "durations",
          "Journey duration histogram",
          "Five-minute bins; scheduled journeys.",
          line(
            bins.map((b) => `${b}–${b + 5}`),
            modes
              .filter((m) => dur.some((r) => r.transport_mode === m))
              .map((m) => ({
                name: m,
                type: "bar",
                stack: "total",
                barCategoryGap: "0%",
                itemStyle: { color: colors[m] },
                data: bins.map((b) =>
                  sum(
                    dur.filter(
                      (r) => r.transport_mode === m && r.duration_bin === b,
                    ),
                    "scheduled_journeys",
                  ),
                ),
              })),
          ),
        )}
        {panel(
          "treemap",
          "Network hierarchy",
          "Select a mode to explore its routes.",
          null,
          <TreeView rows={tree} dark={dark} />,
        )}
      </div>
    </>
  );
}
