import { colors, modes, days, hours, fmt, sum, group } from "../lib/chart-data";
import { createChartOptions } from "../lib/chart-options";
import { HeadwayView } from "../components/charts/DetailCharts";
export default function AdvancedSection({ rows, panel, dark }) {
  const { ink, grid, axis, base, line, modeSeries } = createChartOptions(dark);
  const hw = rows("headways");
  const sc = rows("scatter");
  return (
    <>
      <h2 id="advanced">Advanced analytics</h2>
      <div className="charts">
        {panel(
          "headways",
          "Scheduled service intervals",
          "Compare typical gaps between departures.",
          null,
          <HeadwayView rows={hw} dark={dark} />,
        )}
        {panel(
          "scatter",
          "Distance vs duration",
          "Up to 10,000 scheduled journey records.",
          {
            ...base,
            tooltip: {
              trigger: "item",
              formatter: (p) =>
                `${p.seriesName} · ${p.value[0]} km · ${p.value[1]} min`,
            },
            xAxis: {
              ...axis,
              type: "value",
              name: "Distance (km)",
              nameLocation: "middle",
              nameGap: 30,
            },
            yAxis: {
              ...axis,
              type: "value",
              name: "Duration (min)",
              nameLocation: "middle",
              nameGap: 48,
            },
            dataZoom: [
              { type: "inside" },
              { type: "slider", bottom: 30, height: 14 },
            ],
            series: modes
              .filter((m) => sc.some((r) => r.transport_mode === m))
              .map((m) => ({
                name: m,
                type: "scatter",
                symbolSize: 3,
                itemStyle: { color: colors[m], opacity: 0.28 },
                data: group(sc, "transport_mode", m).map((r) => [
                  r.trip_distance,
                  r.duration_minutes,
                ]),
              })),
          },
        )}
        {panel(
          "correlation",
          "Distance-duration correlation",
          "Pearson correlation; undefined values are not plotted.",
          null,
          <div className="correlations">
            {rows("correlation").map((r) => (
              <div key={r.transport_mode}>
                <span>{r.transport_mode}</span>
                <div className="track">
                  <i
                    style={{
                      width: `${Math.abs(r.distance_duration_correlation || 0) * 100}%`,
                      background: colors[r.transport_mode],
                    }}
                  />
                </div>
                <b>
                  {r.distance_duration_correlation == null
                    ? "N/A"
                    : fmt(r.distance_duration_correlation)}
                </b>
              </div>
            ))}
          </div>,
          true,
        )}
      </div>
    </>
  );
}
